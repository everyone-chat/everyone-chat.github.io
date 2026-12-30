import { useEffect, useMemo, useRef, useState } from 'react'
import Avatar from '../components/Avatar'
import Sheet from '../components/Sheet'
import IsoScene, { seatsOf, type IPerson } from '../iso/IsoScene'
import IsoEditor, { moveItem } from '../iso/IsoEditor'
import { clampFloor, parseChar, spotFor, type IsoRoom as RoomData } from '../iso/data'
import { useRoom } from '../room/useRoom'
import { useRoomInvites, type RoomInvite } from '../room/useRoomInvites'
import { useRoomLive } from '../room/useRoomLive'
import { useRoomChat } from '../room/useRoomChat'
import Icon from '../components/Icon'
import { STATUSES, isOnline, statusOf, timeAgo, type Profile } from '../types'

type Props = {
  me: Profile
  /** 나 + 친구 */
  profiles: Profile[]
  /** 모든 멤버 (친구의 방에 같이 있는 사람 이름 보기용) */
  allMembers: Profile[]
  now: number
  onChangeStatus: (status: string) => void
  onGreet: (p: Profile) => void
  onKick: (p: Profile) => Promise<boolean>
}

// 마이룸: 내 방 또는 초대받은 친구 방. 초대를 수락한 사람끼리 같은 방에서 실시간으로 함께 돌아다님
export default function Plaza(props: Props) {
  const { me, profiles, allMembers } = props
  const inv = useRoomInvites(me.id)
  const [owner, setOwner] = useState(me.id)
  const byId = useMemo(() => new Map(allMembers.concat(profiles).map((p) => [p.id, p])), [allMembers, profiles])

  const joinedRooms = inv.invites.filter((i) => i.member_id === me.id && i.status === 'accepted' && byId.has(i.owner_id))
  const incoming = inv.invites.filter((i) => i.member_id === me.id && i.status === 'pending' && byId.has(i.owner_id))
  // 나간 방이면 내 방으로
  useEffect(() => {
    if (owner !== me.id && !joinedRooms.some((i) => i.owner_id === owner)) setOwner(me.id)
  }, [owner, me.id, joinedRooms])

  const ownerProfile = byId.get(owner) ?? me
  const members = [owner, ...inv.invites.filter((i) => i.owner_id === owner && i.status === 'accepted').map((i) => i.member_id)]
    .filter((id, k, a) => a.indexOf(id) === k)
    .map((id) => byId.get(id))
    .filter((p): p is Profile => !!p)

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[var(--bg-warm)] to-[var(--bg-cool)]">
      {(joinedRooms.length > 0 || incoming.length > 0) && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pt-4">
          <RoomChip active={owner === me.id} onClick={() => setOwner(me.id)}>🏠 내 방</RoomChip>
          {joinedRooms.map((i) => (
            <RoomChip key={i.owner_id} active={owner === i.owner_id} onClick={() => setOwner(i.owner_id)}>
              🏡 {byId.get(i.owner_id)?.nickname}의 방
            </RoomChip>
          ))}
        </div>
      )}
      {incoming.map((i) => (
        <InviteBanner key={i.owner_id} from={byId.get(i.owner_id)!} onAccept={() => inv.accept(i.owner_id).then((ok) => ok && setOwner(i.owner_id))} onDecline={() => inv.remove(i.owner_id, me.id)} />
      ))}
      <RoomView key={owner} {...props} owner={ownerProfile} members={members} invites={inv.invites} inv={inv} onLeft={() => setOwner(me.id)} />
    </div>
  )
}

function RoomChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`squish shrink-0 rounded-full px-3.5 py-1.5 text-sm ${active ? 'bg-accent text-white shadow-[0_3px_0_var(--color-accent-deep)]' : 'bg-white/80'}`}>
      {children}
    </button>
  )
}

function InviteBanner({ from, onAccept, onDecline }: { from: Profile; onAccept: () => void; onDecline: () => void }) {
  return (
    <div className="pop mx-4 mt-3 flex items-center gap-3 rounded-3xl border-2 border-white bg-white/90 px-3 py-2.5 shadow-sm">
      <Avatar look={from.emoji} size={40} headOnly />
      <p className="min-w-0 flex-1 text-sm leading-snug">
        <b>{from.nickname}</b>님이 방에 초대했어요
      </p>
      <button onClick={onAccept} className="squish rounded-full bg-accent px-3 py-1.5 text-xs text-white">
        수락
      </button>
      <button onClick={onDecline} className="squish rounded-full bg-[#F1EEF6] px-3 py-1.5 text-xs text-ink-soft">
        거절
      </button>
    </div>
  )
}

type ViewProps = Props & {
  owner: Profile
  members: Profile[]
  invites: RoomInvite[]
  inv: ReturnType<typeof useRoomInvites>
  onLeft: () => void
}

function RoomView(p: ViewProps) {
  const isOwner = p.owner.id === p.me.id
  const { data, status: saveStatus, update, save } = useRoom(p.owner.id, isOwner)
  if (!data)
    return (
      <div className="px-2 pt-3">
        <div className="grid aspect-square place-items-center rounded-3xl border-2 border-white bg-white/60 font-cute text-ink-soft">방을 불러오는 중…</div>
      </div>
    )
  return <LiveRoom {...p} data={data} isOwner={isOwner} saveStatus={saveStatus} update={update} save={save} />
}

function LiveRoom({
  me,
  profiles,
  now,
  onChangeStatus,
  onGreet,
  onKick,
  owner,
  members,
  invites,
  inv,
  onLeft,
  data,
  isOwner,
  saveStatus,
  update,
  save,
}: ViewProps & {
  data: RoomData
  isOwner: boolean
  saveStatus: string
  update: (fn: (d: RoomData) => RoomData) => void
  save: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [confirmKick, setConfirmKick] = useState(false)
  const [kickError, setKickError] = useState('')
  const [confirmLeave, setConfirmLeave] = useState(false)

  const spotOf = (id: string, i: number) => data.pos[id] ?? spotFor(i)
  const myStart = useMemo(() => spotOf(me.id, Math.max(0, members.findIndex((m) => m.id === me.id) - 1)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const live = useRoomLive(owner.id, me.id, myStart, 2.6)
  const chat = useRoomChat(owner.id)
  const [nowT, setNowT] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNowT(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  // 8초 안에 한 말은 머리 위 말풍선으로
  const sayOf = (id: string) => {
    for (let i = chat.msgs.length - 1; i >= 0; i--) {
      const m = chat.msgs[i]
      if (nowT - new Date(m.created_at).getTime() > 8000) break
      if (m.sender_id === id) return m.body
    }
    return undefined
  }

  const people: IPerson[] = members.map((m, i) => {
    const present = live.here.has(m.id)
    const w = present ? live.walkers[m.id] : undefined
    const pos = w ?? spotOf(m.id, Math.max(0, i - 1))
    return {
      id: m.id,
      char: parseChar(m.emoji),
      status: m.status,
      name: m.nickname,
      x: pos.u,
      z: pos.v,
      me: m.id === me.id,
      online: present,
      admin: m.is_admin,
      walking: w?.walking,
      vx: w?.vx,
      vz: w?.vz,
      say: sayOf(m.id),
      fx: live.fx[m.id] && live.fx[m.id].until > nowT ? live.fx[m.id].e : undefined,
      holdWith: live.holds[m.id] && live.here.has(live.holds[m.id]) ? live.holds[m.id] : undefined,
    }
  })
  // 상호작용 동작: 상대 쪽을 바라보게
  for (const p of people) {
    const f = live.fx[p.id]
    const partner = (id?: string) => people.find((x) => x.id === id)
    if (f && f.until > nowT && f.pose) {
      const q = partner(f.with)
      p.pose = f.pose
      p.poseFlip = f.pose.endsWith('S') ? !!q && q.x < p.x : false
    } else if (p.holdWith) {
      const q = partner(p.holdWith)
      p.pose = 'holdF'
      p.poseFlip = !!q && q.x < p.x
    }
  }

  // ---- 캐릭터 상호작용 ----
  const posOf = (id: string) => {
    const w = live.walkers[id]
    if (w) return { x: w.u, z: w.v }
    const p = people.find((x) => x.id === id)
    return p ? { x: p.x, z: p.z } : null
  }
  const myHold = live.holds[me.id]
  const holdSide = useRef(1)
  useEffect(() => {
    if (!myHold) return
    const a = posOf(me.id)
    const b = posOf(myHold)
    holdSide.current = a && b && a.x < b.x ? -1 : 1
    // 상대가 걸어가는 곳 옆으로 따라감
    const id = window.setInterval(() => {
      const t = live.targetOf(myHold)
      const mine = live.targetOf(me.id)
      if (!t) return
      const d = clampFloor(t.u + holdSide.current * 1.35, t.v)
      if (!mine || Math.hypot(mine.u - d.x, mine.v - d.z) > 0.3) live.walkTo(d.x, d.z)
    }, 300)
    return () => clearInterval(id)
  }, [myHold]) // eslint-disable-line react-hooks/exhaustive-deps

  function goNear(target: string, gap: number) {
    const a = posOf(me.id)
    const b = posOf(target)
    if (!a || !b) return 0
    const side = a.x < b.x ? -1 : 1
    const d = clampFloor(b.x + side * gap, b.z)
    const dist = Math.hypot(d.x - a.x, d.z - a.z)
    walk(d.x, d.z, true)
    return (dist / 2.6) * 1000 + 150
  }
  const [actMsg, setActMsg] = useState('')
  useEffect(() => {
    if (!actMsg) return
    const t = window.setTimeout(() => setActMsg(''), 2200)
    return () => clearTimeout(t)
  }, [actMsg])
  function act(kind: string, target: string) {
    setProfileId(null)
    setActMsg('')
    const later = (ms: number, f: () => void) => window.setTimeout(f, ms)
    if (kind === 'hand') {
      const ms = goNear(target, 1.35)
      later(ms, () => {
        live.hold(target)
        live.sendFx([me.id, target], '🤝')
      })
    } else if (kind === 'sit') {
      const b = posOf(target)
      if (!b) return
      const all = data.items.flatMap(seatsOf)
      const taken = (s: { x: number; z: number }) => people.some((p) => p.id !== me.id && Math.hypot(p.x - s.x, p.z - s.z) < 0.15)
      const hisSeat = all.find((s) => Math.hypot(s.x - b.x, s.z - b.z) < 0.15)
      const pool = (hisSeat ? all.filter((s) => s.item.id === hisSeat.item.id) : []).filter((s) => !taken(s))
      const list = (pool.length ? pool : all.filter((s) => !taken(s))).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))
      const s0 = list[0]
      if (!s0) return setActMsg('앉을 자리가 없어요')
      if (myHold) live.hold(null)
      walk(s0.x, s0.z, true)
    } else {
      const gap = kind === 'hug' ? 0.85 : kind === 'five' ? 1.25 : 1.6
      const pose = kind === 'hug' ? 'hugS' : kind === 'five' ? 'fiveS' : kind === 'wave' ? 'waveF' : undefined
      const e = kind === 'hug' ? '🤗' : kind === 'five' ? '🙌' : kind === 'heart' ? '💗' : '👋'
      if (kind === 'heart') return live.sendFx([me.id, target], e)
      const ms = goNear(target, gap)
      later(ms, () => live.sendFx([me.id, target], e, 2800, pose))
    }
  }

  function walk(u: number, v: number, keepHold = false) {
    if (!keepHold && live.holds[me.id] && !live.here.has(live.holds[me.id])) live.hold(null)
    live.walkTo(u, v)
    // 마지막 자리 기억 (다음에 들어왔을 때 / 다른 사람이 볼 때)
    update((d) => ({ ...d, pos: { ...d.pos, [me.id]: { u, v } } }))
  }

  const presentCount = members.filter((m) => live.here.has(m.id)).length
  const myStatus = statusOf(me.status)
  const sel = profileId ? members.find((x) => x.id === profileId) ?? profiles.find((x) => x.id === profileId) ?? null : null
  const friends = profiles.filter((x) => x.id !== me.id)
  const stateOf = (id: string) => invites.find((i) => i.owner_id === me.id && i.member_id === id)?.status
  const saveText =
    saveStatus === 'saving' ? '저장 중…' : saveStatus === 'saved' ? '저장됨 ✓' : saveStatus === 'error' ? '저장 실패 · 다시 시도' : '자동 저장'

  return (
    <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
      <header className="flex items-center justify-between gap-2 px-5 pb-2 pt-4">
        <div className="min-w-0">
          <h1 className="font-cute text-2xl leading-tight">{isOwner ? '마이룸' : `${owner.nickname}의 방`}</h1>
          <p className="truncate text-sm text-ink-soft">
            함께하는 사람 {members.length}명 · <span className="text-[#3DBE7A]">●</span> 지금 방에 {presentCount}명
          </p>
        </div>
        <button
          onClick={() => setStatusOpen(true)}
          className="squish flex shrink-0 items-center gap-1 rounded-full border-2 border-white bg-white/80 px-3 py-1.5 text-sm shadow-sm"
        >
          <Icon name={myStatus.img} size={20} />
          {myStatus.label}
        </button>
      </header>

      <div className="px-2">
        <div className="relative overflow-hidden rounded-3xl border-2 border-white shadow-[0_8px_24px_rgba(120,110,170,0.15)]">
          <IsoScene
            data={data}
            people={people}
            editable={editing}
            selected={selected}
            onSelect={setSelected}
            onMoveItem={(id, x, z) => update((d) => moveItem(d, id, x, z))}
            followId={me.id}
            onTapFloor={walk}
            onTapPerson={(id) => {
              if (editing) return
              setProfileId(id)
              setConfirmKick(false)
              setKickError('')
            }}
            className="block aspect-square h-auto w-full"
          />
          {myHold && (
            <button onClick={() => live.hold(null)} className="squish absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-sm shadow">
              💞 {members.find((m) => m.id === myHold)?.nickname ?? ''}와 손잡는 중 · 놓기
            </button>
          )}
          {actMsg && <p className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-sm shadow">{actMsg}</p>}
        </div>
      </div>

      {!editing && <RoomChat msgs={chat.msgs} send={chat.send} meId={me.id} nameOf={(id) => (members.find((m) => m.id === id) ?? profiles.find((m) => m.id === id))?.nickname ?? '알 수 없음'} />}

      <div className="mt-3 px-4 pb-6">
        {editing ? (
          <IsoEditor
            data={data}
            update={update}
            selected={selected}
            setSelected={setSelected}
            onDone={() => {
              setEditing(false)
              setSelected(null)
            }}
          />
        ) : (
          <section className="rounded-[24px] border-2 border-white bg-white/75 p-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setEditing(true)
                  setSelected(null)
                }}
                className="squish flex-1 rounded-2xl bg-accent py-3 font-cute text-white shadow-[0_4px_0_var(--color-accent-deep)]"
              >
                <Icon name="sofa" size={24} /> {isOwner ? '방 꾸미기' : '같이 꾸미기'}
              </button>
              {isOwner ? (
                <button onClick={() => setInviteOpen(true)} className="squish flex-1 rounded-2xl bg-white py-3 font-cute text-ink shadow-sm">
                  <Icon name="wave" size={24} /> 친구 초대
                </button>
              ) : (
                <button
                  onClick={async () => {
                    if (!confirmLeave) return setConfirmLeave(true)
                    if (await inv.remove(owner.id, me.id)) onLeft()
                  }}
                  className={`squish flex-1 rounded-2xl py-3 font-cute shadow-sm ${confirmLeave ? 'bg-[#E25A6A] text-white' : 'bg-white text-ink'}`}
                >
                  {confirmLeave ? '정말 나갈까요?' : <><Icon name="door" size={22} /> 방 나가기</>}
                </button>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-xs leading-relaxed text-ink-soft">
                바닥을 누르면 그쪽으로 걸어가요.
                {isOwner && members.length <= 1 ? ' 친구를 초대하면 같은 방에서 함께 돌아다닐 수 있어요.' : ' 같은 방에 들어온 친구는 실시간으로 함께 움직여요.'}
              </p>
              <button
                onClick={() => saveStatus === 'error' && save()}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${saveStatus === 'error' ? 'bg-[#E25A6A] text-white' : 'bg-white text-ink-soft'}`}
              >
                {saveText}
              </button>
            </div>
          </section>
        )}
      </div>

      {inviteOpen && (
        <Sheet onClose={() => setInviteOpen(false)}>
          <h2 className="mb-1 text-center font-cute text-xl">내 방에 친구 초대</h2>
          <p className="mb-4 text-center text-xs text-ink-soft">친구가 수락하면 내 방에서 함께 돌아다니고 같이 꾸밀 수 있어요.</p>
          {friends.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-soft">아직 친구가 없어요. [친구] 탭에서 먼저 친구를 추가해 주세요.</p>
          ) : (
            <ul className="flex flex-col gap-2 pb-4">
              {friends.map((f) => {
                const st = stateOf(f.id)
                return (
                  <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-white/80 px-3 py-2">
                    <Avatar look={f.emoji} size={40} headOnly />
                    <span className="min-w-0 flex-1 truncate">{f.nickname}</span>
                    {!st ? (
                      <button onClick={() => inv.invite(f.id)} className="squish rounded-full bg-accent px-3 py-1.5 text-xs text-white">
                        초대하기
                      </button>
                    ) : st === 'pending' ? (
                      <button onClick={() => inv.remove(me.id, f.id)} className="squish rounded-full bg-[#F1EEF6] px-3 py-1.5 text-xs text-ink-soft">
                        수락 대기 · 취소
                      </button>
                    ) : (
                      <button onClick={() => inv.remove(me.id, f.id)} className="squish rounded-full bg-white px-3 py-1.5 text-xs text-[#E25A6A] shadow-sm">
                        함께하는 중 · 내보내기
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Sheet>
      )}

      {sel && (
        <Sheet onClose={() => setProfileId(null)}>
          <div className="flex flex-col items-center gap-3 pb-4">
            <Avatar look={sel.emoji} size={92} status={sel.status} />
            <div className="text-center">
              <h2 className="font-cute text-2xl">
                {sel.is_admin && <Icon name="crown" size={24} className="mr-1" />}
                {sel.id === me.id ? `${sel.nickname} (나)` : sel.nickname}
              </h2>
              <p className="mt-1 text-ink-soft">
                <Icon name={statusOf(sel.status).img} size={18} /> {statusOf(sel.status).label}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                {sel.id === me.id || isOnline(sel, now) ? '🟢 지금 접속 중' : `마지막 접속 ${timeAgo(sel.last_seen, now)}`}
              </p>
            </div>
            {sel.id !== me.id && live.here.has(sel.id) && !editing && (
              <div className="grid w-full grid-cols-3 gap-2">
                {[
                  ['hand', myHold === sel.id ? '손 놓기' : '손잡기', '🤝'],
                  ['sit', '옆에 앉기', '🪑'],
                  ['wave', '인사하기', '👋'],
                  ['five', '하이파이브', '🙌'],
                  ['hug', '안아주기', '🤗'],
                  ['heart', '하트 보내기', '💗'],
                ].map(([k, label, e]) => (
                  <button
                    key={k}
                    onClick={() => {
                      if (k === 'hand' && myHold === sel.id) {
                        live.hold(null)
                        setProfileId(null)
                        return
                      }
                      act(k, sel.id)
                    }}
                    className="squish flex flex-col items-center gap-0.5 rounded-2xl bg-white py-2.5 text-xs shadow-sm"
                  >
                    <span className="text-2xl">{e}</span>
                    {label}
                  </button>
                ))}
              </div>
            )}
            {sel.id !== me.id && (
              <button
                onClick={() => {
                  onGreet(sel)
                  setProfileId(null)
                }}
                className="squish mt-2 w-full rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)]"
              >
                <Icon name="chat" size={24} /> 1:1 채팅하기
              </button>
            )}
            {me.is_admin && sel.id !== me.id && !sel.is_admin && (
              <button
                onClick={async () => {
                  if (!confirmKick) return setConfirmKick(true)
                  const ok = await onKick(sel)
                  if (ok) setProfileId(null)
                  else setKickError('내보내기에 실패했어요.')
                }}
                className={`squish w-full rounded-2xl py-3 font-cute text-base ${confirmKick ? 'bg-[#E25A6A] text-white' : 'bg-white text-[#E25A6A]'}`}
              >
                {confirmKick ? `정말 ${sel.nickname} 님을 내보낼까요? 한 번 더 누르기` : '채팅방에서 내보내기'}
              </button>
            )}
            {kickError && <p className="text-sm text-accent-deep">{kickError}</p>}
          </div>
        </Sheet>
      )}

      {statusOpen && (
        <Sheet onClose={() => setStatusOpen(false)}>
          <h2 className="mb-3 text-center font-cute text-xl">지금 나는…</h2>
          <div className="grid grid-cols-4 gap-2 pb-4">
            {STATUSES.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  onChangeStatus(s.id)
                  setStatusOpen(false)
                }}
                className={`squish flex flex-col items-center gap-1 rounded-2xl py-3 ${s.id === me.status ? 'bg-white shadow-[0_0_0_3px_var(--color-accent)]' : 'bg-white/70'}`}
              >
                <Icon name={s.img} size={34} />
                <span className="text-xs">{s.label}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  )
}

function RoomChat({ msgs, send, meId, nameOf }: { msgs: { id: number; sender_id: string; body: string; created_at: string }[]; send: (t: string) => Promise<boolean>; meId: string; nameOf: (id: string) => string }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const b = boxRef.current
    if (b) b.scrollTop = b.scrollHeight
  }, [msgs.length, open])
  async function submit() {
    if (!text.trim() || busy) return
    setBusy(true)
    const ok = await send(text)
    setBusy(false)
    if (ok) setText('')
  }
  const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="flex items-center gap-2"
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        placeholder="방에서 말하기"
        className="min-w-0 flex-1 rounded-full border-2 border-white bg-white px-4 py-2 text-[16px] outline-none focus:border-accent/40"
      />
      <button type="submit" disabled={!text.trim() || busy} className="squish shrink-0 rounded-full bg-accent px-4 py-2 font-cute text-white disabled:opacity-40">
        보내기
      </button>
    </form>
  )
  return (
    <div className="mt-3 px-4">
      <div className="flex items-center gap-2 rounded-[24px] border-2 border-white bg-white/75 p-2">
        <button onClick={() => setOpen(true)} className="squish shrink-0 rounded-full bg-white px-3 py-2 text-sm shadow-sm" aria-label="대화 보기">
          💬 {msgs.length > 0 ? msgs.length : ''}
        </button>
        <div className="min-w-0 flex-1">{form}</div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#2B2540]/45 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="mx-auto mt-auto flex max-h-[78vh] w-full max-w-md flex-col rounded-t-[28px] bg-white/80 p-4 backdrop-blur-md" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-cute text-lg">방 대화</h2>
              <button onClick={() => setOpen(false)} className="squish grid h-9 w-9 place-items-center rounded-full bg-white text-lg" aria-label="닫기">
                ✕
              </button>
            </div>
            <div ref={boxRef} className="no-scrollbar mb-3 flex min-h-[30vh] flex-1 flex-col gap-2 overflow-y-auto">
              {msgs.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-soft">아직 나눈 대화가 없어요.</p>
              ) : (
                msgs.map((m) =>
                  m.sender_id === meId ? (
                    <div key={m.id} className="flex items-end justify-end gap-1">
                      <span className="text-[10px] text-ink-soft">{hhmm(m.created_at)}</span>
                      <span className="max-w-[75%] break-words rounded-2xl rounded-br-md bg-accent px-3 py-1.5 text-sm text-white">{m.body}</span>
                    </div>
                  ) : (
                    <div key={m.id} className="flex flex-col items-start">
                      <span className="mb-0.5 px-1 text-[11px] text-ink-soft">{nameOf(m.sender_id)}</span>
                      <div className="flex items-end gap-1">
                        <span className="max-w-[75%] break-words rounded-2xl rounded-bl-md bg-white px-3 py-1.5 text-sm">{m.body}</span>
                        <span className="text-[10px] text-ink-soft">{hhmm(m.created_at)}</span>
                      </div>
                    </div>
                  ),
                )
              )}
            </div>
            {form}
          </div>
        </div>
      )}
    </div>
  )
}
