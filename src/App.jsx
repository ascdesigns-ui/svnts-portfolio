import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { MousePointerClick } from 'lucide-react'
import { ROOMS } from './data/rooms'
import { StudioClock } from './components/StudioClock'
import { ContactModal } from './components/ContactModal'
import { AboutSheet } from './components/AboutSheet'
import { MobileMenu } from './components/MobileMenu'
import { SceneLoading } from './components/SceneLoading'

// three.js is large, so the 3D scene loads after the text is on screen.
const Scene = lazy(() => import('./scene/Scene'))
const LogoOverlay = lazy(() => import('./scene/LogoOverlay'))
// The profile card (with its tool logos) only shows after a room is clicked,
// so it loads separately; it's fetched in the background once the 3D scene is up.
const loadProfileCard = () => import('./components/ProfileCard')
const ProfileCard = lazy(() => loadProfileCard().then((m) => ({ default: m.ProfileCard })))
const noop = () => {}

function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

// Which view the hero shows, kept in the URL hash so About can be linked
// to directly and the browser's back button works.
const viewFromHash = () => (window.location.hash === '#about' ? 'about' : 'rooms')
function useView() {
  const [view, setView] = useState(viewFromHash)
  useEffect(() => {
    const onPop = () => setView(viewFromHash())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const go = useCallback((next) => {
    if (next === viewFromHash()) return setView(next)
    history.pushState(null, '', next === 'about' ? '#about' : '#rooms')
    setView(next)
    window.scrollTo(0, 0)
  }, [])
  return [view, go]
}

export default function App() {
  const [hovered, setHovered] = useState(null)
  const [selected, setSelected] = useState(null)
  const [talkOpen, setTalkOpen] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  // wait two frames after the 3D canvas is created, so its first frame is drawn
  const onSceneReady = useCallback(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setSceneReady(true)))
    loadProfileCard()
  }, [])
  const [view, go] = useView()
  const about = view === 'about'
  const still = useReducedMotion()
  const selectedRoom = ROOMS.find((r) => r.id === selected) ?? null

  // Closing the card hands keyboard focus back to that room's button, so
  // keyboard users don't lose their place.
  const closeCard = useCallback(() => {
    const id = selected
    const focusInCard = document.activeElement?.closest?.('.profile')
    setSelected(null)
    if (focusInCard && id) document.getElementById(`room-key-${id}`)?.focus()
  }, [selected])

  const openView = (next) => (e) => {
    e.preventDefault()
    if (next === 'about') {
      setSelected(null)
      setHovered(null)
    }
    go(next)
  }

  const navLinks = [
    { href: '#rooms', label: 'Rooms', current: !about, onClick: openView('rooms') },
    { href: '#about', label: 'About', current: about, onClick: openView('about') },
  ]

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="nav">
        {/* a real page load of the site's start page: the studio loads again from
            the floor-plan loading screen and opens on Rooms with no card open */}
        <a className="nav__logo" href={import.meta.env.BASE_URL} aria-label="SVNTS home">
          <img src={`${import.meta.env.BASE_URL}brand/logo-dark.svg`} alt="SVNTS" width="436" height="115" />
        </a>
        <nav aria-label="Main">
          <ul className="nav__links">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} aria-current={l.current ? 'page' : undefined} onClick={l.onClick}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className="btn btn--ghost btn--sm nav__cta"
          aria-haspopup="dialog"
          onClick={() => setTalkOpen(true)}
        >
          Let&rsquo;s talk
        </button>
        <MobileMenu links={navLinks} />
      </header>

      <main id="main">
        <section className={`hero ${about ? 'hero--about' : ''}`} id="rooms" aria-labelledby="hero-title">
          <div
            className={`hero__scene ${sceneReady ? 'is-ready' : ''}`}
            role="img"
            aria-label="3D floor plan of the SVNTS studio: six rooms on either side of a corridor, four for the team, one for planning and one for client meetings."
          >
            <SceneLoading done={sceneReady} />
            <Suspense fallback={null}>
              <Scene
                hovered={hovered}
                selected={selected}
                onHover={about ? noop : setHovered}
                onSelect={about ? noop : setSelected}
                still={still}
                about={about}
                onReady={onSceneReady}
              />
            </Suspense>
            {/* dark, softly blurred edges around the scene */}
            <div className="vignette" aria-hidden="true">
              <div className="vignette__blur" />
              <div className="vignette__shade" />
            </div>
          </div>

          <div className="hero__copy">
            {/* steps aside for the About text and an open room, but stays for screen readers */}
            <div className={about || selected ? 'visually-hidden' : 'hero__intro'}>
              <h1 id="hero-title" className="hero__title">
                <span className="visually-hidden">SVNTS: </span>We design, build and run web products.
              </h1>
              {!about && !selected && (
                <button type="button" className="btn btn--primary" aria-haspopup="dialog" onClick={() => setTalkOpen(true)}>
                  Start a project
                </button>
              )}
            </div>
            {!about && <StudioClock onTalk={() => setTalkOpen(true)} />}
          </div>

          {/* the 3D logomark, fixed in the middle of the screen behind the text */}
          {about && (
            <Suspense fallback={null}>
              <LogoOverlay still={still} />
            </Suspense>
          )}
          {about && <AboutSheet />}

          {!about && (
            <>
              {/* Keyboard and screen reader way into the rooms. Visually hidden: when a
                  button has focus, its room lights up and shows its label instead. */}
              <ul className="visually-hidden" aria-label="Rooms">
                {ROOMS.map((room) => (
                  <li key={room.id}>
                    <button
                      type="button"
                      id={`room-key-${room.id}`}
                      aria-pressed={selected === room.id}
                      onFocus={() => setHovered(room.id)}
                      onBlur={() => setHovered(null)}
                      onClick={() => setSelected(selected === room.id ? null : room.id)}
                    >
                      {room.role}
                    </button>
                  </li>
                ))}
              </ul>

              <Suspense fallback={null}>
                <ProfileCard room={selectedRoom} onClose={closeCard} />
              </Suspense>

              <p className={`hero__hint ${selected ? 'hero__hint--off' : ''}`} aria-hidden="true">
                <MousePointerClick size={16} strokeWidth={1.75} />
                <span className="hint-click">Click a room to see details</span>
                <span className="hint-tap">Tap a room to see details</span>
              </p>
            </>
          )}
        </section>
      </main>

      <ContactModal open={talkOpen} onClose={() => setTalkOpen(false)} />
    </>
  )
}
