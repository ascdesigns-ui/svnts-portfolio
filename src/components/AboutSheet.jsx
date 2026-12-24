import { useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { WORK } from '../data/work'

const WHY = ['One accountable team', 'Senior-led delivery', 'Built to last', 'Clear communication']

const PROCESS = [
  { title: 'Discovery', text: 'We map your goals, users and constraints, and review what already exists.' },
  { title: 'Proposal', text: 'You get a clear scope, timeline and cost estimate before any work begins.' },
  { title: 'Design', text: 'Wireframes and a clickable prototype, tested and signed off before build.' },
  { title: 'Build', text: 'Development in short sprints, with a working demo at the end of each one.' },
  { title: 'Launch & support', text: 'We deploy, monitor and stay on to maintain and improve the product.' },
]

const pad = (n) => String(n).padStart(2, '0')

// The About page. The blueprint and the 3D logomark stay fixed behind it
// (see LogoMark), and the text scrolls past in columns either side of the
// mark, so nothing ever sits on top of it on wide screens.
export function AboutSheet() {
  const headingRef = useRef(null)

  // Land screen reader and keyboard users at the start of the new content.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <article className="about" aria-labelledby="about-title">
      {/* ---- hero banner ---- */}
      <header className="about__hero">
        <div className="about__col about__col--left">
          <p className="sheet__tag">A-01 &middot; About the studio</p>
          <h2 id="about-title" className="about__title" ref={headingRef} tabIndex={-1}>
            One team, from first brief to launch.
          </h2>
        </div>
        <div className="about__col about__col--right">
          <p className="about__lede">
            SVNTS is a product studio of five specialists: a technical lead, a full-stack engineer, a
            cloud engineer, a project manager and a UI/UX designer.
          </p>
          <p className="about__lede about__lede--soft">
            We plan, design, build and run web products for companies that want one accountable team from start to
            finish.
          </p>
        </div>
        <p className="about__scroll" aria-hidden="true">
          Scroll
          <ChevronDown size={16} strokeWidth={1.75} />
        </p>
      </header>

      {/* ---- why clients choose us ---- */}
      <section className="about__section" aria-labelledby="why-title">
        <h3 id="why-title" className="about__heading about__heading--center">
          <span className="sheet__tag">A-02</span>
          Why clients choose SVNTS
        </h3>
        <ul className="why">
          {WHY.map((title) => (
            <li key={title} className="why__item">
              <h4 className="why__title">{title}</h4>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- work ---- */}
      <section className="about__section" aria-labelledby="work-title">
        <h3 id="work-title" className="about__heading">
          <span className="sheet__tag">A-03</span>
          What our people have worked on
          <span className="about__note">Products from our members&rsquo; own careers, before and outside SVNTS.</span>
        </h3>
        <ul className="process">
          {WORK.map((w, i) => (
            <li key={w.title} className={`process__step ${i % 2 ? 'is-right' : 'is-left'}`} style={{ '--row': i + 1 }}>
              <div>
                <h4 className="process__title">{w.title}</h4>
                <p className="process__text">{w.text}</p>
                <p className="process__text work__credits">
                  {w.credits.map((c) => (
                    <a key={c.part} href={c.url} target="_blank" rel="noopener noreferrer">
                      {c.part}: {c.name}
                      <span className="visually-hidden">, opens in a new tab</span>
                    </a>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- process ---- */}
      <section className="about__section" aria-labelledby="process-title">
        <h3 id="process-title" className="about__heading">
          <span className="sheet__tag">A-04</span>
          How a project runs
        </h3>
        <ol className="process">
          {PROCESS.map((p, i) => (
            <li
              key={p.title}
              className={`process__step ${i % 2 ? 'is-right' : 'is-left'}`}
              style={{ '--row': i + 1 }}
            >
              <span className="process__num" aria-hidden="true">
                {pad(i + 1)}
              </span>
              <div>
                <h4 className="process__title">{p.title}</h4>
                <p className="process__text">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </article>
  )
}
