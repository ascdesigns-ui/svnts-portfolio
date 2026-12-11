import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'

// Menu for phones and tablets, where the inline nav links don't fit.
// A disclosure: the button toggles a panel under the header. Escape, a
// click outside, or picking a link closes it.
export function MobileMenu({ links }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const rootRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false)
    // close if the screen grows past the breakpoint while it's open
    const mq = window.matchMedia('(min-width: 1024px)')
    const onWide = () => mq.matches && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    mq.addEventListener('change', onWide)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
      mq.removeEventListener('change', onWide)
    }
  }, [open])

  return (
    <div className="mmenu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn mmenu__toggle"
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={20} strokeWidth={2} aria-hidden="true" /> : <Menu size={20} strokeWidth={2} aria-hidden="true" />}
      </button>

      <nav id={id} className="mmenu__panel" aria-label="Main" hidden={!open}>
        <ul className="mmenu__links">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                aria-current={l.current ? 'page' : undefined}
                onClick={(e) => {
                  setOpen(false)
                  l.onClick?.(e)
                }}
              >
                {l.label}
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
