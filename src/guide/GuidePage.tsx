import Sky from '../components/Sky'
import Guide from './Guide'

/** 로그인 없이 보는 가이드북 페이지 (everyone-chat.github.io/#guide) */
export default function GuidePage({ onClose }: { onClose: () => void }) {
  return (
    <div className="relative h-dvh overflow-y-auto">
      <Sky />
      <div className="relative mx-auto max-w-md px-4 pb-10 pt-8">
        <Guide />
        <button onClick={onClose} className="squish mt-5 w-full rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)]">
          모두의 채팅으로 가기
        </button>
      </div>
    </div>
  )
}
