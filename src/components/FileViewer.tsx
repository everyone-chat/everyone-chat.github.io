import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { fetchFileBytes } from '../images'

const TEXT_RE = /\.(txt|md|csv|json|log|tsv|xml|yml|yaml|ini|srt|smi|vtt)$/i
export const canPreview = (name: string) => /\.pdf$/i.test(name) || TEXT_RE.test(name)
const block = (e: React.SyntheticEvent) => e.preventDefault()

/** 파일 보기 (내려받기 없이 이 화면 안에서만): PDF는 페이지 그림으로, 텍스트는 글자로 */
export default function FileViewer({ path, name, onClose }: { path: string; name: string; onClose: () => void }) {
  const [state, setState] = useState<'loading' | 'ok' | 'fail' | 'unsupported'>(canPreview(name) ? 'loading' : 'unsupported')
  const [text, setText] = useState<string | null>(null)
  const [pages, setPages] = useState(0)
  const pdfBox = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!canPreview(name)) return
    let alive = true
    ;(async () => {
      const buf = await fetchFileBytes(path)
      if (!alive) return
      if (!buf) return setState('fail')
      if (TEXT_RE.test(name)) {
        let t = new TextDecoder('utf-8').decode(buf.slice(0, 2_000_000))
        // 깨진 글자가 많으면 한국어 옛 인코딩(EUC-KR)으로 다시
        if ((t.match(/\uFFFD/g)?.length ?? 0) > 5) {
          try {
            t = new TextDecoder('euc-kr').decode(buf.slice(0, 2_000_000))
          } catch {
            /* 그대로 */
          }
        }
        setText(t)
        return setState('ok')
      }
      try {
        const pdfjs = await import('pdfjs-dist')
        const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
        pdfjs.GlobalWorkerOptions.workerSrc = worker
        const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise
        if (!alive) return
        const n = Math.min(doc.numPages, 100)
        setPages(doc.numPages)
        setState('ok')
        const box = pdfBox.current
        if (!box) return
        const width = Math.min(box.clientWidth - 16, 900)
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        for (let i = 1; i <= n && alive; i++) {
          const page = await doc.getPage(i)
          const vp0 = page.getViewport({ scale: 1 })
          const vp = page.getViewport({ scale: (width / vp0.width) * ratio })
          const c = document.createElement('canvas')
          c.width = vp.width
          c.height = vp.height
          c.style.width = `${width}px`
          c.className = 'mx-auto mb-3 block rounded bg-white shadow'
          c.oncontextmenu = (e) => e.preventDefault()
          box.appendChild(c)
          await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: vp }).promise
        }
      } catch (e) {
        console.error(e)
        if (alive) setState('fail')
      }
    })()
    return () => {
      alive = false
    }
  }, [path, name])

  return createPortal(
    <div
      className="no-callout fixed inset-0 z-[55] flex flex-col bg-[#2B2740]/95 text-[#ffffff]"
      onClick={(e) => e.stopPropagation()}
      onContextMenu={block}
      onCopy={block}
      onDragStart={block}
    >
      <div className="flex items-center gap-2 px-3 pb-2 pt-4">
        <p className="min-w-0 flex-1 truncate text-sm">{name}</p>
        {pages > 100 && <span className="text-[11px] text-[#ffffff]/60">앞 100쪽만</span>}
        <button onClick={onClose} className="squish rounded-full bg-white px-4 py-2 text-sm text-ink" aria-label="파일 닫기">
          ✕ 닫기
        </button>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 overflow-auto px-2 pb-6">
        {state === 'loading' && <p className="py-20 text-center text-sm text-[#ffffff]/70">여는 중…</p>}
        {state === 'fail' && <p className="py-20 text-center text-sm text-[#ffffff]/70">파일을 열 수 없어요.</p>}
        {state === 'unsupported' && (
          <p className="py-20 text-center text-sm leading-relaxed text-[#ffffff]/80">
            이 형식은 여기서 열어볼 수 없어요.
            <br />
            (주고받은 파일은 내려받을 수 없게 막혀 있어요)
            <br />
            <span className="text-[12px] text-[#ffffff]/60">PDF·텍스트(txt 등) 파일은 열어볼 수 있어요.</span>
          </p>
        )}
        {text != null && <pre className="mx-auto max-w-3xl whitespace-pre-wrap break-words rounded-xl bg-white p-4 text-[13px] leading-relaxed text-ink">{text}</pre>}
        <div ref={pdfBox} />
      </div>
    </div>,
    document.body,
  )
}
