import { useEffect, useRef } from 'react'
import { ToolIcon } from './ToolIcon'
import { ServiceCards } from './ServiceCards'
import { Cloud, Cpu, Globe, Layers, Mail, PenTool, SquareKanban, X } from 'lucide-react'

const ICONS = { Cpu, Layers, Cloud, SquareKanban, PenTool }

// The card for whoever works in the selected room. Only shown once a room
// is picked; Escape or the close button dismisses it.
export function ProfileCard({ room, onClose }) {
  const cardRef = useRef(null)

  // Move focus into the card when it opens, so keyboard and screen reader
  // users land on it; Escape closes it.
  useEffect(() => {
    if (!room) return
    cardRef.current?.focus({ preventScroll: true })
    // On phones and tablets the card sits below the floor plan: scroll the plan
    // to the top, so the lit room stays in view with the card under it.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.querySelector('.hero__scene')?.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })
    }
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [room, onClose])

  if (!room) return null
  if (room.services) return <ServiceCards room={room} cardRef={cardRef} onClose={onClose} />
  const Icon = ICONS[room.icon]

  return (
    <article
      key={room.id}
      ref={cardRef}
      className="profile"
      tabIndex={-1}
      aria-labelledby="profile-name"
    >
      <header className="profile__head">
        <div className="profile__avatar" aria-hidden="true">
          <Icon size={24} strokeWidth={1.75} />
        </div>
        <h2 id="profile-name" className="profile__name">
          {room.role}
        </h2>
        <button type="button" className="icon-btn profile__close" aria-label="Close profile" onClick={onClose}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <p className="profile__bio">{room.blurb}</p>

      <section className="profile__group" aria-labelledby="profile-skills">
        <h3 id="profile-skills" className="profile__label">
          Skills
        </h3>
        <ul className="chips">
          {room.skills.map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
        </ul>
      </section>

      <section className="profile__group" aria-labelledby="profile-tools">
        <h3 id="profile-tools" className="profile__label">
          Tools
        </h3>
        <ul className="chips">
          {room.tools.map((t) => (
            <li key={t} className="chip chip--tool">
              <ToolIcon name={t} />
              {t}
            </li>
          ))}
        </ul>
      </section>

      <footer className="profile__actions">
        <a className="icon-btn icon-btn--lg" href={`mailto:${room.links.email}`} aria-label={`Email: ${room.role}`}>
          <Mail size={17} strokeWidth={1.75} aria-hidden="true" />
        </a>
        <a className="icon-btn icon-btn--lg" href={room.links.portfolio} aria-label={`Portfolio: ${room.role}`}>
          <Globe size={17} strokeWidth={1.75} aria-hidden="true" />
        </a>
      </footer>
    </article>
  )
}
