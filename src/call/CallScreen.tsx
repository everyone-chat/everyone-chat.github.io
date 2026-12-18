import { useEffect, useState } from 'react'
import Avatar from '../components/Avatar'
import type { CallState } from './useCall'

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

type Props = {
  state: CallState
  onAccept: () => void
  onDecline: () => void
  onHangup: () => void
  onMute: () => void
  onSpeaker: () => void
}

/** 통화 화면 (작게 줄이면 위쪽 띠로) */
export default function CallScreen({ state, onAccept, onDecline, onHangup, onMute, onSpeaker }: Props) {
  const [mini, setMini] = useState(false)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (state.phase !== 'active') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [state.phase])
  useEffect(() => {
    if (state.phase === 'incoming') setMini(false)
  }, [state.phase])

  if (state.phase === 'idle' || !state.peer) return null
  const p = state.peer
  const status =
    state.phase === 'outgoing'
      ? '전화 거는 중…'
      : state.phase === 'incoming'
        ? '음성 통화가 왔어요'
        : state.phase === 'connecting'
          ? '연결 중…'
          : state.phase === 'active'
            ? mmss(now - (state.startedAt ?? now))
            : state.note || '통화 종료'

  if (mini && state.phase !== 'incoming' && state.phase !== 'ended') {
    return (
      <button
        onClick={() => setMini(false)}
        className="pop fixed left-1/2 top-2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#2E8B57] px-4 py-2 text-sm text-[#ffffff] shadow-lg"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#ffffff]" />
        {p.nickname} · {status}
      </button>
    )
  }

  const btn = 'squish grid h-16 w-16 place-items-center rounded-full text-2xl shadow-lg'
  return (
    <div className="fade-in fixed inset-0 z-[60] flex flex-col items-center justify-between bg-gradient-to-b from-[#2B2740] to-[#4A3F66] px-6 pb-14 pt-16 text-[#ffffff]">
      {state.phase !== 'incoming' && state.phase !== 'ended' && (
        <button onClick={() => setMini(true)} className="absolute left-4 top-4 rounded-full bg-[#ffffff]/15 px-3 py-1.5 text-xs">
          ⌄ 작게
        </button>
      )}
      <div className="flex flex-col items-center gap-3">
        <div className={`rounded-full bg-[#ffffff]/10 p-3 ${state.phase === 'incoming' || state.phase === 'outgoing' ? 'animate-pulse' : ''}`}>
          <Avatar look={p.emoji} color={p.color} size={120} headOnly />
        </div>
        <h2 className="font-cute text-3xl">{p.nickname}</h2>
        <p className="text-sm text-[#ffffff]/80">{status}</p>
        {state.muted && state.phase === 'active' && <p className="text-xs text-[#ffd166]">음소거 중</p>}
      </div>

      {state.phase === 'incoming' ? (
        <div className="flex w-full max-w-xs justify-between">
          <div className="flex flex-col items-center gap-2">
            <button onClick={onDecline} className={`${btn} bg-[#E25A6A]`} aria-label="거절">
              ✕
            </button>
            <span className="text-xs">거절</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button onClick={onAccept} className={`${btn} animate-bounce bg-[#2E9E5B]`} aria-label="받기">
              📞
            </button>
            <span className="text-xs">받기</span>
          </div>
        </div>
      ) : state.phase === 'ended' ? (
        <div className="h-16" />
      ) : (
        <div className="flex w-full max-w-xs justify-between">
          <div className="flex flex-col items-center gap-2">
            <button onClick={onMute} className={`${btn} ${state.muted ? 'bg-[#ffffff] text-[#2B2740]' : 'bg-[#ffffff]/15'}`} aria-label="음소거">
              {state.muted ? '🔇' : '🎙️'}
            </button>
            <span className="text-xs">{state.muted ? '음소거 해제' : '음소거'}</span>
          </div>
          {state.canRoute && (
            <div className="flex flex-col items-center gap-2">
              <button onClick={onSpeaker} className={`${btn} ${state.speaker ? 'bg-[#ffffff] text-[#2B2740]' : 'bg-[#ffffff]/15'}`} aria-label="스피커">
                {state.speaker ? '🔊' : '📱'}
              </button>
              <span className="text-xs">{state.speaker ? '스피커' : '수화기'}</span>
            </div>
          )}
          <div className="flex flex-col items-center gap-2">
            <button onClick={onHangup} className={`${btn} bg-[#E25A6A]`} aria-label="끊기">
              ✕
            </button>
            <span className="text-xs">{state.phase === 'outgoing' ? '취소' : '끊기'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
