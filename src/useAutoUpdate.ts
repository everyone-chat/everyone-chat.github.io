import { useEffect, useRef } from 'react'

/** 새 버전이 올라가면 자동으로 새로고침 (앱을 켜 둔 채 오래 쓰는 휴대폰에서 옛 버전이 남지 않게) */
export function useAutoUpdate(busy: boolean) {
  const busyRef = useRef(busy)
  busyRef.current = busy
  useEffect(() => {
    if (import.meta.env.DEV) return
    const mine = Array.from(document.scripts).find((s) => /\/assets\/index-.*\.js/.test(s.src))?.src.split('/assets/')[1]
    if (!mine) return
    let pending = false
    const check = async () => {
      try {
        const html = await fetch(`${import.meta.env.BASE_URL}?v=${Date.now()}`, { cache: 'no-store' }).then((r) => r.text())
        const latest = html.match(/\/assets\/(index-[^"']+\.js)/)?.[1]
        if (latest && latest !== mine) pending = true
      } catch {
        /* 오프라인 등은 무시 */
      }
      // 통화 중이거나 글 쓰는 중이면 미뤘다가 다음에
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
      if (pending && !busyRef.current && !typing) location.reload()
    }
    const onVis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVis)
    const t = window.setInterval(check, 5 * 60_000)
    check()
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      clearInterval(t)
    }
  }, [])
}
