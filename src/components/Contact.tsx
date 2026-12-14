import { useEffect, useRef, useState, type FormEvent } from 'react'
import { EMAIL, FACEBOOK, GITHUB, PHONE } from '../data/content'
import { useSplitReveal } from '../lib/motion'

const SITEKEY = 'b84894c6-7d5c-46a6-b7fc-6188827889ba'
const MAX = 2500
type HCaptcha = { render: (el: HTMLElement, o: object) => string; getResponse: (id: string) => string; reset: (id: string) => void }
declare global { interface Window { hcaptcha?: HCaptcha; onHCaptchaLoad?: () => void } }

let loader: Promise<HCaptcha> | null = null
function loadCaptcha() {
  loader ??= new Promise((resolve, reject) => {
    window.onHCaptchaLoad = () => resolve(window.hcaptcha!)
    const s = document.createElement('script')
    s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=onHCaptchaLoad'
    s.async = true
    s.onerror = () => { loader = null; reject(new Error('captcha')) }
    document.head.appendChild(s)
  })
  return loader
}

type Fields = { name: string; email: string; message: string }
const validate = (f: Fields) => ({
  name: f.name.trim() ? '' : 'Enter your name.',
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? '' : 'Enter an email address I can reply to.',
  message: f.message.trim().length >= 10 ? '' : 'Write at least a sentence (10 characters).',
})

export default function Contact() {
  const [f, setF] = useState<Fields>({ name: '', email: '', message: '' })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState<{ kind: 'idle' | 'sending' | 'sent' | 'error'; text?: string }>({ kind: 'idle' })
  const box = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useSplitReveal(heading, { type: 'chars' })
  const widget = useRef<string | null>(null)
  const errors = validate(f)

  // Load hCaptcha only when the form comes near the viewport.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      obs.disconnect()
      loadCaptcha().then(h => {
        if (widget.current === null && box.current)
          widget.current = h.render(box.current, { sitekey: SITEKEY, theme: document.documentElement.classList.contains('light') ? 'light' : 'dark' })
      }).catch(() => setStatus({ kind: 'error', text: 'The captcha could not load. Email me directly instead.' }))
    }, { rootMargin: '400px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched({ name: true, email: true, message: true })
    if (errors.name || errors.email || errors.message) return
    const token = widget.current !== null ? window.hcaptcha?.getResponse(widget.current) : ''
    if (!token) return setStatus({ kind: 'error', text: 'Complete the captcha, then send again.' })
    setStatus({ kind: 'sending' })
    try {
      const r = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, captchaToken: token }),
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.error || 'The message could not be sent.')
      setStatus({ kind: 'sent', text: `Message sent. A confirmation email is on its way to ${f.email}.` })
      setF({ name: '', email: '', message: '' })
      setTouched({})
    } catch (err) {
      setStatus({ kind: 'error', text: `${(err as Error).message} You can also email ${EMAIL}.` })
    } finally {
      if (widget.current !== null) window.hcaptcha?.reset(widget.current)
    }
  }

  const field = (k: keyof Fields) => ({
    id: `c-${k}`,
    name: k,
    value: f[k],
    onChange: (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value })),
    onBlur: () => setTouched(t => ({ ...t, [k]: true })),
    'aria-invalid': !!(touched[k] && errors[k]),
    'aria-describedby': touched[k] && errors[k] ? `c-${k}-err` : undefined,
    className: 'mt-2 w-full rounded-xl border border-rule bg-raised/70 px-4 py-3 text-[0.95rem] outline-none transition-colors placeholder:text-muted focus:border-sky aria-[invalid=true]:border-rose-400',
  })
  const err = (k: keyof Fields) => touched[k] && errors[k] ? <p id={`c-${k}-err`} className="mt-1.5 text-sm text-rose-400">{errors[k]}</p> : null

  return (
    <>
    {/* Tilted marquee band over a giant outlined word: the hand-off into the contact chapter. */}
    <div aria-hidden="true" className="relative overflow-hidden pb-10 pt-24">
      <p className="pointer-events-none select-none whitespace-nowrap text-center font-display text-[11.5vw] font-extrabold uppercase leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_rgb(var(--sky)/0.28)]" data-speed="0.9">
        Contact
      </p>
      <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 -rotate-[3deg] border-y border-rule bg-paper/80 py-3 backdrop-blur">
        <div className="marquee-track flex w-max gap-10 font-mono text-[0.8rem] font-medium uppercase tracking-[0.24em] text-muted">
          {[0, 1, 2].map(k => (
            <span key={k} className="flex gap-10">
              {['Open to internships', 'Full-stack web', 'Mobile with Expo', 'React · TypeScript', 'Flask · NestJS · PHP', 'MySQL · MongoDB', 'Quezon City, PH'].map(t => (
                <span key={t} className="flex items-center gap-10">{t}<span className="text-accent">✦</span></span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
    <section id="contact" aria-labelledby="contact-title" className="section pt-10 lg:pt-16">
      <div className="mb-14 lg:mb-20">
        <h2 id="contact-title" ref={heading} className="chapter-title">Let’s build<br /><span className="text-accent">something</span></h2>
        <p className="mt-6 max-w-[34rem] text-[1.05rem] leading-relaxed text-muted">Looking for internship and entry-level developer roles. I reply within a day or two.</p>
      </div>
      <div className="grid gap-12 md:grid-cols-[1fr_1.5fr] lg:gap-20">
        <dl className="space-y-4 text-[0.9375rem]">
          {[
            ['Email', <a className="link break-all" href={`mailto:${EMAIL}`}>{EMAIL}</a>],
            ['Phone', <a className="link" href={`tel:${PHONE.replace(/-/g, '')}`}>{PHONE}</a>],
            ['GitHub', <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">github.com/{GITHUB}</a>],
            ['Facebook', <a className="link" href={FACEBOOK} target="_blank" rel="noreferrer">its.charles.james</a>],
            ['Based in', 'Quezon City, Philippines'],
          ].map(([k, v]) => (
            <div key={k as string}><dt className="meta uppercase">{k}</dt><dd className="mt-1 text-[1.05rem]">{v}</dd></div>
          ))}
        </dl>

        <form onSubmit={submit} noValidate className="space-y-5">
          <div><label htmlFor="c-name" className="text-sm font-medium">Name</label><input {...field('name')} autoComplete="name" />{err('name')}</div>
          <div><label htmlFor="c-email" className="text-sm font-medium">Email</label><input {...field('email')} type="email" autoComplete="email" />{err('email')}</div>
          <div>
            <div className="flex justify-between"><label htmlFor="c-message" className="text-sm font-medium">Message</label>
              <span className="meta" aria-live="polite">{f.message.length} / {MAX}</span></div>
            <textarea {...field('message')} rows={6} maxLength={MAX} className={`${field('message').className} resize-y`} />{err('message')}
          </div>
          <div ref={box} className="min-h-[78px]" />
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn-primary disabled:opacity-60" disabled={status.kind === 'sending'}>
              {status.kind === 'sending' ? 'Sending…' : 'Send message'}
            </button>
            {status.text && (
              <p role={status.kind === 'error' ? 'alert' : 'status'} className={`text-sm ${status.kind === 'error' ? 'text-rose-400' : 'text-sky'}`}>{status.text}</p>
            )}
          </div>
        </form>
      </div>
    </section>
    </>
  )
}
