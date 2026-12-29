// 그림 아이콘 (public/icons/*.webp)
export type IconName =
  | 'coffee' | 'laptop' | 'moon' | 'game' | 'happy' | 'fire' | 'rice' | 'bath'
  | 'mail' | 'news' | 'egg' | 'monkey' | 'phoneplus' | 'question' | 'addfriend' | 'send'
  | 'home' | 'chat' | 'friends' | 'settings' | 'sofa' | 'wave' | 'crown' | 'memo'
  | 'bear' | 'key' | 'bell' | 'palette' | 'book' | 'phone' | 'link' | 'door'

export const iconSrc = (n: IconName) => `${import.meta.env.BASE_URL}icons/${n}.webp`

export default function Icon({ name, size = 22, className = '' }: { name: IconName; size?: number; className?: string }) {
  return <img src={iconSrc(name)} width={size} height={size} alt="" draggable={false} className={`inline-block shrink-0 select-none align-[-0.2em] ${className}`} />
}
