import { useEffect, useRef } from 'react'
import { ToolIcon } from './ToolIcon'
import { ArrowRight, BriefcaseBusiness, Cloud, Cpu, Globe, Handshake, Layers, Mail, MapPin, PenTool, SquareKanban, X } from 'lucide-react'

const ICONS = { Cpu, Layers, Cloud, SquareKanban, PenTool, Handshake }

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

// The card for whoever works in the selected room. Only shown once a room
// is picked; Escape or the close button dismisses it.
export function ProfileCard({ room, onClose }) {
  const cardRef = useRef(null)

  // Move focus into the card when it opens, so keyboard and screen reader
  // users land on it; Escape closes it.
  useEffect(() => {
    if (!room) return
    cardRef.current?.focus({ preventScroll: true })
    // On phones and tablets the card sits below the floor plan, so bring it into view.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      cardRef.current?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
    }
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [room, onClose])

  if (!room) return null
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
          {initials(room.person)}
          <span className="profile__badge">
            <Icon size={14} strokeWidth={2} />
          </span>
        </div>
        <div className="profile__id">
          <h2 id="profile-name" className="profile__name">
            {room.person}
          </h2>
          <p className="profile__role">{room.role}</p>
        </div>
        <button type="button" className="icon-btn profile__close" aria-label="Close profile" onClick={onClose}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <ul className="profile__meta">
        <li>
          <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
          {room.location}
        </li>
        {room.experience && (
          <li>
            <BriefcaseBusiness size={15} strokeWidth={1.75} aria-hidden="true" />
            {room.experience} experience
          </li>
        )}
      </ul>

      <p className="profile__bio">{room.blurb}</p>

      <section className="profile__group" aria-labelledby="profile-skills">
        <h3 id="profile-skills" className="profile__label">
          {room.labels?.skills ?? 'Skills'}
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
          {room.labels?.tools ?? 'Tools'}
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
        {/* only the Services room has a room to step into; people's cards just link out */}
        {room.id === 'services' && (
          <a className="btn btn--primary btn--sm" href={`#${room.id}`}>
            Enter room <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </a>
        )}
        <a className="icon-btn icon-btn--lg" href={`mailto:${room.links.email}`} aria-label={`Email ${room.person}`}>
          <Mail size={17} strokeWidth={1.75} aria-hidden="true" />
        </a>
        <a className="icon-btn icon-btn--lg" href={room.links.portfolio} aria-label={`${room.person}'s portfolio`}>
          <Globe size={17} strokeWidth={1.75} aria-hidden="true" />
        </a>
      </footer>
    </article>
  )
}
