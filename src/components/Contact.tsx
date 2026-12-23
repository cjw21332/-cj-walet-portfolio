import { useEffect, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { CV, EMAIL, experience, FACEBOOK, GITHUB, PHONE, projects } from '../data/content'
import { history } from './Stage'
import { Icon } from './Icons'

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
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? '' : 'Enter an email address I can reply to, like name@example.com.',
  message: f.message.trim().length >= 10 ? '' : 'Write at least a sentence (10 characters).',
})

export default function Contact() {
  const [f, setF] = useState<Fields>({ name: '', email: '', message: '' })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState<{ kind: 'idle' | 'sending' | 'sent' | 'error'; text?: string }>({ kind: 'idle' })
  const box = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const errors = validate(f)

  useEffect(() => {
    const el = slot.current!, obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { obs.disconnect(); el.dataset.printed = '' } }, { threshold: 0.12 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // Load hCaptcha only when the form comes near the viewport.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      obs.disconnect()
      loadCaptcha().then(h => {
        if (widget.current === null && box.current)
          widget.current = h.render(box.current, { sitekey: SITEKEY, size: box.current.clientWidth < 303 ? 'compact' : 'normal', theme: document.documentElement.classList.contains('light') ? 'light' : 'dark' })
      }).catch(() => setStatus({ kind: 'error', text: 'The captcha could not load. Email me directly instead.' }))
    }, { rootMargin: '400px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (status.kind === 'sending') return
    const first = (['name', 'email', 'message'] as const).find(k => errors[k])
    // Mark the fields before moving focus, so a screen reader reads the problem along with the label.
    flushSync(() => { setTouched({ name: true, email: true, message: true }); setStatus({ kind: 'idle' }) })
    if (first) return document.getElementById(`c-${first}`)!.focus()
    const token = widget.current !== null ? window.hcaptcha?.getResponse(widget.current) : ''
    if (!token) return setStatus({ kind: 'error', text: 'Tick the captcha box, then send again.' })
    setStatus({ kind: 'sending' })
    try {
      const r = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, captchaToken: token }),
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.error || 'The message could not be sent.')
      setStatus({ kind: 'sent', text: `Message sent. I’ll reply to ${f.email.trim()} within a day or two.` })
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
    onBlur: () => f[k] && setTouched(t => ({ ...t, [k]: true })),
    'aria-invalid': !!(touched[k] && errors[k]),
    'aria-describedby': touched[k] && errors[k] ? `c-${k}-err` : undefined,
    className: 'mt-1.5 block w-full rounded border border-muted/60 bg-raised px-4 pb-2.5 pt-3 text-[1.0625rem] outline-offset-1 transition-colors focus:border-sky aria-[invalid=true]:border-[#e5484d]',
  })
  const label = 'text-[1rem] font-semibold'
  const problem = 'mt-1.5 text-[1rem] font-semibold text-[#ff9a9a] [.light_&]:text-[#b4232a]'
  const err = (k: keyof Fields) => touched[k] && errors[k] ? <p id={`c-${k}-err`} className={problem}>{errors[k]}</p> : null
  const row = 'flex justify-between gap-4', rule = <hr className="my-3 border-0 border-t-2 border-dashed border-[#16171b]/50" />

  return (
    <section id="contact" aria-labelledby="contact-title" className="section">
      <h2 id="contact-title" className="title max-w-[17em] xl:max-w-none">Hiring an intern or a junior developer? Write to me.</h2>
      <p className="mt-4 max-w-[40rem] text-[1.12rem] leading-snug text-ink/85">I reply within a day or two. The receipt has everything else you might need.</p>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-20 gap-y-14 lg:mt-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[22rem]">
          <div className="h-3 rounded-full bg-black/45 shadow-[inset_0_2px_3px_rgb(0_0_0/0.6)]" aria-hidden="true" />
          <div ref={slot} className="receipt-slot -mt-1.5 px-3">
            <div className="receipt px-6 pb-9 pt-7 font-mono text-[0.9rem] leading-relaxed">
              <p className="text-center font-sans text-[1.7rem] font-extrabold leading-none">CJ WALET</p>
              <p className="mt-1.5 text-center">Web and mobile developer<br />Quezon City, Philippines</p>
              {rule}
              <p><a className="break-all inline-block py-0.5 underline decoration-dotted underline-offset-4" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
              <p><a className="inline-block py-0.5 underline decoration-dotted underline-offset-4" href={`tel:+63${PHONE.replace(/-/g, '').slice(1)}`}>{PHONE}</a></p>
              <p><a className="inline-block py-0.5 underline decoration-dotted underline-offset-4" href={`https://github.com/${GITHUB}`}>github.com/{GITHUB}</a></p>
              <p><a className="inline-block break-all py-0.5 underline decoration-dotted underline-offset-4" href={FACEBOOK}>facebook.com/its.charles.james</a></p>
              {rule}
              <p className={row}><span>Systems built</span><span>{projects.length}</span></p>
              <p className={row}><span>Internship, {experience.org}</span><span>7 weeks</span></p>
              <p className={row}><span>GitHub contributions</span><span>{history.reduce((n, d) => n + d.count, 0)}</span></p>
              <p className={row}><span>Graduating</span><span>2027</span></p>
              {rule}
              <a href={CV} download className="flex items-center justify-center gap-2 rounded-sm bg-[#16171b] px-4 pb-2.5 pt-3 font-sans text-[1rem] font-semibold leading-tight text-white hover:bg-[#1f4fe0]"><Icon name="down" /> Download CV</a>
            </div>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div><label htmlFor="c-name" className={label}>Name</label><input {...field('name')} autoComplete="name" maxLength={100} required />{err('name')}</div>
            <div><label htmlFor="c-email" className={label}>Email</label><input {...field('email')} type="email" autoComplete="email" maxLength={254} required />{err('email')}</div>
          </div>
          <div>
            <div className="flex items-baseline justify-between"><label htmlFor="c-message" className={label}>Message</label>{f.message.length > MAX - 300 && <span className="meta">{MAX - f.message.length} characters left</span>}</div>
            <textarea {...field('message')} rows={7} maxLength={MAX} required className={`${field('message').className} resize-y`} />{err('message')}
          </div>
          <div ref={box} className="min-h-[78px]" />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="submit" className="btn-primary aria-disabled:opacity-60" aria-disabled={status.kind === 'sending'}>{status.kind === 'sending' ? 'Sending' : 'Send message'}</button>
            <p role={status.kind === 'error' ? 'alert' : 'status'} className={status.kind === 'error' ? problem.replace('mt-1.5 ', '') : 'font-semibold'}>{status.text}</p>
          </div>
        </form>
      </div>
    </section>
  )
}
