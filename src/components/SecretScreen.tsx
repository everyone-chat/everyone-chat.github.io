import { useEffect, useRef } from 'react'
import type { SecretSkin } from '../settings'

// 시크릿 모드: 평범한 다른 화면처럼 보이게. 사람마다 고를 수 있음. 더블클릭(더블탭)이나 Esc로 돌아옴
const ICON = (color: string, glyph: string) =>
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='${encodeURIComponent(color)}'/><text x='8' y='12' font-size='10' text-anchor='middle' fill='white' font-family='Arial'>${glyph}</text></svg>`

const META: Record<SecretSkin, { title: string; icon: string }> = {
  sheet: { title: '업무 진행 현황 - 스프레드시트', icon: ICON('#1e8e3e', '▦') },
  news: { title: '생활 · 오늘의 뉴스', icon: ICON('#2f6fde', 'N') },
  study: { title: '공부 노트 - 메모', icon: ICON('#f2a900', '✎') },
  recipe: { title: '오늘 저녁 뭐 먹지 - 레시피', icon: ICON('#e8613c', '♨') },
  budget: { title: '12월 가계부', icon: ICON('#7b61ff', '₩') },
}

export default function SecretScreen({ onExit, skin = 'sheet' }: { onExit: () => void; skin?: SecretSkin }) {
  useEffect(() => {
    const prev = document.title
    document.title = META[skin].title
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    const prevIcon = icon?.href
    if (icon) icon.href = META[skin].icon
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    window.addEventListener('keydown', onKey)
    return () => {
      document.title = prev
      if (icon && prevIcon) icon.href = prevIcon
      window.removeEventListener('keydown', onKey)
    }
  }, [onExit, skin])

  // 휴대폰: 두 번 톡톡 누르면 돌아오기 (브라우저마다 더블클릭이 안 올 수 있어서 직접 셈)
  const lastTap = useRef(0)
  const onTouchEnd = () => {
    const now = Date.now()
    if (now - lastTap.current < 350) onExit()
    lastTap.current = now
  }

  return (
    <div
      className="fixed inset-0 z-[100] overflow-auto bg-white text-[13px] text-[#202124]"
      onDoubleClick={onExit}
      onTouchEnd={onTouchEnd}
      style={{ fontFamily: 'Arial, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif' }}
    >
      {skin === 'sheet' && <Sheet />}
      {skin === 'news' && <News />}
      {skin === 'study' && <Study />}
      {skin === 'recipe' && <Recipe />}
      {skin === 'budget' && <Budget />}
    </div>
  )
}

// ---------- 업무 표 ----------
const ROWS = [
  ['1', '주간 업무 보고 정리', '진행 중', '11/14', '70%'],
  ['2', '거래처 자료 취합', '완료', '11/12', '100%'],
  ['3', '월간 지표 업데이트', '대기', '11/18', '0%'],
  ['4', '회의록 공유', '완료', '11/11', '100%'],
  ['5', '견적서 검토', '진행 중', '11/15', '40%'],
  ['6', '분기 계획 초안', '대기', '11/21', '10%'],
  ['7', '프로젝트 일정 점검', '진행 중', '11/13', '55%'],
  ['8', '자료실 정리', '대기', '11/22', '0%'],
]
function Sheet() {
  return (
    <>
      <div className="flex items-center gap-3 border-b border-[#dadce0] px-4 py-2">
        <div className="grid h-7 w-7 place-items-center rounded bg-[#1e8e3e] text-xs font-bold text-white">▦</div>
        <div>
          <div className="text-[15px]">업무 진행 현황</div>
          <div className="text-[11px] text-[#5f6368]">파일 &nbsp; 수정 &nbsp; 보기 &nbsp; 삽입 &nbsp; 서식 &nbsp; 데이터</div>
        </div>
      </div>
      <div className="flex items-center gap-2 border-b border-[#dadce0] bg-[#f8f9fa] px-4 py-1 text-[#5f6368]">
        <span className="rounded bg-white px-2 py-0.5 shadow-sm">fx</span>
        <span>=AVERAGE(E2:E9)</span>
      </div>
      <table className="border-collapse">
        <thead>
          <tr>
            <th className="w-10 border border-[#e0e0e0] bg-[#f8f9fa]" />
            {['A', 'B', 'C', 'D', 'E', 'F'].map((c) => (
              <th key={c} className="w-28 border border-[#e0e0e0] bg-[#f8f9fa] py-0.5 font-normal text-[#5f6368]">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[['No.', '업무', '상태', '마감', '진행률'], ...ROWS, ...Array.from({ length: 22 }, () => [])].map((r, i) => (
            <tr key={i}>
              <td className="border border-[#e0e0e0] bg-[#f8f9fa] text-center text-[#5f6368]">{i + 1}</td>
              {Array.from({ length: 6 }, (_, j) => (
                <td key={j} className={`h-6 border border-[#e0e0e0] px-1.5 ${i === 0 ? 'bg-[#e8f0fe] font-bold' : ''} ${j === 1 ? 'min-w-48' : ''}`}>
                  {r[j] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

// ---------- 뉴스 ----------
const today = () => {
  const d = new Date()
  return `${d.getMonth() + 1}.${d.getDate()} (${'일월화수목금토'[d.getDay()]})`
}
const NEWS = [
  ['생활', '겨울철 난방비 줄이는 생활 습관 7가지', '실내 온도를 1도만 낮춰도 난방비를 약 7% 아낄 수 있다는 분석이 나왔다. 문풍지와 커튼을 활용하면…'],
  ['건강', '하루 30분 걷기, 꾸준히 하면 달라지는 것들', '전문가들은 무리한 운동보다 매일 가볍게 걷는 습관이 더 오래 간다고 조언한다. 특히 점심 식사 뒤…'],
  ['날씨', '이번 주 전국 대체로 맑음…아침 기온 영하권', '기상청은 이번 주 내내 대륙 고기압의 영향으로 맑은 날씨가 이어지겠다고 밝혔다. 다만 아침에는…'],
  ['경제', '연말정산 미리보기, 놓치기 쉬운 공제 항목은', '올해부터 바뀐 공제 기준을 미리 확인해 두면 환급액을 늘릴 수 있다. 의료비와 교육비 영수증은…'],
  ['문화', '주말에 가볼 만한 실내 전시 모음', '추운 날씨에도 편하게 즐길 수 있는 전시가 곳곳에서 열린다. 가족 단위 관람객을 위한 체험 프로그램도…'],
  ['IT', '스마트폰 배터리 오래 쓰는 설정 정리', '화면 밝기 자동 조절과 백그라운드 앱 새로고침만 꺼도 사용 시간이 눈에 띄게 늘어난다. 위치 서비스는…'],
]
function News() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="sticky top-0 flex items-center gap-2 border-b border-[#e5e5e5] bg-white px-4 py-3">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-[#2f6fde] text-sm font-bold text-white">N</span>
        <span className="text-[16px] font-bold">오늘의 뉴스</span>
        <span className="ml-auto text-[12px] text-[#888]">{today()}</span>
      </div>
      <div className="flex gap-4 overflow-x-auto border-b border-[#eee] px-4 py-2 text-[13px] text-[#555]">
        {['전체', '생활', '건강', '경제', '날씨', '문화', 'IT'].map((t, i) => (
          <span key={t} className={i === 0 ? 'font-bold text-[#2f6fde]' : ''}>
            {t}
          </span>
        ))}
      </div>
      {NEWS.map(([cat, title, body]) => (
        <div key={title} className="flex gap-3 border-b border-[#f0f0f0] px-4 py-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1 text-[11px] text-[#2f6fde]">{cat}</div>
            <div className="mb-1 text-[15px] font-bold leading-snug">{title}</div>
            <div className="line-clamp-2 text-[13px] leading-relaxed text-[#666]">{body}</div>
          </div>
          <div className="h-16 w-20 shrink-0 rounded-lg bg-gradient-to-br from-[#dfe8f5] to-[#c9d8ee]" />
        </div>
      ))}
    </div>
  )
}

// ---------- 공부 노트 ----------
function Study() {
  const words = [
    ['assume', '추정하다, (책임을) 맡다'],
    ['consistent', '일관된, 한결같은'],
    ['enhance', '높이다, 향상시키다'],
    ['obtain', '얻다, 획득하다'],
    ['priority', '우선 사항'],
    ['reluctant', '꺼리는, 마지못한'],
    ['sufficient', '충분한'],
    ['vary', '다르다, 달라지다'],
  ]
  return (
    <div className="min-h-full bg-[#fffbea]">
      <div className="sticky top-0 flex items-center gap-2 border-b border-[#eadfa8] bg-[#fff6cc] px-4 py-3">
        <span className="text-lg">✎</span>
        <span className="text-[15px] font-bold">공부 노트</span>
        <span className="ml-auto text-[12px] text-[#8a7a3a]">마지막 수정 오후 2:14</span>
      </div>
      <div className="mx-auto max-w-2xl px-5 py-5 leading-[2.1]" style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 27px, #efe3a8 27px 28px)' }}>
        <div className="text-[17px] font-bold">Day 14 · 영단어 + 오늘 할 일</div>
        <div className="mt-2 text-[#555]">□ 단어 30개 외우기 &nbsp; ☑ 어제 틀린 문제 복습 &nbsp; □ 듣기 2세트</div>
        <div className="mt-3 font-bold">외울 단어</div>
        {words.map(([w, m]) => (
          <div key={w} className="flex gap-3">
            <span className="w-28 shrink-0 font-bold text-[#2a5db0]">{w}</span>
            <span className="text-[#444]">{m}</span>
          </div>
        ))}
        <div className="mt-3 font-bold">메모</div>
        <div className="text-[#555]">- 비슷한 뜻: enhance ≒ improve, obtain ≒ get</div>
        <div className="text-[#555]">- 주말에 1~14일차 전체 다시 보기</div>
      </div>
    </div>
  )
}

// ---------- 레시피 ----------
function Recipe() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="h-40 bg-gradient-to-br from-[#f6c79a] via-[#f2a873] to-[#e8784c]" />
      <div className="px-5 py-5">
        <div className="text-[12px] text-[#e8613c]">한그릇 요리 · 20분 · 2인분</div>
        <div className="mt-1 text-[20px] font-bold">냉장고 털이 김치볶음밥</div>
        <div className="mt-1 text-[13px] text-[#777]">남은 김치와 밥만 있으면 금방 만드는 저녁 메뉴</div>
        <div className="mt-5 text-[15px] font-bold">재료</div>
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[14px] text-[#444]">
          {['밥 2공기', '잘 익은 김치 1컵', '대파 1/2대', '스팸 또는 햄 100g', '계란 2개', '고춧가루 1큰술', '간장 1큰술', '참기름 약간'].map((t) => (
            <li key={t}>• {t}</li>
          ))}
        </ul>
        <div className="mt-5 text-[15px] font-bold">만드는 법</div>
        <ol className="mt-2 flex flex-col gap-3 text-[14px] leading-relaxed text-[#444]">
          {[
            '대파를 송송 썰어 기름에 볶아 파기름을 내요.',
            '햄과 김치를 넣고 김치가 투명해질 때까지 볶아요.',
            '고춧가루와 간장을 넣고 살짝 눌려 가며 볶아요.',
            '밥을 넣고 고루 섞은 뒤 참기름을 둘러요.',
            '계란 프라이를 올려서 완성!',
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e8613c] text-[12px] text-white">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

// ---------- 가계부 ----------
function Budget() {
  const rows = [
    ['12.28', '마트 장보기', '식비', '-48,200'],
    ['12.27', '교통카드 충전', '교통', '-30,000'],
    ['12.26', '점심', '식비', '-9,500'],
    ['12.25', '용돈', '수입', '+100,000'],
    ['12.24', '통신비', '고정비', '-55,000'],
    ['12.23', '카페', '간식', '-5,800'],
    ['12.22', '생활용품', '생활', '-17,300'],
    ['12.21', '관리비', '고정비', '-128,000'],
  ]
  return (
    <div className="mx-auto max-w-2xl">
      <div className="bg-[#7b61ff] px-5 pb-5 pt-4 text-white">
        <div className="text-[13px] opacity-80">12월 가계부</div>
        <div className="mt-1 text-[24px] font-bold">이번 달 지출 1,284,600원</div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/30">
          <div className="h-full w-[68%] rounded-full bg-white" />
        </div>
        <div className="mt-1.5 text-[12px] opacity-80">예산 1,900,000원 중 68% 사용</div>
      </div>
      <div className="grid grid-cols-4 gap-2 px-4 py-4 text-center text-[12px]">
        {[['식비', '412,300'], ['고정비', '483,000'], ['교통', '96,000'], ['생활', '153,200']].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[#f4f1ff] py-2.5">
            <div className="text-[#777]">{k}</div>
            <div className="mt-0.5 font-bold">{v}</div>
          </div>
        ))}
      </div>
      {rows.map(([d, t, c, a]) => (
        <div key={d + t} className="flex items-center gap-3 border-b border-[#f0f0f0] px-5 py-3">
          <span className="w-11 text-[12px] text-[#999]">{d}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px]">{t}</span>
            <span className="text-[11px] text-[#999]">{c}</span>
          </span>
          <span className={`text-[14px] font-bold ${a.startsWith('+') ? 'text-[#2f6fde]' : ''}`}>{a}원</span>
        </div>
      ))}
    </div>
  )
}
