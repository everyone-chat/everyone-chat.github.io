import { useCallback, useEffect, useState } from 'react'

// 이 기기(브라우저)에만 저장되는 화면 설정
export type ViewSize = 'mini' | 'small' | 'normal' | 'large'
export type Settings = {
  /** PC 화면에서 앱 크기 */
  size: ViewSize
  /** 일정 시간 아무 조작이 없으면 시크릿 모드로 */
  secretOn: boolean
  /** 시크릿 모드로 바뀌는 시간 (분) */
  secretMinutes: number
  /** 색 테마 */
  theme: ThemeId
  /** 채팅방 모양 */
  chatSkin: ChatSkin
  /** 시크릿 모드 때 보일 화면 */
  secretSkin: SecretSkin
}

export type SecretSkin = 'sheet' | 'news' | 'study' | 'recipe' | 'budget'
export const SECRET_SKINS: { id: SecretSkin; label: string }[] = [
  { id: 'sheet', label: '▦ 업무 표' },
  { id: 'news', label: '📰 뉴스' },
  { id: 'study', label: '✎ 공부 노트' },
  { id: 'recipe', label: '🍳 레시피' },
  { id: 'budget', label: '₩ 가계부' },
]

export type ChatSkin = 'bubble' | 'sheet' | 'mail'
export const CHAT_SKINS: { id: ChatSkin; label: string; desc: string }[] = [
  { id: 'bubble', label: '💬 말풍선', desc: '기본 채팅 모양' },
  { id: 'sheet', label: '▦ 표', desc: '엑셀 같은 업무 표처럼 보여요' },
  { id: 'mail', label: '✉ 메일', desc: '업무 메일 스레드처럼 보여요' },
]

export type ThemeId = 'pink' | 'lavender' | 'mint' | 'sky' | 'peach' | 'night'
export const THEMES: { id: ThemeId; label: string; colors: [string, string] }[] = [
  { id: 'pink', label: '핑크', colors: ['#FF8FB1', '#E6F3FF'] },
  { id: 'lavender', label: '라벤더', colors: ['#A98BF5', '#EEEAFF'] },
  { id: 'mint', label: '민트', colors: ['#4FC9A0', '#E2F7F0'] },
  { id: 'sky', label: '하늘', colors: ['#5AA8F2', '#DCEDFF'] },
  { id: 'peach', label: '피치', colors: ['#FF9A66', '#FFF0E4'] },
  { id: 'night', label: '밤', colors: ['#FF8FB1', '#2E2A3D'] },
]

/** 테마를 화면 전체에 적용 (html의 data-theme + 휴대폰 상단 바 색) */
export function applyTheme(theme: ThemeId) {
  const root = document.documentElement
  if (theme === 'pink') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
  const page = getComputedStyle(root).getPropertyValue('--page').trim()
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)
  }
  if (page) meta.setAttribute('content', page)
}

export const SIZE_OPTIONS: { id: ViewSize; label: string; desc: string }[] = [
  { id: 'mini', label: '미니', desc: '오른쪽 아래 작은 창' },
  { id: 'small', label: '작게', desc: '좁은 화면' },
  { id: 'normal', label: '보통', desc: '기본' },
  { id: 'large', label: '크게', desc: '넓은 화면' },
]
export const SECRET_MINUTES = [1, 3, 5, 10, 30]

const KEY = 'bondee-settings'
const DEFAULT: Settings = { size: 'normal', secretOn: false, secretMinutes: 5, theme: 'pink', chatSkin: 'bubble', secretSkin: 'sheet' }

export function read(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}')
    return {
      size: SIZE_OPTIONS.some((o) => o.id === raw.size) ? raw.size : DEFAULT.size,
      secretOn: typeof raw.secretOn === 'boolean' ? raw.secretOn : DEFAULT.secretOn,
      secretMinutes: SECRET_MINUTES.includes(raw.secretMinutes) ? raw.secretMinutes : DEFAULT.secretMinutes,
      theme: THEMES.some((t) => t.id === raw.theme) ? raw.theme : DEFAULT.theme,
      chatSkin: CHAT_SKINS.some((t) => t.id === raw.chatSkin) ? raw.chatSkin : DEFAULT.chatSkin,
      secretSkin: SECRET_SKINS.some((t) => t.id === raw.secretSkin) ? raw.secretSkin : DEFAULT.secretSkin,
    }
  } catch {
    return DEFAULT
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(read)
  useEffect(() => applyTheme(settings.theme), [settings.theme])
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* 저장 못 해도 이번 접속 동안은 적용 */
      }
      return next
    })
  }, [])
  return [settings, update] as const
}

/** 마지막 조작 후 minutes분이 지나면 onIdle */
export function useIdle(enabled: boolean, minutes: number, onIdle: () => void) {
  useEffect(() => {
    if (!enabled) return
    let timer = setTimeout(onIdle, minutes * 60_000)
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(onIdle, minutes * 60_000)
    }
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [enabled, minutes, onIdle])
}

/** PC(넓은 화면)에서의 앱 틀 크기 */
export const FRAME_CLASS: Record<ViewSize, string> = {
  mini: 'md:transform-gpu md:fixed md:bottom-4 md:right-4 md:left-auto md:top-auto md:mx-0 md:h-[min(620px,92dvh)] md:w-[340px] md:max-w-none md:overflow-hidden md:rounded-3xl md:text-[14px]',
  small: 'md:max-w-[380px]',
  normal: 'md:max-w-md',
  large: 'md:max-w-[600px]',
}
