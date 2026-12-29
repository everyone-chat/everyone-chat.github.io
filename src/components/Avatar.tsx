import { AV, ASSET, parseChar } from '../iso/data'

type Props = {
  look: string
  /** 예전 버전 호환용 (쓰지 않음) */
  color?: string
  size?: number
  status?: string
  sleeping?: boolean
  headOnly?: boolean
  animate?: boolean
}

// 초상화 그림 300 x 380 (정면). 얼굴 부분 = 아래 영역
const HEAD = { x: 70, y: 20, w: 160, h: 160 }

/** 프로필 캐릭터 */
export default function Avatar({ look, size = 72, headOnly }: Props) {
  const id = parseChar(look)
  const src = `${ASSET}p_${id}.webp${AV}`
  if (headOnly)
    return (
      <svg width={size} height={size} viewBox={`${HEAD.x} ${HEAD.y} ${HEAD.w} ${HEAD.h}`} aria-hidden style={{ display: 'block' }}>
        <image href={src} width={300} height={380} />
      </svg>
    )
  return <img src={src} width={size} height={(size * 380) / 300} alt="" draggable={false} style={{ display: 'block' }} />
}
