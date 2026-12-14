import { useEffect, useRef, useState, type FormEvent } from 'react'
import { EMAIL, FACEBOOK, GITHUB, PHONE } from '../data/content'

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
          widget.current = h.render(box.current, { sitekey: SITEKEY, theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light' })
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
    className: 'mt-1.5 w-full rounded-[3px] border border-rule bg-raised px-3 py-2.5 text-[0.9375rem] outline-none transition-colors focus:border-ink aria-[invalid=true]:border-accent',
  })
  const err = (k: keyof Fields) => touched[k] && errors[k] ? <p id={`c-${k}-err`} className="mt-1.5 text-sm text-accent">{errors[k]}</p> : null

  return (
    <section id="contact" aria-labelledby="contact-title" className="section">
      <div className="section-head">
        <div className="lg:sticky lg:top-24">
          <h2 id="contact-title" className="text-[1.375rem] font-semibold leading-tight tracking-[-0.01em]">Contact</h2>
          <p className="meta mt-2 max-w-[18rem] leading-relaxed">Looking for internship and entry-level roles. I reply within a day or two.</p>
        </div>
      </div>
      <div className="section-body grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <dl className="space-y-4 text-[0.9375rem]">
          {[
            ['Email', <a className="link break-all" href={`mailto:${EMAIL}`}>{EMAIL}</a>],
            ['Phone', <a className="link" href={`tel:${PHONE.replace(/-/g, '')}`}>{PHONE}</a>],
            ['GitHub', <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">github.com/{GITHUB}</a>],
            ['Facebook', <a className="link" href={FACEBOOK} target="_blank" rel="noreferrer">its.charles.james</a>],
            ['Based in', 'Quezon City, Philippines'],
          ].map(([k, v]) => (
            <div key={k as string}><dt className="meta">{k}</dt><dd className="mt-0.5">{v}</dd></div>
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
              <p role={status.kind === 'error' ? 'alert' : 'status'} className={`text-sm ${status.kind === 'error' ? 'text-accent' : ''}`}>{status.text}</p>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}
