import Icon from '../components/Icon'
import { useState } from 'react'
import { supabase } from '../supabase'
import ProfileEditor from '../components/ProfileEditor'
import { COLORS, type Profile } from '../types'
import { encodeMomo, randomMomo } from '../momo/look'
import Sky from '../components/Sky'
import { ID_RULE, currentAccount, loginWithId, secureAccount } from '../account'
import PushPanel from '../components/PushPanel'
import Guide from '../guide/Guide'
import { PUSH_READY } from '../config'

type Props = { onJoined: (p: Profile) => void }
type Step = 'code' | 'account' | 'profile' | 'push' | 'guide' | 'login'
const STEPS: Step[] = ['code', 'account', 'profile', 'push', 'guide']
const STEP_NAME: Record<Step, string> = { code: '코드', account: '가입', profile: '캐릭터', push: '알림', guide: '안내', login: '' }
const field = 'w-full rounded-2xl border-2 border-white bg-white/80 px-4 py-3 text-base outline-none focus:border-accent'
const mainBtn = 'squish rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)] disabled:opacity-60'

export default function Entry({ onJoined }: Props) {
  const [step, setStep] = useState<Step>('code')
  const [joined, setJoined] = useState<Profile | null>(null)
  const [newId, setNewId] = useState('')
  const [pw1, setPw1] = useState('')
  const [pw2, setPw2] = useState('')
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [emoji, setEmoji] = useState(() => encodeMomo(randomMomo()))
  const [color, setColor] = useState(COLORS[Math.floor(Math.random() * COLORS.length)])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function ensureSession() {
    const { data } = await supabase.auth.getSession()
    if (data.session) return
    const { error } = await supabase.auth.signInAnonymously()
    if (error) throw error
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true)
    setError('')
    try {
      await ensureSession()
      const { data, error } = await supabase.rpc('verify_invite', { p_code: code })
      if (error) throw error
      if (!data) {
        setError('입장 코드가 맞지 않아요. 초대한 친구에게 다시 물어봐 주세요.')
        return
      }
      // 이미 아이디가 있는 계정(로그인 후 다시 들어오는 경우)이면 회원가입은 건너뜀
      const acc = await currentAccount()
      setStep(acc.anonymous ? 'account' : 'profile')
    } catch (err) {
      console.error(err)
      setError('연결에 문제가 있어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const err = await loginWithId(loginId, password)
      if (err) return setError(err)
      const { data: u } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', u.user!.id).maybeSingle()
      if (profile?.approved) return onJoined(profile as Profile)
      if (profile?.banned) {
        await supabase.auth.signOut()
        return setError('내보내진 계정이에요. 방 주인에게 물어봐 주세요.')
      }
      // 채팅방을 나갔던 계정: 입장 코드만 다시 넣으면 그대로 복귀
      if (profile) {
        setNickname(profile.nickname)
        setEmoji(profile.emoji)
        setColor(profile.color)
      }
      setStep('code')
      setError('로그인했어요. 입장 코드를 다시 넣으면 예전 그대로 들어가요.')
    } catch (err) {
      console.error(err)
      setError('로그인에 실패했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  async function submitAccount(e: React.FormEvent) {
    e.preventDefault()
    if (!ID_RULE.test(newId.trim().toLowerCase())) return setError('아이디는 영문 소문자·숫자·_ 4~20자로 정해 주세요.')
    if (pw1.length < 6) return setError('비밀번호는 6자 이상으로 정해 주세요.')
    if (pw1 !== pw2) return setError('비밀번호가 서로 달라요.')
    setBusy(true)
    setError('')
    try {
      await ensureSession()
      const err = await secureAccount(newId, pw1)
      if (err) return setError(err)
      setStep('profile')
    } finally {
      setBusy(false)
    }
  }

  async function submitProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!nickname.trim()) {
      setError('닉네임을 입력해 주세요.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await ensureSession()
      const { data, error } = await supabase.rpc('join_community', {
        p_code: code,
        p_nickname: nickname.trim(),
        p_emoji: emoji,
        p_color: color,
      })
      if (error) {
        if (error.message.includes('banned')) {
          setStep('code')
          setError('이 브라우저는 채팅방에서 내보내졌어요.')
          return
        }
        if (error.message.includes('invalid_code')) {
          setStep('code')
          setError('입장 코드가 바뀌었어요. 새 코드를 입력해 주세요.')
          return
        }
        throw error
      }
      setJoined(data as Profile)
      setStep(PUSH_READY ? 'push' : 'guide')
    } catch (err) {
      console.error(err)
      setError('입장에 실패했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative h-dvh overflow-y-auto">
      <Sky />
      <div className="relative mx-auto flex min-h-full max-w-md flex-col justify-center px-5 py-10">
        <div className="mb-6 text-center">
          <div className="mb-2 text-5xl">🫧</div>
          <h1 className="font-cute text-4xl text-ink">모두의 채팅</h1>
          <p className="mt-1 text-ink-soft">친구들만 들어올 수 있는 작은 공간</p>
        </div>

        {STEPS.includes(step) && (
          <div className="mb-3 flex flex-wrap items-center justify-center gap-y-1.5 gap-x-1">
            {STEPS.map((st, i) => (
              <span key={st} className="flex items-center gap-1.5">
                <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] ${STEPS.indexOf(step) >= i ? 'bg-accent text-white' : 'bg-white/80 text-ink-soft'}`}>
                  {STEPS.indexOf(step) > i ? '✓' : i + 1}
                </span>
                {step === st && <span className="text-[11px] text-ink">{STEP_NAME[st]}</span>}
                {i < STEPS.length - 1 && <span className="h-px w-4 bg-ink-soft/40" />}
              </span>
            ))}
          </div>
        )}

        <div className="pop rounded-[32px] border-2 border-white bg-white/70 p-6 shadow-[0_12px_32px_rgba(120,110,170,0.15)] backdrop-blur">
          {step === 'account' ? (
            <form onSubmit={submitAccount} className="flex flex-col gap-3">
              <span className="font-cute text-lg">회원가입</span>
              <p className="-mt-1 text-xs leading-relaxed text-ink-soft">
                아이디로 다른 폰·PC에서도 로그인할 수 있어요. 메일이나 전화번호는 필요 없어요.
              </p>
              <input value={newId} onChange={(e) => setNewId(e.target.value)} autoFocus autoCapitalize="off" autoComplete="username" placeholder="아이디 (영문 소문자·숫자 4~20자)" className={field} />
              <input value={pw1} onChange={(e) => setPw1(e.target.value)} type="password" autoComplete="new-password" placeholder="비밀번호 (6자 이상)" className={field} />
              <input value={pw2} onChange={(e) => setPw2(e.target.value)} type="password" autoComplete="new-password" placeholder="비밀번호 한 번 더" className={field} />
              {error && <p className="text-sm text-accent-deep">{error}</p>}
              <button disabled={busy} className={mainBtn}>
                {busy ? '만드는 중…' : '가입하고 다음으로'}
              </button>
            </form>
          ) : step === 'push' ? (
            <div className="flex flex-col gap-3">
              <span className="font-cute text-lg">알림 받을까요?</span>
              <p className="-mt-1 text-xs leading-relaxed text-ink-soft">원하는 사람만 켜면 돼요. 나중에 [설정] → 🔔 알림에서 언제든 바꿀 수 있어요.</p>
              <div className="-mx-2 -mt-6">
                <PushPanel />
              </div>
              <button onClick={() => setStep('guide')} className={mainBtn}>
                다음
              </button>
              <button type="button" onClick={() => setStep('guide')} className="text-sm text-ink-soft underline">
                알림 없이 할게요
              </button>
            </div>
          ) : step === 'guide' ? (
            <div className="flex flex-col gap-3">
              <span className="font-cute text-lg">이렇게 써요</span>
              <p className="-mt-1 text-xs text-ink-soft">궁금한 항목을 눌러 보세요. [설정] → 📖 가이드에서 다시 볼 수 있어요.</p>
              <div className="max-h-[52dvh] overflow-y-auto pr-1">
                <Guide compact />
              </div>
              <button onClick={() => joined && onJoined(joined)} className={mainBtn}>
                광장으로 들어가기 🎉
              </button>
            </div>
          ) : step === 'login' ? (
            <form onSubmit={submitLogin} className="flex flex-col gap-3">
              <span className="font-cute text-lg">아이디로 로그인</span>
              <input
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                autoFocus
                autoCapitalize="off"
                autoComplete="username"
                placeholder="아이디"
                className="w-full rounded-2xl border-2 border-white bg-white/80 px-4 py-3 text-base outline-none focus:border-accent"
              />
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                autoComplete="current-password"
                placeholder="비밀번호"
                className="w-full rounded-2xl border-2 border-white bg-white/80 px-4 py-3 text-base outline-none focus:border-accent"
              />
              {error && <p className="text-sm text-accent-deep">{error}</p>}
              <button disabled={busy} className="squish rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)] disabled:opacity-60">
                {busy ? '로그인 중…' : '로그인'}
              </button>
              <button type="button" onClick={() => { setStep('code'); setError('') }} className="text-sm text-ink-soft underline">
                처음이에요 (입장 코드로 들어가기)
              </button>
            </form>
          ) : step === 'code' ? (
            <form onSubmit={submitCode} className="flex flex-col gap-4">
              <label>
                <span className="mb-1.5 block font-cute text-lg">입장 코드</span>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoFocus
                  autoCapitalize="off"
                  autoComplete="off"
                  placeholder="초대받은 코드를 입력해요"
                  className="w-full rounded-2xl border-2 border-white bg-white/80 px-4 py-3 text-base outline-none focus:border-accent"
                />
              </label>
              {error && <p className="text-sm text-accent-deep">{error}</p>}
              <button
                disabled={busy}
                className="squish rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)] disabled:opacity-60"
              >
                {busy ? '확인 중…' : '들어가기'}
              </button>
              <button type="button" onClick={() => { setStep('login'); setError('') }} className="text-sm text-ink-soft underline">
                이미 계정이 있어요 (아이디로 로그인)
              </button>
            </form>
          ) : (
            <form onSubmit={submitProfile} className="flex flex-col gap-5">
              <h2 className="text-center font-cute text-xl">나를 꾸며요</h2>
              <ProfileEditor
                nickname={nickname}
                look={emoji}
                color={color}
                onChange={(v) => {
                  if (v.nickname !== undefined) setNickname(v.nickname)
                  if (v.look) setEmoji(v.look)
                  if (v.color) setColor(v.color)
                }}
              />
              {error && <p className="text-sm text-accent-deep">{error}</p>}
              <button
                disabled={busy}
                className="squish rounded-2xl bg-accent py-3.5 font-cute text-lg text-white shadow-[0_4px_0_var(--color-accent-deep)] disabled:opacity-60"
              >
                {busy ? '입장 중…' : '다음'}
              </button>
            </form>
          )}
        </div>

        {(step === 'code' || step === 'login') && <a href="#guide" className="mt-5 text-center text-xs text-ink-soft underline">
          <Icon name="book" size={18} /> 처음이라면 가이드북 먼저 보기
        </a>}
      </div>
    </div>
  )
}
