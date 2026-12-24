import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Check, LoaderCircle, X } from 'lucide-react'
import { HumanCheck, SITE_KEY } from './HumanCheck'

const TOPICS = ['Web app', 'Cloud & DevOps', 'UI/UX design', 'Not sure yet']
const EMPTY = { name: '', email: '', company: '', topics: [], message: '' }

// Where messages go: a form service or API that accepts a JSON POST and allows
// this site's origin. Set it in .env (see README). Without it every send fails,
// so a visitor is never told a message arrived when it didn't.
const ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT

async function sendMessage(data, token) {
  if (!ENDPOINT) throw new Error('VITE_CONTACT_ENDPOINT is not set')
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ ...data, topics: data.topics.join(', '), 'cf-turnstile-response': token }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`Contact form: ${res.status}`)
}

function validate(v) {
  const e = {}
  if (!v.name.trim()) e.name = 'Enter your name so we know who to reply to.'
  if (!v.email.trim()) e.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = 'That email looks incomplete. Check it has an @ and a domain, like name@company.com.'
  if (v.message.trim().length < 10) e.message = 'Tell us a little about the project (at least 10 characters).'
  return e
}

// "Let's talk" form in a native <dialog>: the browser traps focus, makes
// the page behind inert, and closes it on Escape.
export function ContactModal({ open, onClose }) {
  const ref = useRef(null)
  const uid = useId()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [status, setStatus] = useState('idle') // idle | unchecked | sending | sent | failed
  const [token, setToken] = useState('') // from HumanCheck
  const [tries, setTries] = useState(0)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  // Start fresh each time it opens after a successful send.
  useEffect(() => {
    if (open && status === 'sent') {
      setValues(EMPTY)
      setErrors({})
      setTouched({})
      setStatus('idle')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const set = (k) => (e) => {
    const next = { ...values, [k]: e.target.value }
    setValues(next)
    // once a field has shown an error, clear it as soon as it's fixed
    if (errors[k]) setErrors((p) => ({ ...p, [k]: validate(next)[k] }))
  }
  const blur = (k) => () => {
    setTouched((p) => ({ ...p, [k]: true }))
    setErrors((p) => ({ ...p, [k]: validate(values)[k] }))
  }
  const toggleTopic = (t) =>
    setValues((p) => ({
      ...p,
      topics: p.topics.includes(t) ? p.topics.filter((x) => x !== t) : [...p.topics, t],
    }))

  async function onSubmit(e) {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    setTouched({ name: true, email: true, message: true })
    const first = ['name', 'email', 'message'].find((k) => found[k])
    if (first) {
      ref.current?.querySelector(`#${CSS.escape(uid + first)}`)?.focus()
      return
    }
    if (SITE_KEY && !token) return setStatus('unchecked')
    setStatus('sending')
    try {
      await sendMessage(values, token)
      setStatus('sent')
    } catch (error) {
      console.error(error)
      setTries((n) => n + 1)
      setStatus('failed')
    }
  }

  const field = (k) => ({
    id: uid + k,
    value: values[k],
    onChange: set(k),
    onBlur: blur(k),
    'aria-invalid': touched[k] && errors[k] ? true : undefined,
    'aria-describedby': touched[k] && errors[k] ? `${uid}${k}-err` : undefined,
  })
  const err = (k) =>
    touched[k] && errors[k] ? (
      <p className="field__error" id={`${uid}${k}-err`}>
        {errors[k]}
      </p>
    ) : null

  return (
    <dialog
      ref={ref}
      className="contact"
      aria-labelledby={`${uid}title`}
      onClose={onClose}
      // click on the backdrop (the dialog element itself, outside the panel) closes it
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="contact__panel">
        <button type="button" className="icon-btn contact__close" aria-label="Close" onClick={onClose}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>

        {status === 'sent' ? (
          <div className="contact__done" role="status">
            <span className="contact__done-icon" aria-hidden="true">
              <Check size={22} strokeWidth={2.25} />
            </span>
            <h2 id={`${uid}title`} className="contact__title">
              Thanks, {values.name.trim().split(/\s+/)[0]}.
            </h2>
            <p className="contact__lede">
              Your message is in. We&rsquo;ll reply to <strong>{values.email.trim()}</strong> within two working days.
            </p>
            <button type="button" className="btn btn--ghost" onClick={onClose} autoFocus>
              Back to the studio
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit}>
            <header className="contact__head">
              <p className="contact__eyebrow">Let&rsquo;s talk</p>
              <h2 id={`${uid}title`} className="contact__title">
                Tell us what you&rsquo;re building
              </h2>
              <p className="contact__lede">A few lines is plenty. We reply within two working days.</p>
            </header>

            <div className="contact__row">
              <div className="field">
                <label htmlFor={uid + 'name'}>
                  Your name <span aria-hidden="true">*</span>
                </label>
                <input {...field('name')} type="text" autoComplete="name" required autoFocus />
                {err('name')}
              </div>
              <div className="field">
                <label htmlFor={uid + 'email'}>
                  Your email <span aria-hidden="true">*</span>
                </label>
                <input {...field('email')} type="email" autoComplete="email" inputMode="email" required />
                {err('email')}
              </div>
            </div>

            <div className="field">
              <label htmlFor={uid + 'company'}>
                Company <span className="field__opt">optional</span>
              </label>
              <input {...field('company')} type="text" autoComplete="organization" />
            </div>

            <fieldset className="field">
              <legend>
                What do you need help with? <span className="field__opt">pick any</span>
              </legend>
              <div className="chips">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="chip"
                    aria-pressed={values.topics.includes(t)}
                    onClick={() => toggleTopic(t)}
                  >
                    {values.topics.includes(t) && <Check size={14} strokeWidth={2.25} aria-hidden="true" />}
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor={uid + 'message'}>
                Project details <span aria-hidden="true">*</span>
              </label>
              <textarea
                {...field('message')}
                rows={3}
                required
                placeholder="What it is, who it's for, and roughly when you'd like it."
              />
              {err('message')}
            </div>

            {open && SITE_KEY && <HumanCheck key={tries} onToken={setToken} />}
            {status === 'unchecked' && (
              <p className="field__error" role="alert">
                The spam check isn&rsquo;t finished yet. Wait a moment, then send again.
              </p>
            )}
            {status === 'failed' && (
              <p className="field__error" role="alert">
                Your message didn&rsquo;t send. What you wrote is still here, so please try again later.
              </p>
            )}

            <div className="contact__actions">
              <p className="contact__note">
                <span aria-hidden="true">*</span> Required
              </p>
              <button type="submit" className="btn btn--primary" disabled={status === 'sending'}>
                {status === 'sending' ? (
                  <>
                    <LoaderCircle size={16} strokeWidth={2} className="spin" aria-hidden="true" />
                    Sending&hellip;
                  </>
                ) : (
                  <>
                    Send message
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
