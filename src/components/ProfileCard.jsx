import { useEffect, useRef } from 'react'
import { ToolIcon } from './ToolIcon'
import { ServiceCards } from './ServiceCards'
import { ArrowUpRight, Cloud, Cpu, Layers, PenTool, SquareKanban, X } from 'lucide-react'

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
        <div className="profile__avatar" style={{ color: room.color }} aria-hidden="true">
          <Icon size={24} strokeWidth={1.75} />
        </div>
        <div className="profile__who">
          <h2 id="profile-name" className="profile__name">
            {room.name ?? room.role}
          </h2>
          {room.name && <p className="profile__role">{room.role}</p>}
        </div>
        <button type="button" className="icon-btn profile__close" aria-label="Close profile" onClick={onClose}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <p className="profile__bio">{room.blurb}</p>

      <section className="profile__group" aria-labelledby="profile-skills">
        <h3 id="profile-skills" className="profile__label">
          {room.name ? 'Skills' : 'What we decide here'}
        </h3>
        <ul className="chips">
          {room.skills.map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
        </ul>
      </section>

      {room.tools.length > 0 && <section className="profile__group" aria-labelledby="profile-tools">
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
      </section>}

      {room.portfolio && (
        <footer className="profile__actions">
          <a className="btn btn--primary" href={room.portfolio} target="_blank" rel="noopener noreferrer">
            View portfolio
            <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
            <span className="visually-hidden">of {room.name}, opens in a new tab</span>
          </a>
        </footer>
      )}
    </article>
  )
}
