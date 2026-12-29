import Icon, { type IconName } from '../components/Icon'
/** 사용 가이드북: 처음 입장할 때, [설정] 탭, 그리고 everyone-chat.github.io/#guide 로 누구나 볼 수 있음 */
const SECTIONS: { icon: IconName; title: string; items: string[] }[] = [
  {
    icon: 'door',
    title: '처음 들어오기',
    items: [
      '초대받은 입장 코드를 넣어요.',
      '아이디·비밀번호를 만들어요. 다른 폰·PC에서도 이 아이디로 로그인하면 내 캐릭터·친구·대화가 그대로 있어요.',
      '닉네임과 캐릭터를 꾸며요. (나중에 [설정] → 🧸 프로필에서 언제든 바꿀 수 있어요)',
      '휴대폰 알림을 받을지 정하면 끝!',
    ],
  },
  {
    icon: 'phoneplus',
    title: '앱처럼 쓰기 (홈 화면에 추가)',
    items: [
      '아이폰: Safari로 열기 → 아래 공유 버튼(□↑) → "홈 화면에 추가". 아이폰은 이렇게 해야 알림이 와요.',
      '갤럭시: 크롬 또는 삼성 인터넷 → 메뉴(⋮ 또는 ≡) → "홈 화면에 추가".',
      '홈 화면 아이콘으로 열면 주소창 없이 앱처럼 열려요.',
    ],
  },
  {
    icon: 'friends',
    title: '친구 추가하기',
    items: [
      '[친구] 탭 → "내 친구 코드"를 복사해서 친구에게 알려줘요.',
      '친구 코드를 받았으면 [친구] 탭 → "친구 추가"에 넣고 추가를 눌러요.',
      '친구가 되면 [채팅] 탭에 대화방이 생겨요.',
    ],
  },
  {
    icon: 'chat',
    title: '채팅하기',
    items: [
      '＋ 버튼: 📷 사진·동영상, 📎 파일(음성·PDF 등)을 보낼 수 있어요. PC는 끌어다 놓거나 Ctrl+V로 붙여넣어도 돼요.',
      '사진은 흐리게 가려져 있어요. 눌러야 보이고, 두 손가락으로 벌려 확대해요.',
      '사진을 꾹 눌렀다 떼면 복사돼요. 주고받은 사진·파일은 내려받을 수 없어요.',
      '내 메시지를 꾹 누르면(PC는 오른쪽 클릭) 지울 수 있어요.',
      '상대가 읽으면 "읽음"으로 바뀌어요.',
    ],
  },
  {
    icon: 'phone',
    title: '음성 통화',
    items: [
      '대화방 위 📞 버튼으로 걸어요. 마스터가 통화를 켜 준 사람끼리만 돼요.',
      '받는 사람이 앱을 열어 두고 있어야 벨이 울려요.',
      '갤럭시는 스피커로 소리가 나요. 이어폰을 끼면 일반 전화처럼 들려요.',
    ],
  },
  {
    icon: 'bell',
    title: '휴대폰 알림',
    items: [
      '[설정] → 🔔 알림에서 켜고 끌 수 있어요.',
      '알림에는 보낸 사람이나 내용이 안 나오고, 내가 정한 문구만 떠요.',
      '기기마다 따로 켜야 해요. "🔔 알림 받는 중"이 보이면 성공이에요.',
      '안 오면: 휴대폰 설정 → 앱(크롬/삼성 인터넷) → 알림 허용, 그리고 사이트 알림 허용을 확인해요.',
    ],
  },
  {
    icon: 'home',
    title: '마이룸 · 꾸미기',
    items: [
      '[마이룸] 탭에서 내 방과 캐릭터를 볼 수 있어요. "🛋️ 방 꾸미기"로 가구를 바꿔요.',
      '"지금 나는…"에 기분·상태를 적으면 친구들에게 보여요.',
      '[설정] → 🎨 화면: 테마 색, 채팅방 모양(말풍선·표·메일)을 바꿀 수 있어요.',
    ],
  },
  {
    icon: 'monkey',
    title: '시크릿 모드',
    items: [
      '[설정] → 🎨 화면 → 시크릿 모드를 켜면, 잠시 손을 안 대면 다른 화면(업무 표·뉴스·공부 노트·레시피·가계부 중 고른 것)으로 바뀌어요.',
      '돌아올 때는 화면을 두 번 톡톡 누르거나(PC는 더블클릭) Esc 키를 눌러요.',
      '시크릿 모드 중에는 통화 벨이 울리지 않아요.',
    ],
  },
  {
    icon: 'question',
    title: '자주 묻는 것',
    items: [
      '로그아웃됐어요 → 처음 화면에서 "이미 계정이 있어요"를 눌러 아이디로 로그인해요.',
      '비밀번호를 잊었어요 → 마스터에게 말해 주세요.',
      '화면이 이상해요 → 앱을 완전히 닫았다가 다시 열어요. 새 버전은 자동으로 적용돼요.',
    ],
  },
]

export default function Guide({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {!compact && (
        <div className="mb-1 text-center">
          <Icon name="book" size={56} />
          <h1 className="mt-1 font-cute text-2xl text-ink">모두의 채팅 가이드북</h1>
          <p className="mt-1 text-xs text-ink-soft">처음이라도 이것만 보면 다 쓸 수 있어요</p>
        </div>
      )}
      {SECTIONS.map((s) => (
        <details key={s.title} className="group rounded-3xl border-2 border-white bg-white/80 px-4 py-3 open:pb-4" open={!compact && s.icon === 'door'}>
          <summary className="flex cursor-pointer list-none items-center gap-2 font-cute text-base text-ink">
            <Icon name={s.icon} size={28} />
            <span className="flex-1">{s.title}</span>
            <span className="text-xs text-ink-soft transition group-open:rotate-180">⌄</span>
          </summary>
          <ol className="mt-2.5 flex flex-col gap-1.5 pl-1">
            {s.items.map((t, i) => (
              <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-ink">
                <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[10px] text-accent-deep">{i + 1}</span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </div>
  )
}
