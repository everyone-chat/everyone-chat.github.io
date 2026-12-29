import { useEffect, useRef } from 'react'
import type { SecretSkin } from '../settings'

// 시크릿 모드: 평범한 다른 화면처럼 보이게. 사람마다 고를 수 있음. 더블클릭(더블탭)이나 Esc로 돌아옴
const ICON = (color: string, glyph: string) =>
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='${encodeURIComponent(color)}'/><text x='8' y='12' font-size='10' text-anchor='middle' fill='white' font-family='Arial'>${glyph}</text></svg>`

const META: Record<SecretSkin, { title: string; icon: string }> = {
  sheet: { title: '업무 진행 현황 - 스프레드시트', icon: ICON('#1e8e3e', '▦') },
  news: { title: '생활 · 오늘의 뉴스', icon: ICON('#2f6fde', 'N') },
  study: { title: '공부 노트 - 메모', icon: ICON('#f2a900', '✎') },
  sports: { title: '스포츠 · 경기 결과', icon: ICON('#0f9d58', 'S') },
  stocks: { title: '관심 종목 - 시세', icon: ICON('#d93025', '↗') },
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
      {skin === 'sports' && <Sports />}
      {skin === 'stocks' && <Stocks />}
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

// ---------- 스포츠 ----------
function Sports() {
  const games = [
    ['프로축구', '서울', 2, '수원', 1, '종료'],
    ['프로축구', '울산', 0, '전북', 0, '종료'],
    ['농구', '안양', 88, '원주', 84, '종료'],
    ['농구', '부산', 71, '창원', 76, '4쿼터'],
    ['배구', '대전', 3, '인천', 1, '종료'],
    ['해외축구', '런던', 1, '맨체스터', 2, '후반 38\''],
  ] as const
  return (
    <div className="mx-auto max-w-2xl">
      <div className="sticky top-0 flex items-center gap-2 border-b border-[#e5e5e5] bg-white px-4 py-3">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-[#0f9d58] text-sm font-bold text-white">S</span>
        <span className="text-[16px] font-bold">경기 결과</span>
        <span className="ml-auto text-[12px] text-[#888]">{today()}</span>
      </div>
      <div className="flex gap-4 overflow-x-auto border-b border-[#eee] px-4 py-2 text-[13px] text-[#555]">
        {['전체', '축구', '야구', '농구', '배구', '해외축구'].map((t, i) => (
          <span key={t} className={i === 0 ? 'font-bold text-[#0f9d58]' : ''}>
            {t}
          </span>
        ))}
      </div>
      {games.map(([lg, a, sa, b, sb, st], i) => (
        <div key={i} className="border-b border-[#f0f0f0] px-4 py-3">
          <div className="mb-1.5 flex text-[11px] text-[#888]">
            <span>{lg}</span>
            <span className={`ml-auto ${st === '종료' ? '' : 'font-bold text-[#d93025]'}`}>{st}</span>
          </div>
          <div className="flex items-center text-[15px]">
            <span className={`flex-1 ${sa > sb ? 'font-bold' : ''}`}>{a}</span>
            <span className="w-24 text-center text-[18px] font-bold tabular-nums">
              {sa} : {sb}
            </span>
            <span className={`flex-1 text-right ${sb > sa ? 'font-bold' : ''}`}>{b}</span>
          </div>
        </div>
      ))}
      <div className="px-4 py-4 text-[13px] leading-relaxed text-[#555]">
        <div className="mb-1 font-bold text-[#222]">경기 요약</div>
        전반 23분 선제골 이후 후반 교체 투입된 공격수가 동점골을 넣었고, 추가시간 프리킥이 결승골로 이어졌다.
      </div>
    </div>
  )
}

// ---------- 주식 ----------
function Stocks() {
  const rows = [
    ['반도체 A', '71,300', +1.42], ['반도체 B', '182,500', -0.54], ['자동차 C', '246,000', +2.08], ['배터리 D', '398,000', -1.73],
    ['플랫폼 E', '41,850', +0.36], ['바이오 F', '812,000', -0.12], ['금융 G', '63,400', +0.95], ['게임 H', '27,150', -2.41],
  ] as const
  const path = 'M0 60 L20 52 L40 56 L60 40 L80 44 L100 30 L120 34 L140 22 L160 28 L180 18 L200 24 L220 14 L240 20 L260 12'
  return (
    <div className="mx-auto max-w-2xl">
      <div className="sticky top-0 flex items-center gap-2 border-b border-[#e5e5e5] bg-white px-4 py-3">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-[#d93025] text-sm font-bold text-white">↗</span>
        <span className="text-[16px] font-bold">관심 종목</span>
        <span className="ml-auto text-[12px] text-[#888]">{today()} 장중</span>
      </div>
      <div className="px-4 pt-4">
        <div className="text-[12px] text-[#888]">종합지수</div>
        <div className="flex items-end gap-2">
          <span className="text-[24px] font-bold">2,614.37</span>
          <span className="mb-1 text-[13px] font-bold text-[#d93025]">▲ 18.42 (+0.71%)</span>
        </div>
        <svg viewBox="0 0 260 70" className="mt-2 h-24 w-full">
          <path d={path} fill="none" stroke="#d93025" strokeWidth="2" />
          <path d={path + ' L260 70 L0 70 Z'} fill="#d93025" opacity=".08" />
        </svg>
      </div>
      {rows.map(([n, p, c]) => (
        <div key={n} className="flex items-center border-b border-[#f0f0f0] px-4 py-3 text-[14px]">
          <span className="flex-1">{n}</span>
          <span className="w-24 text-right tabular-nums">{p}</span>
          <span className={`w-20 text-right font-bold tabular-nums ${c > 0 ? 'text-[#d93025]' : 'text-[#1a73e8]'}`}>
            {c > 0 ? '+' : ''}
            {c.toFixed(2)}%
          </span>
        </div>
      ))}
    </div>
  )
}
