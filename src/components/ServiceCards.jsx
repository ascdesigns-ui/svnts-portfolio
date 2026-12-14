import { AppWindow, Cloud, MessagesSquare, PenTool, SquareKanban, X } from 'lucide-react'

const ICONS = { AppWindow, Cloud, PenTool, SquareKanban, MessagesSquare }

// The Services room's version of the profile card: the same panel as the other
// rooms, holding one card per service.
// ProfileCard handles focus and Escape, and passes its ref in.
export function ServiceCards({ room, cardRef, onClose }) {
  return (
    <section ref={cardRef} className="profile" tabIndex={-1} aria-labelledby="services-title">
      <header className="services__head">
        <h2 id="services-title" className="services__title">
          What we offer
        </h2>
        <button type="button" className="icon-btn" aria-label="Close services" onClick={onClose}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <ul className="services__list">
        {room.services.map(({ name, text, icon }) => {
          const Icon = ICONS[icon]
          return (
            <li key={name} className="service">
              <span className="service__icon" aria-hidden="true">
                <Icon size={20} strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="service__name">{name}</h3>
                <p className="service__text">{text}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
