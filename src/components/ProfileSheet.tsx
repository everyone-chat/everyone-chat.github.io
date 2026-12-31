import { useState, type ReactNode } from 'react'
import Avatar from './Avatar'
import Icon from './Icon'
import Sheet from './Sheet'
import { isOnline, statusOf, timeAgo, type Profile } from '../types'

type Props = {
  p: Profile
  me: Profile
  now: number
  onClose: () => void
  /** 1:1 채팅 열기 (채팅방 안에서는 없음) */
  onChat?: () => void
  /** 마스터: 채팅방에서 내보내기 */
  onKick?: (p: Profile) => Promise<boolean>
  /** 이름 아래 추가 버튼 (마이룸 상호작용 등) */
  children?: ReactNode
  /** 맨 아래 추가 버튼 (내 방에서 내보내기 등) */
  footer?: ReactNode
}

/** 상대 프로필 시트: 마이룸·채팅방·친구 탭 공통 */
export default function ProfileSheet({ p, me, now, onClose, onChat, onKick, children, footer }: Props) {
  const [confirmKick, setConfirmKick] = useState(false)
  const [kickError, setKickError] = useState('')
  const self = p.id === me.id
  return (
    <Sheet onClose={onClose}>
      <div className="flex flex-col items-center gap-3 pb-4">
        <Avatar look={p.emoji} size={92} status={p.status} />
        <div className="text-center">
          <h2 className="font-cute text-2xl">
            {p.is_admin && <Icon name="crown" size={24} className="mr-1" />}
            {self ? `${p.nickname} (나)` : p.nickname}
          </h2>
          <p className="mt-1 text-ink-soft">
            <Icon name={statusOf(p.status).img} size={18} /> {statusOf(p.status).label}
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            {self || isOnline(p, now) ? '🟢 지금 접속 중' : p.last_seen ? `마지막 접속 ${timeAgo(p.last_seen, now)}` : '오프라인'}
          </p>
        </div>
        {children}
        {!self && onChat && (
          <button
            onClick={() => {
              onChat()
              onClose()
            }}
            className="squish mt-2 w-full rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)]"
          >
            <Icon name="chat" size={24} /> 1:1 채팅하기
          </button>
        )}
        {footer}
        {onKick && me.is_admin && !self && !p.is_admin && (
          <button
            onClick={async () => {
              if (!confirmKick) return setConfirmKick(true)
              const ok = await onKick(p)
              if (ok) onClose()
              else setKickError('내보내기에 실패했어요.')
            }}
            className={`squish w-full rounded-2xl py-3 font-cute text-base ${confirmKick ? 'bg-[#E25A6A] text-white' : 'bg-white text-[#E25A6A]'}`}
          >
            {confirmKick ? `정말 ${p.nickname} 님을 내보낼까요? 한 번 더 누르기` : '채팅방에서 내보내기'}
          </button>
        )}
        {kickError && <p className="text-sm text-accent-deep">{kickError}</p>}
      </div>
    </Sheet>
  )
}
