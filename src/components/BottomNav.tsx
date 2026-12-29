import type { Tab } from '../types'
import { iconSrc, type IconName } from './Icon'

const ITEMS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'plaza', label: '마이룸', icon: 'home' },
  { id: 'chat', label: '채팅', icon: 'chat' },
  { id: 'friends', label: '친구', icon: 'friends' },
  { id: 'me', label: '설정', icon: 'settings' },
]

export default function BottomNav({ tab, unread, onChange }: { tab: Tab; unread: number; onChange: (t: Tab) => void }) {
  return (
    <nav className="hide-on-kb pb-safe border-t border-white bg-white/85 px-3 pt-2 backdrop-blur">
      <div className="mx-auto flex max-w-md justify-between">
        {ITEMS.map((it) => {
          const active = it.id === tab
          return (
            <button
              key={it.id}
              onClick={() => onChange(it.id)}
              className={`squish relative flex w-[4.25rem] flex-col items-center rounded-2xl py-1.5 ${active ? 'bg-[var(--accent-soft)]' : ''}`}
            >
              <img src={iconSrc(it.icon)} alt="" draggable={false} className={`h-8 w-8 transition-transform ${active ? 'scale-110' : 'opacity-60 grayscale-[35%]'}`} />
              <span className={`font-cute text-xs ${active ? 'text-accent-deep' : 'text-ink-soft'}`}>{it.label}</span>
              {it.id === 'chat' && unread > 0 && (
                <span className="pop absolute right-3 top-0 min-w-5 rounded-full bg-accent-deep px-1.5 text-[11px] leading-5 text-white">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
