import { useState } from 'react'
import ProfileEditor from '../components/ProfileEditor'
import AccountPanel from '../components/AccountPanel'
import PushPanel from '../components/PushPanel'
import Guide from '../guide/Guide'
import { PUSH_READY } from '../config'
import Icon, { type IconName } from '../components/Icon'
import { STATUSES, type Profile } from '../types'

type Sub = 'profile' | 'account' | 'push' | 'view' | 'guide'
const SUBTABS: { id: Sub; label: string; icon: IconName }[] = [
  { id: 'profile', label: '프로필', icon: 'bear' },
  { id: 'account', label: '계정', icon: 'key' },
  { id: 'push', label: '알림', icon: 'bell' },
  { id: 'view', label: '화면', icon: 'palette' },
  { id: 'guide', label: '가이드', icon: 'book' },
]

type Props = {
  me: Profile
  onSaveProfile: (v: { nickname: string; emoji: string; color: string }) => Promise<boolean>
  onChangeStatus: (status: string) => void
  onClaimAdmin: (code: string) => Promise<boolean>
  onLeave: () => Promise<void>
  friends: Profile[]
  allMembers: Profile[]
  onSetCode: (code: string) => Promise<string | null>
  onAddFriend: (code: string) => Promise<string | null>
  onRemoveFriend: (p: Profile) => Promise<boolean>
  onKick: (p: Profile) => Promise<boolean>
  banned: Profile[]
  onUnban: (p: Profile) => Promise<boolean>
  onPurge: (p: Profile) => Promise<boolean>
  onSetInvite: (code: string) => Promise<string | null>
  settingsPanel?: React.ReactNode
}

export default function Me({ me, onSaveProfile, onChangeStatus, onClaimAdmin, onLeave, settingsPanel }: Props) {
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminCode, setAdminCode] = useState('')
  const [adminNotice, setAdminNotice] = useState('')
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [nickname, setNickname] = useState(me.nickname)
  const [emoji, setEmoji] = useState(me.emoji)
  const [color, setColor] = useState(me.color)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [sub, setSub] = useState<Sub>('profile')

  const dirty = nickname.trim() !== me.nickname || emoji !== me.emoji || color !== me.color

  async function save() {
    if (!nickname.trim()) {
      setNotice('닉네임을 입력해 주세요.')
      return
    }
    setSaving(true)
    const ok = await onSaveProfile({ nickname: nickname.trim(), emoji, color })
    setSaving(false)
    setNotice(ok ? '저장했어요!' : '저장에 실패했어요. 다시 시도해 주세요.')
  }

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-gradient-to-b from-[var(--bg-warm)] to-[var(--bg-cool)]">
      <div className="mx-auto max-w-md px-5 pb-12 pt-7">
        <h1 className="mb-4 font-cute text-2xl">설정</h1>
        <div className="no-scrollbar sticky top-0 z-10 -mx-5 mb-5 flex gap-1.5 overflow-x-auto bg-[var(--bg-warm)]/90 px-5 py-2 backdrop-blur">
          {SUBTABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              className={`squish shrink-0 rounded-full px-3.5 py-2 text-sm ${sub === t.id ? 'bg-accent text-white shadow-[0_3px_0_var(--color-accent-deep)]' : 'bg-white/80 text-ink'}`}
            >
              <Icon name={t.icon} size={20} className="mr-1" />
              {t.label}
            </button>
          ))}
        </div>

        {sub === 'profile' && (<>
        <section className="rounded-[28px] border-2 border-white bg-white/70 px-5 py-6 shadow-[0_8px_24px_rgba(120,110,170,0.1)]">
          <ProfileEditor
            nickname={nickname}
            look={emoji}
            color={color}
            onChange={(v) => {
              setNotice('')
              if (v.nickname !== undefined) setNickname(v.nickname)
              if (v.look) setEmoji(v.look)
              if (v.color) setColor(v.color)
            }}
          />
          <button
            onClick={save}
            disabled={!dirty || saving}
            className="squish mt-5 w-full rounded-2xl bg-accent py-3 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)] disabled:opacity-40"
          >
            {saving ? '저장 중…' : '저장하기'}
          </button>
          {notice && <p className="mt-2 text-center text-sm text-ink-soft">{notice}</p>}
        </section>


        <section className="mt-7 rounded-[28px] border-2 border-white bg-white/70 px-5 py-6">
          <h2 className="mb-4 font-cute text-lg">지금 나는…</h2>
          <div className="grid grid-cols-4 gap-2">
            {STATUSES.map((s) => (
              <button
                key={s.id}
                onClick={() => onChangeStatus(s.id)}
                className={`squish flex flex-col items-center gap-1 rounded-2xl py-3 ${
                  s.id === me.status ? 'bg-white shadow-[0_0_0_3px_var(--color-accent)]' : 'bg-white/60'
                }`}
              >
                <Icon name={s.img} size={34} />
                <span className="text-sm">{s.label}</span>
              </button>
            ))}
          </div>
        </section>

        </>)}

        {sub === 'account' && (<>
        <AccountPanel />

        <section className="mt-7 rounded-[28px] border-2 border-white bg-white/70 px-5 py-6">
          {me.is_admin ? (
            <p className="text-center font-cute text-lg"><Icon name="crown" size={26} className="mr-1" />마스터 권한이 있어요</p>
          ) : !adminOpen ? (
            <button onClick={() => setAdminOpen(true)} className="w-full text-center text-sm text-ink-soft underline">
              마스터 코드 입력
            </button>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!adminCode.trim()) return
                const ok = await onClaimAdmin(adminCode)
                setAdminNotice(ok ? '' : '마스터 코드가 맞지 않아요.')
                if (ok) setAdminCode('')
              }}
              className="flex gap-2"
            >
              <input
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="마스터 코드"
                autoCapitalize="off"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-2xl border-2 border-white bg-white px-4 py-2.5 outline-none focus:border-accent"
              />
              <button className="squish rounded-2xl bg-ink px-4 font-cute text-white">확인</button>
            </form>
          )}
          {me.is_admin && (
            <p className="mt-2 text-center text-xs leading-relaxed text-ink-soft">
              위 멤버 관리에서 누구든 내보낼 수 있고, 내 대화방에서는 상대 메시지도 지우거나 대화를 전부 비울 수 있어요.
            </p>
          )}
          {adminNotice && <p className="mt-2 text-center text-sm text-accent-deep">{adminNotice}</p>}
        </section>

        <button
          onClick={async () => {
            if (!confirmLeave) return setConfirmLeave(true)
            setLeaving(true)
            await onLeave()
          }}
          disabled={leaving}
          className={`squish mt-7 w-full rounded-2xl py-3 font-cute text-base ${
            confirmLeave ? 'bg-[#E25A6A] text-white' : 'bg-white/70 text-[#E25A6A]'
          }`}
        >
          {leaving ? '나가는 중…' : confirmLeave ? '정말 나갈까요? 한 번 더 누르기' : '채팅방 나가기'}
        </button>
        {confirmLeave && !leaving && (
          <p className="mt-2 text-center text-xs text-ink-soft">
            보낸 메시지는 남아요. 나중에 입장 코드로 다시 들어올 수 있어요.
          </p>
        )}

        </>)}

        {sub === 'push' && (PUSH_READY ? <PushPanel /> : <p className="text-center text-sm text-ink-soft">알림을 쓸 수 없어요.</p>)}

        {sub === 'view' && settingsPanel}

        {sub === 'guide' && (

        <section className="rounded-[28px] border-2 border-white bg-white/70 px-4 py-5">
          <div className="mb-3 flex items-center gap-2 px-1">
            <h2 className="flex-1 font-cute text-lg"><Icon name="book" size={24} className="mr-1" />사용 가이드</h2>
            <button
              onClick={() => {
                const u = `${location.origin}${location.pathname}#guide`
                navigator.clipboard?.writeText(u).then(() => alert('가이드북 주소를 복사했어요. 친구에게 보내 주세요.'))
              }}
              className="squish rounded-full bg-white px-3 py-1.5 text-xs"
            >
              <Icon name="link" size={16} /> 주소 복사
            </button>
          </div>
          <Guide compact />
        </section>
        )}

      </div>
    </div>
  )
}
