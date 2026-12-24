import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'

// Small status card: the visitor's local time and the studio's availability.
// The availability half is a button that opens the contact form.
export function StudioClock({ onTalk }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(id)
  }, [])

  const day = now.toLocaleDateString(undefined, { weekday: 'short' })
  const date = now.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="clock">
      <div className="clock__time">
        <p className="clock__day">
          {day} <span>{date}</span>
        </p>
        <p className="clock__now">
          <time dateTime={now.toISOString()}>{time}</time>
        </p>
      </div>
      <button type="button" className="clock__status" aria-haspopup="dialog" onClick={onTalk}>
        <span className="clock__dot" aria-hidden="true" />
        <span className="clock__label">
          <strong>Available for projects</strong>
          <br />
          Tell us what you need
        </span>
        <ArrowRight className="clock__arrow" size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}
