import FriendsPanel from '../components/FriendsPanel'
import type { Profile } from '../types'

type Props = React.ComponentProps<typeof FriendsPanel> & { me: Profile }

/** 친구 탭: 내 친구 코드, 친구 추가, 친구 목록 (마스터는 멤버 관리까지) */
export default function Friends(props: Props) {
  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-gradient-to-b from-[var(--bg-warm)] to-[var(--bg-cool)]">
      <div className="mx-auto max-w-md px-5 pb-12 pt-7">
        <h1 className="-mb-3 font-cute text-2xl">친구</h1>
        <FriendsPanel {...props} />
      </div>
    </div>
  )
}
