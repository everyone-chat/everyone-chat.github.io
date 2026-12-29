import { useState } from 'react'
import { fileSizeText, imageUrl, isAudioPath } from '../images'
import { canPreview } from './FileViewer'

const ICON: [RegExp, string][] = [
  [/\.(pdf)$/i, '📕'],
  [/\.(zip|rar|7z|tar|gz|alz|egg)$/i, '🗜️'],
  [/\.(xls|xlsx|csv|numbers)$/i, '📊'],
  [/\.(ppt|pptx|key)$/i, '📽️'],
  [/\.(doc|docx|hwp|hwpx|txt|rtf|pages|md)$/i, '📝'],
  [/\.(mp3|m4a|aac|wav|ogg|oga|opus|weba|flac|amr|3ga)$/i, '🎵'],
]
export const fileIcon = (name: string) => ICON.find(([re]) => re.test(name))?.[1] ?? '📄'

/** 채팅 속 파일: 음성은 그 자리에서 재생, PDF·텍스트는 앱 안에서 보기 (내려받기는 막음) */
export default function FileCard({ path, name, size, mine, onOpen, onSave }: { path: string; name: string; size?: number | null; mine: boolean; onOpen: () => void; onSave?: () => void }) {
  const [audio, setAudio] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const audioFile = isAudioPath(path)
  const label = name || '파일'

  async function play(e: React.MouseEvent) {
    e.stopPropagation()
    setBusy(true)
    const u = await imageUrl(path)
    setBusy(false)
    if (u) setAudio(u)
    else setErr('불러올 수 없어요')
  }
  function open(e: React.MouseEvent) {
    e.stopPropagation()
    onOpen()
  }

  return (
    <div className={`w-60 max-w-full rounded-2xl border-2 border-white px-3 py-2.5 shadow-sm ${mine ? 'bg-white/80' : 'bg-white'}`}>
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3EEFF] text-xl">{fileIcon(label)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm text-ink" title={label}>{label}</span>
          <span className="block text-[11px] text-ink-soft">{err || fileSizeText(size) || (audioFile ? '음성 파일' : '파일')}</span>
        </span>
      </div>
      {audio ? (
        <audio
          src={audio}
          controls
          autoPlay
          controlsList="nodownload noplaybackrate noremoteplayback"
          onContextMenu={(e) => e.preventDefault()}
          className="mt-2 h-9 w-full"
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <div className="mt-2 flex gap-1.5">
          {audioFile && (
            <button type="button" disabled={busy} onClick={play} className="squish flex-1 rounded-full bg-accent px-3 py-1.5 text-xs text-white disabled:opacity-60">
              ▶ 듣기
            </button>
          )}
          {onSave && (
            <button type="button" onClick={(e) => { e.stopPropagation(); onSave() }} className="squish flex-1 rounded-full bg-white px-3 py-1.5 text-xs text-ink shadow-sm">
              ⬇ 저장
            </button>
          )}
          {!audioFile && (
            <button type="button" onClick={open} className="squish flex-1 rounded-full bg-[#F3EEFF] px-3 py-1.5 text-xs text-ink">
              {canPreview(label) ? '👀 열어보기' : '👀 보기'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
