/** 색을 밝게(+) / 어둡게(-) */
function tone(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`
}
import type { Kind } from './catalog'

// =========================================================
// 새 가구 그림. (0,0) = 바닥에 닿는 앞쪽 가운데, 위쪽(-y)으로 그림
// 위에서 살짝 내려다보는 각도: 윗면이 보이고 앞면이 조금 보임
// =========================================================

const WOOD = '#D9A877'
const sh = (c: string) => tone(c, -0.16)
const hi = (c: string) => tone(c, 0.4)

export default function Furn({ kind, color }: { kind: Kind; color: string }) {
  switch (kind) {
    case 'sofa':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="118" ry="14" fill="#3A2E3F" opacity=".12" />
          {/* 등받이 */}
          <rect x="-112" y="-128" width="224" height="70" rx="30" fill={sh(color)} />
          <rect x="-104" y="-122" width="98" height="56" rx="24" fill={color} />
          <rect x="6" y="-122" width="98" height="56" rx="24" fill={color} />
          {/* 앉는 곳 */}
          <rect x="-104" y="-74" width="208" height="56" rx="20" fill={hi(color)} />
          <rect x="-104" y="-40" width="208" height="34" rx="12" fill={sh(color)} />
          {/* 팔걸이 */}
          <rect x="-122" y="-96" width="38" height="92" rx="18" fill={color} />
          <rect x="84" y="-96" width="38" height="92" rx="18" fill={color} />
          <ellipse cx="-103" cy="-90" rx="14" ry="6" fill={hi(color)} opacity=".7" />
          <ellipse cx="103" cy="-90" rx="14" ry="6" fill={hi(color)} opacity=".7" />
        </g>
      )
    case 'bed':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="118" ry="14" fill="#3A2E3F" opacity=".12" />
          <rect x="-112" y="-200" width="224" height="70" rx="22" fill={WOOD} />
          <rect x="-104" y="-192" width="208" height="12" rx="6" fill={hi(WOOD)} opacity=".6" />
          <rect x="-108" y="-150" width="216" height="150" rx="18" fill={sh(WOOD)} />
          <rect x="-102" y="-152" width="204" height="132" rx="16" fill="#FFFFFF" />
          <rect x="-90" y="-146" width="80" height="34" rx="14" fill="#FFFFFF" stroke="#EDE6EE" strokeWidth="3" />
          <rect x="10" y="-146" width="80" height="34" rx="14" fill="#FFFFFF" stroke="#EDE6EE" strokeWidth="3" />
          {/* 이불 */}
          <path d="M-104 -104 Q0 -116 104 -104 L104 -22 Q0 -12 -104 -22 Z" fill={color} />
          <path d="M-104 -104 Q0 -116 104 -104 L104 -92 Q0 -104 -104 -92 Z" fill={hi(color)} />
          {[-60, -20, 20, 60].map((x) => (
            <line key={x} x1={x} y1="-96" x2={x} y2="-24" stroke={hi(color)} strokeWidth="5" opacity=".55" />
          ))}
        </g>
      )
    case 'chair':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="36" ry="8" fill="#3A2E3F" opacity=".12" />
          <rect x="-28" y="-30" width="6" height="30" rx="3" fill={sh(WOOD)} />
          <rect x="22" y="-30" width="6" height="30" rx="3" fill={sh(WOOD)} />
          <rect x="-32" y="-96" width="64" height="44" rx="14" fill={WOOD} />
          <rect x="-34" y="-48" width="68" height="22" rx="10" fill={color} />
          <rect x="-34" y="-50" width="68" height="10" rx="5" fill={hi(color)} />
        </g>
      )
    case 'table':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="62" ry="10" fill="#3A2E3F" opacity=".12" />
          <rect x="-6" y="-46" width="12" height="46" rx="5" fill={sh(color)} />
          <ellipse cx="0" cy="-2" rx="30" ry="6" fill={sh(color)} />
          <ellipse cx="0" cy="-48" rx="72" ry="26" fill={sh(color)} />
          <ellipse cx="0" cy="-54" rx="72" ry="26" fill={color} />
          <ellipse cx="-18" cy="-60" rx="30" ry="8" fill={hi(color)} opacity=".6" />
          {/* 찻잔 */}
          <ellipse cx="20" cy="-62" rx="12" ry="5" fill="#FFFFFF" />
          <rect x="8" y="-74" width="24" height="12" rx="5" fill="#FFFFFF" />
        </g>
      )
    case 'desk':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="84" ry="10" fill="#3A2E3F" opacity=".12" />
          <rect x="-78" y="-70" width="10" height="70" rx="4" fill={sh(color)} />
          <rect x="68" y="-70" width="10" height="70" rx="4" fill={sh(color)} />
          <rect x="-84" y="-96" width="168" height="34" rx="8" fill={color} />
          <rect x="-84" y="-74" width="168" height="12" rx="5" fill={sh(color)} />
          <rect x="-40" y="-150" width="80" height="52" rx="8" fill="#5E5A66" />
          <rect x="-34" y="-144" width="68" height="40" rx="5" fill="#BFE3F7" />
          <rect x="-8" y="-100" width="16" height="6" fill="#5E5A66" />
        </g>
      )
    case 'shelf':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="66" ry="9" fill="#3A2E3F" opacity=".12" />
          <rect x="-64" y="-200" width="128" height="200" rx="10" fill={color} />
          <rect x="-56" y="-192" width="112" height="184" rx="6" fill={sh(color)} />
          {[-140, -80].map((y) => (
            <rect key={y} x="-56" y={y} width="112" height="8" fill={color} />
          ))}
          {[
            [-50, -188, '#FF8FB1', 46], [-36, -184, '#7EC4F5', 42], [-22, -180, '#FFD36E', 38], [10, -186, '#8FD6A8', 44],
            [-50, -128, '#B79CF2', 46], [-36, -122, '#FFFFFF', 40], [20, -126, '#FF8FB1', 44], [34, -120, '#7EC4F5', 38],
            [-46, -66, '#FFD36E', 56],
          ].map(([x, y, c, h], i) => (
            <rect key={i} x={x as number} y={y as number} width="13" height={h as number} rx="3" fill={c as string} />
          ))}
          <circle cx="30" cy="-36" r="20" fill="#F3C9A0" />
          <circle cx="18" cy="-54" r="8" fill="#F3C9A0" />
          <circle cx="42" cy="-54" r="8" fill="#F3C9A0" />
          <circle cx="24" cy="-38" r="2.4" fill="#3B2F36" />
          <circle cx="36" cy="-38" r="2.4" fill="#3B2F36" />
        </g>
      )
    case 'cabinet':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="62" ry="9" fill="#3A2E3F" opacity=".12" />
          <rect x="-60" y="-104" width="120" height="100" rx="12" fill={color} />
          <rect x="-60" y="-108" width="120" height="16" rx="8" fill={hi(color)} />
          {[-80, -46].map((y) => (
            <g key={y}>
              <rect x="-50" y={y} width="100" height="28" rx="6" fill={sh(color)} opacity=".5" />
              <rect x="-10" y={y + 11} width="20" height="6" rx="3" fill="#FFFFFF" />
            </g>
          ))}
          <ellipse cx="-30" cy="-120" rx="14" ry="12" fill="#FFFFFF" />
          <rect x="-36" y="-132" width="12" height="8" rx="2" fill="#FF8FB1" />
        </g>
      )
    case 'tv':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="86" ry="10" fill="#3A2E3F" opacity=".12" />
          <rect x="-84" y="-52" width="168" height="50" rx="10" fill={color} />
          <rect x="-84" y="-56" width="168" height="12" rx="6" fill={hi(color)} />
          <rect x="-70" y="-150" width="140" height="88" rx="10" fill="#3F3B4A" />
          <rect x="-62" y="-142" width="124" height="72" rx="6" fill="#8FC9F0" />
          <path d="M-62 -90 Q-20 -112 20 -94 T62 -100 L62 -70 L-62 -70 Z" fill="#8FD6A8" />
          <rect x="-8" y="-62" width="16" height="8" fill="#3F3B4A" />
        </g>
      )
    case 'plant':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="34" ry="8" fill="#3A2E3F" opacity=".12" />
          {[[-30, -120, -30], [28, -126, 30], [-8, -150, -6], [14, -104, 50], [-22, -92, -60]].map(([x, y, r], i) => (
            <ellipse key={i} cx={x} cy={y} rx="16" ry="34" transform={`rotate(${r} ${x} ${y})`} fill={i % 2 ? '#7CC596' : '#5DAF7A'} />
          ))}
          <path d="M-30 -60 L30 -60 L22 0 L-22 0 Z" fill={color} />
          <rect x="-34" y="-66" width="68" height="14" rx="6" fill={hi(color)} />
        </g>
      )
    case 'lamp':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="26" ry="7" fill="#3A2E3F" opacity=".12" />
          <ellipse cx="0" cy="-4" rx="22" ry="7" fill={sh(color)} />
          <rect x="-3" y="-140" width="6" height="136" fill="#8E7F86" />
          <ellipse cx="0" cy="-150" rx="48" ry="40" fill="#FFF3C4" opacity=".35" />
          <path d="M-32 -136 L32 -136 L20 -180 L-20 -180 Z" fill={color} />
          <path d="M-32 -136 L32 -136 L30 -128 L-30 -128 Z" fill={sh(color)} />
        </g>
      )
    case 'rug':
      return (
        <g>
          <ellipse cx="0" cy="-70" rx="150" ry="80" fill={sh(color)} />
          <ellipse cx="0" cy="-74" rx="146" ry="76" fill={color} />
          <ellipse cx="0" cy="-74" rx="112" ry="56" fill="none" stroke={hi(color)} strokeWidth="8" />
          <ellipse cx="0" cy="-74" rx="70" ry="34" fill={hi(color)} opacity=".6" />
        </g>
      )
    case 'rugCheck':
      return (
        <g>
          <rect x="-150" y="-170" width="300" height="170" rx="18" fill={sh(color)} />
          <rect x="-146" y="-168" width="292" height="164" rx="16" fill={color} />
          <g opacity=".45">
            {Array.from({ length: 6 }, (_, r) =>
              Array.from({ length: 10 }, (_, c) =>
                (r + c) % 2 ? null : <rect key={`${r}-${c}`} x={-146 + c * 29.2} y={-168 + r * 27.3} width="29.2" height="27.3" fill={sh(color)} />,
              ),
            )}
          </g>
        </g>
      )
    case 'clock':
      return (
        <g>
          <circle cx="0" cy="-36" r="34" fill={color} />
          <circle cx="0" cy="-36" r="26" fill="#FFFFFF" />
          <line x1="0" y1="-36" x2="0" y2="-54" stroke="#3B2F36" strokeWidth="4" strokeLinecap="round" />
          <line x1="0" y1="-36" x2="13" y2="-30" stroke="#3B2F36" strokeWidth="4" strokeLinecap="round" />
          <circle cx="-22" cy="-66" r="10" fill={color} />
          <circle cx="22" cy="-66" r="10" fill={color} />
        </g>
      )
    case 'frame':
      return (
        <g>
          <rect x="-55" y="-90" width="110" height="86" rx="8" fill={color} />
          <rect x="-45" y="-80" width="90" height="66" rx="4" fill="#E9F4FB" />
          <circle cx="22" cy="-62" r="10" fill="#FFD36E" />
          <path d="M-45 -14 L-12 -52 L12 -30 L28 -44 L45 -20 L45 -14 Z" fill="#8FD6A8" />
        </g>
      )
    case 'wallShelf':
      return (
        <g>
          <rect x="-75" y="-14" width="150" height="14" rx="5" fill={color} />
          <rect x="-60" y="-2" width="8" height="14" fill={sh(color)} />
          <rect x="52" y="-2" width="8" height="14" fill={sh(color)} />
          <rect x="-60" y="-50" width="30" height="36" rx="8" fill="#FFFFFF" />
          <ellipse cx="-45" cy="-52" rx="16" ry="5" fill="#8FD6A8" />
          <circle cx="10" cy="-30" r="16" fill="#F7B9C8" />
          <circle cx="0" cy="-44" r="6" fill="#F7B9C8" />
          <circle cx="20" cy="-44" r="6" fill="#F7B9C8" />
          <rect x="40" y="-44" width="24" height="30" rx="3" fill="#7EC4F5" />
        </g>
      )
  }
}
