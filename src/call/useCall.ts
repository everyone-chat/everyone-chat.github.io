import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import { roomOf, type Profile } from '../types'

// 1:1 음성 통화 (WebRTC). 소리는 두 기기끼리 직접 오가고, 서버(Supabase)는 걸기·받기 신호만 전달
const ICE: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }]
const RING_MS = 40_000 // 이 시간 동안 안 받으면 부재중

export type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'connecting' | 'active' | 'ended'
export type CallState = {
  phase: CallPhase
  peer: Profile | null
  startedAt: number | null
  muted: boolean
  speaker: boolean // true: 스피커, false: 수화기(귀에 대고)
  canRoute: boolean // 이 브라우저가 수화기/스피커 전환을 지원하는지
  note: string // 끝났을 때 이유 등
}
type SinkAudio = HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }
/** 소리 나는 곳 고르기: 수화기(귀) 또는 스피커. 브라우저가 지원할 때만 (지원 안 하면 false) */
async function routeAudio(el: SinkAudio | null, speaker: boolean): Promise<boolean> {
  if (!el || typeof el.setSinkId !== 'function' || !navigator.mediaDevices?.enumerateDevices) return false
  try {
    const outs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput')
    const ear = outs.find((d) => /earpiece|receiver|handset|수화기|phone/i.test(d.label))
    const spk = outs.find((d) => /speaker|스피커/i.test(d.label))
    const target = speaker ? spk : ear
    if (!ear && !spk) return false
    if (target) await el.setSinkId(target.deviceId)
    return true
  } catch {
    return false
  }
}

type Signal = { id: number; call_id: string; from_id: string; to_id: string; kind: string; payload: { sdp?: RTCSessionDescriptionInit } | null; created_at: string }

const IDLE: CallState = { phase: 'idle', peer: null, startedAt: null, muted: false, speaker: false, canRoute: false, note: '' }

/** 신호음: 거는 쪽은 '뚜— 뚜—', 받는 쪽은 짧은 벨소리 + 진동 */
function makeTone(kind: 'ringback' | 'ring') {
  let ctx: AudioContext | null = null
  let timer: number | null = null
  const beep = (freq: number, ms: number, at = 0) => {
    if (!ctx) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq
    g.gain.value = 0.0001
    o.connect(g).connect(ctx.destination)
    const t = ctx.currentTime + at
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
    g.gain.setValueAtTime(0.12, t + ms / 1000 - 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000)
    o.start(t)
    o.stop(t + ms / 1000 + 0.02)
  }
  return {
    start() {
      try {
        ctx = new AudioContext()
      } catch {
        ctx = null
      }
      const play = () => {
        if (kind === 'ringback') beep(425, 1000)
        else {
          beep(880, 180)
          beep(660, 180, 0.22)
          beep(880, 180, 0.6)
          beep(660, 180, 0.82)
          navigator.vibrate?.([400, 200, 400])
        }
      }
      play()
      timer = window.setInterval(play, kind === 'ringback' ? 3000 : 2400)
    },
    stop() {
      if (timer) clearInterval(timer)
      timer = null
      navigator.vibrate?.(0)
      ctx?.close().catch(() => {})
      ctx = null
    },
  }
}

/** ICE 후보를 다 모은 뒤 한 번에 보냄 (신호 수를 줄여 간단·안정적으로) */
function gathered(pc: RTCPeerConnection, ms = 2500) {
  return new Promise<void>((res) => {
    if (pc.iceGatheringState === 'complete') return res()
    const t = setTimeout(res, ms)
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t)
        res()
      }
    })
  })
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`
}

export function useCall(myId: string | null, profiles: Profile[], paused: boolean) {
  const [state, setState] = useState<CallState>(IDLE)
  const st = useRef(state)
  st.current = state
  const pc = useRef<RTCPeerConnection | null>(null)
  const local = useRef<MediaStream | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const callId = useRef<string | null>(null)
  const caller = useRef(false)
  const pendingOffer = useRef<RTCSessionDescriptionInit | null>(null)
  const tone = useRef<ReturnType<typeof makeTone> | null>(null)
  const ringTimer = useRef<number | null>(null)
  const failTimer = useRef<number | null>(null)
  const profilesRef = useRef(profiles)
  profilesRef.current = profiles
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const stopTone = () => {
    tone.current?.stop()
    tone.current = null
  }

  const send = useCallback(
    async (to: string, kind: string, payload: unknown = null) => {
      if (!callId.current) return
      const { error } = await supabase.from('call_signals').insert({ call_id: callId.current, to_id: to, kind, payload })
      if (error) console.error(error)
    },
    [],
  )

  const logToChat = useCallback(
    async (peerId: string, text: string) => {
      if (!myId) return
      await supabase.from('messages').insert({ content: text, image_path: null, ...roomOf(myId, peerId) })
    },
    [myId],
  )

  /** 통화 정리. note가 있으면 잠깐 보여주고 닫힘 */
  const finish = useCallback((note = '') => {
    stopTone()
    if (ringTimer.current) clearTimeout(ringTimer.current)
    if (failTimer.current) clearTimeout(failTimer.current)
    ringTimer.current = failTimer.current = null
    pc.current?.close()
    pc.current = null
    local.current?.getTracks().forEach((t) => t.stop())
    local.current = null
    if (audio.current) audio.current.srcObject = null
    callId.current = null
    pendingOffer.current = null
    setState((s) => ({ ...s, phase: 'ended', note }))
    setTimeout(() => setState((s) => (s.phase === 'ended' ? IDLE : s)), note ? 1800 : 300)
  }, [])

  async function openMic() {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
    } catch {
      return null
    }
  }

  function makePc(peerId: string) {
    const p = new RTCPeerConnection({ iceServers: ICE })
    if (!audio.current) {
      audio.current = new Audio()
      audio.current.autoplay = true
      ;(audio.current as HTMLAudioElement & { playsInline: boolean }).playsInline = true
    }
    p.ontrack = (e) => {
      if (audio.current) {
        audio.current.srcObject = e.streams[0]
        audio.current.play().catch(() => {})
        // 기본은 수화기로 (일반 전화처럼)
        routeAudio(audio.current, st.current.speaker).then((ok) => setState((x) => ({ ...x, canRoute: ok })))
      }
    }
    p.onconnectionstatechange = () => {
      const s = p.connectionState
      if (s === 'connected') {
        ;(p as RTCPeerConnection & { _waited?: boolean })._waited = false
        if (failTimer.current) clearTimeout(failTimer.current)
        stopTone()
        setState((x) => (x.phase === 'connecting' ? { ...x, phase: 'active', startedAt: Date.now() } : x))
      }
      if (s === 'disconnected') {
        // 잠깐 끊김은 다시 이어질 수 있어서 5초 기다려 봄
        setTimeout(() => {
          if (p.connectionState === 'disconnected') p.onconnectionstatechange?.(new Event('x'))
        }, 5000)
        if (!(p as RTCPeerConnection & { _waited?: boolean })._waited) {
          ;(p as RTCPeerConnection & { _waited?: boolean })._waited = true
          return
        }
      }
      if (s === 'failed' || (s === 'disconnected' && st.current.phase === 'active')) {
        const wasActive = st.current.phase === 'active'
        const started = st.current.startedAt
        if (wasActive && caller.current && started) logToChat(peerId, `📞 음성 통화 · ${fmt(Date.now() - started)}`)
        send(peerId, 'hangup')
        finish(wasActive ? '연결이 끊겼어요' : '연결할 수 없어요. 와이파이·데이터를 바꿔 다시 걸어 보세요.')
      }
    }
    // 연결이 15초 안에 안 되면 포기
    failTimer.current = window.setTimeout(() => {
      if (st.current.phase === 'connecting') {
        send(peerId, 'hangup')
        finish('연결할 수 없어요. 와이파이·데이터를 바꿔 다시 걸어 보세요.')
      }
    }, 15_000)
    return p
  }

  /** 전화 걸기 */
  const start = useCallback(
    async (peer: Profile) => {
      if (!myId || st.current.phase !== 'idle') return
      callId.current = crypto.randomUUID()
      caller.current = true
      setState({ phase: 'outgoing', peer, startedAt: null, muted: false, speaker: false, canRoute: false, note: '' })
      tone.current = makeTone('ringback')
      tone.current.start()
      const mic = await openMic()
      if (!mic) return finish('마이크 권한이 필요해요. 브라우저 설정에서 마이크를 허용해 주세요.')
      local.current = mic
      const p = makePc(peer.id)
      if (failTimer.current) clearTimeout(failTimer.current) // 걸고 있는 동안은 연결 시간 제한 없음
      pc.current = p
      mic.getTracks().forEach((t) => p.addTrack(t, mic))
      await p.setLocalDescription(await p.createOffer())
      await gathered(p)
      if ((st.current.phase as CallPhase) !== 'outgoing') return
      await send(peer.id, 'offer', { sdp: p.localDescription?.toJSON() })
      ringTimer.current = window.setTimeout(() => {
        if (st.current.phase === 'outgoing') {
          send(peer.id, 'cancel')
          logToChat(peer.id, '📞 부재중 통화')
          finish('받지 않아요')
        }
      }, RING_MS)
    },
    [myId, send, finish, logToChat],
  )

  /** 받기 */
  const accept = useCallback(async () => {
    const peer = st.current.peer
    const offer = pendingOffer.current
    if (!peer || !offer || st.current.phase !== 'incoming') return
    stopTone()
    setState((s) => ({ ...s, phase: 'connecting' }))
    const mic = await openMic()
    if (!mic) {
      send(peer.id, 'decline')
      return finish('마이크 권한이 필요해요. 브라우저 설정에서 마이크를 허용해 주세요.')
    }
    local.current = mic
    const p = makePc(peer.id)
    pc.current = p
    mic.getTracks().forEach((t) => p.addTrack(t, mic))
    await p.setRemoteDescription(offer)
    await p.setLocalDescription(await p.createAnswer())
    await gathered(p)
    await send(peer.id, 'answer', { sdp: p.localDescription?.toJSON() })
  }, [send, finish])

  /** 거절 */
  const decline = useCallback(() => {
    const peer = st.current.peer
    if (peer) send(peer.id, 'decline')
    finish()
  }, [send, finish])

  /** 끊기 (거는 중이면 취소) */
  const hangup = useCallback(() => {
    const s = st.current
    const peer = s.peer
    if (!peer) return finish()
    if (s.phase === 'outgoing') {
      send(peer.id, 'cancel')
      logToChat(peer.id, '📞 취소된 통화')
    } else {
      send(peer.id, 'hangup')
      if (s.phase === 'active' && s.startedAt) logToChat(peer.id, `📞 음성 통화 · ${fmt(Date.now() - s.startedAt)}`)
    }
    finish()
  }, [send, finish, logToChat])

  const toggleSpeaker = useCallback(async () => {
    const sp = !st.current.speaker
    const ok = await routeAudio(audio.current, sp)
    setState((s) => ({ ...s, speaker: ok ? sp : s.speaker, canRoute: ok }))
  }, [])

  const toggleMute = useCallback(() => {
    const m = !st.current.muted
    local.current?.getAudioTracks().forEach((t) => (t.enabled = !m))
    setState((s) => ({ ...s, muted: m }))
  }, [])

  // 받은 신호 처리
  const onSignal = useCallback(
    async (sg: Signal) => {
      const s = st.current
      if (sg.kind === 'offer') {
        // 오래된 신호(앱을 늦게 연 경우)는 무시
        if (Date.now() - new Date(sg.created_at).getTime() > RING_MS) return
        const peer = profilesRef.current.find((p) => p.id === sg.from_id)
        if (!peer) return
        if (s.phase !== 'idle' && s.phase !== 'ended') {
          await supabase.from('call_signals').insert({ call_id: sg.call_id, to_id: sg.from_id, kind: 'busy' })
          return
        }
        // 시크릿 모드 중엔 울리지 않음 (상대에겐 부재중으로)
        if (pausedRef.current) return
        callId.current = sg.call_id
        caller.current = false
        pendingOffer.current = sg.payload?.sdp ?? null
        setState({ phase: 'incoming', peer, startedAt: null, muted: false, speaker: false, canRoute: false, note: '' })
        tone.current = makeTone('ring')
        tone.current.start()
        return
      }
      if (sg.call_id !== callId.current) return
      if (sg.kind === 'answer' && s.phase === 'outgoing' && pc.current && sg.payload?.sdp) {
        if (ringTimer.current) clearTimeout(ringTimer.current)
        stopTone()
        setState((x) => ({ ...x, phase: 'connecting' }))
        await pc.current.setRemoteDescription(sg.payload.sdp)
        failTimer.current = window.setTimeout(() => {
          if (st.current.phase === 'connecting') {
            send(sg.from_id, 'hangup')
            finish('연결할 수 없어요. 와이파이·데이터를 바꿔 다시 걸어 보세요.')
          }
        }, 15_000)
        return
      }
      if (sg.kind === 'decline') {
        logToChat(sg.from_id, '📞 거절된 통화')
        return finish('상대가 받을 수 없어요')
      }
      if (sg.kind === 'busy') return finish('상대가 통화 중이에요')
      if (sg.kind === 'cancel') return finish(s.phase === 'incoming' ? '' : '통화가 끝났어요')
      if (sg.kind === 'hangup') return finish('통화가 끝났어요')
    },
    [send, finish, logToChat],
  )

  useEffect(() => {
    if (!myId) return
    const ch = supabase
      .channel('calls')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `to_id=eq.${myId}` }, (p) => onSignal(p.new as Signal))
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [myId, onSignal])

  // 페이지를 닫으면 상대에게 끊김 알림
  useEffect(() => {
    const bye = () => {
      const s = st.current
      if (s.peer && s.phase !== 'idle' && s.phase !== 'ended') send(s.peer.id, s.phase === 'incoming' ? 'decline' : s.phase === 'outgoing' ? 'cancel' : 'hangup')
    }
    window.addEventListener('pagehide', bye)
    return () => window.removeEventListener('pagehide', bye)
  }, [send])

  return { state, start, accept, decline, hangup, toggleMute, toggleSpeaker }
}
