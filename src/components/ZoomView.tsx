import { useEffect, useRef, useState } from 'react'

/**
 * 사진 크게 보기 + 확대
 * - 휴대폰: 두 손가락으로 벌리기/오므리기, 두 번 탭하면 2.5배 ↔ 원래대로, 확대 중엔 한 손가락으로 이동
 * - PC: 마우스 휠로 확대/축소, 더블클릭, 확대 중엔 끌어서 이동
 * - 긴 사진도 잘리지 않게 화면 안에 전체가 들어오도록 맞춤
 */
export default function ZoomView({ src, onBackgroundTap, onLongPress }: { src: string; onBackgroundTap: () => void; onLongPress?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  // 꾹 누르기(0.5초) 후 손을 떼는 순간 onLongPress (복사는 손 뗄 때 해야 브라우저가 허락함)
  const hold = useRef<{ timer: number | null; fired: boolean }>({ timer: null, fired: false })
  const stopHold = () => {
    if (hold.current.timer) clearTimeout(hold.current.timer)
    hold.current.timer = null
  }
  const [t, setT] = useState({ s: 1, x: 0, y: 0 })
  const tr = useRef(t)
  tr.current = t
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ d: number; s: number; cx: number; cy: number; x: number; y: number } | null>(null)
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null)
  const lastTap = useRef(0)

  useEffect(() => setT({ s: 1, x: 0, y: 0 }), [src])

  const clamp = (s: number) => Math.min(6, Math.max(1, s))
  // (px,py) 화면 점을 기준으로 배율을 바꿈
  function zoomAt(ns: number, px: number, py: number) {
    const r = box.current!.getBoundingClientRect()
    const cx = px - r.left - r.width / 2
    const cy = py - r.top - r.height / 2
    setT((p) => {
      const s = clamp(ns)
      if (s === 1) return { s: 1, x: 0, y: 0 }
      const k = s / p.s
      return { s, x: cx - (cx - p.x) * k, y: cy - (cy - p.y) * k }
    })
  }

  useEffect(() => {
    const el = box.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomAt(tr.current.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  function down(e: React.PointerEvent) {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: tr.current.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, x: tr.current.x, y: tr.current.y }
      drag.current = null
      stopHold()
      hold.current.fired = false
    } else {
      drag.current = { x: e.clientX, y: e.clientY, ox: tr.current.x, oy: tr.current.y, moved: false }
      hold.current.fired = false
      stopHold()
      if (onLongPress && e.pointerType !== 'mouse') {
        hold.current.timer = window.setTimeout(() => {
          hold.current.timer = null
          hold.current.fired = true
          navigator.vibrate?.(15)
        }, 500)
      }
    }
  }
  function move(e: React.PointerEvent) {
    if (!pts.current.has(e.pointerId)) return
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && pts.current.size >= 2) {
      const [a, b] = [...pts.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const p = pinch.current
      const s = clamp((p.s * d) / p.d)
      const r = box.current!.getBoundingClientRect()
      const cx = p.cx - r.left - r.width / 2
      const cy = p.cy - r.top - r.height / 2
      const k = s / p.s
      setT(s === 1 ? { s: 1, x: 0, y: 0 } : { s, x: cx - (cx - p.x) * k, y: cy - (cy - p.y) * k })
      return
    }
    const g = drag.current
    if (!g) return
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) {
      g.moved = true
      stopHold()
    }
    if (tr.current.s > 1) setT((p) => ({ ...p, x: g.ox + e.clientX - g.x, y: g.oy + e.clientY - g.y }))
  }
  function up(e: React.PointerEvent) {
    stopHold()
    if (hold.current.fired && e.type === 'pointerup' && pts.current.size <= 1) {
      hold.current.fired = false
      pts.current.delete(e.pointerId)
      drag.current = null
      onLongPress?.()
      return
    }
    hold.current.fired = false
    pts.current.delete(e.pointerId)
    if (pts.current.size < 2) pinch.current = null
    const g = drag.current
    drag.current = null
    if (!g || g.moved || pts.current.size > 0) return
    // 탭: 두 번 연속이면 확대/원래대로, 한 번이고 확대 안 된 상태에서 사진 바깥이면 닫기
    const now = Date.now()
    if (now - lastTap.current < 300) {
      lastTap.current = 0
      if (tr.current.s > 1) setT({ s: 1, x: 0, y: 0 })
      else zoomAt(2.5, e.clientX, e.clientY)
      return
    }
    lastTap.current = now
    const r = imgRef.current?.getBoundingClientRect()
    const onImg = !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    if (!onImg && tr.current.s === 1) setTimeout(() => lastTap.current && onBackgroundTap(), 300)
  }

  return (
    <div
      ref={box}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      className="no-callout absolute inset-0 flex touch-none select-none items-center justify-center overflow-hidden"
      style={{ cursor: t.s > 1 ? 'grab' : 'zoom-in' }}
    >
      <img
        ref={imgRef}
        src={src}
        alt="사진 크게 보기"
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        className="no-callout pointer-events-none block rounded-xl object-contain"
        style={{
          maxWidth: 'calc(100% - 24px)',
          maxHeight: 'calc(100% - 24px)',
          transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})`,
          transition: pinch.current || drag.current ? 'none' : 'transform 0.15s ease-out',
        }}
      />
      {t.s > 1 && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setT({ s: 1, x: 0, y: 0 })}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-4 py-2 text-xs text-[#ffffff]"
        >
          {Math.round(t.s * 10) / 10}배 · 원래 크기로
        </button>
      )}
    </div>
  )
}
