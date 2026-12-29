import Momo from '../momo/Momo'
import { parseMomo } from '../momo/look'

type Props = {
  look: string
  /** 예전 버전 호환용 (쓰지 않음) */
  color?: string
  size?: number
  status?: string
  sleeping?: boolean
  headOnly?: boolean
  /** 움직이는 대기 동작 */
  animate?: boolean
}

/** 프로필 캐릭터 (모모) */
export default function Avatar({ look, size = 72, headOnly, animate }: Props) {
  return <Momo look={parseMomo(look)} size={size} headOnly={headOnly} animate={animate} />
}
