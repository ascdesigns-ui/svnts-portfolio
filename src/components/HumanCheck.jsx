import { useEffect, useRef } from 'react'

export const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let script
function loadTurnstile() {
  script ??= new Promise((resolve, reject) => {
    const el = Object.assign(document.createElement('script'), { src: SRC, async: true })
    el.onload = () => resolve(window.turnstile)
    el.onerror = () => {
      script = undefined // let the next try load it again
      reject(new Error('Turnstile did not load'))
    }
    document.head.append(el)
  })
  return script
}

// Cloudflare Turnstile: checks that a person is sending the form. It stays
// invisible unless it needs a click, and loads only once the form is open.
// A token works for one send; change this component's key to get a new one.
export function HumanCheck({ onToken }) {
  const box = useRef(null)

  useEffect(() => {
    let id
    let gone = false
    loadTurnstile()
      .then((turnstile) => {
        if (gone) return
        id = turnstile.render(box.current, {
          sitekey: SITE_KEY,
          theme: 'dark',
          appearance: 'interaction-only',
          callback: onToken,
          'expired-callback': () => onToken(''),
        })
      })
      .catch(console.error)
    return () => {
      gone = true
      onToken('')
      if (id) window.turnstile.remove(id)
    }
  }, [onToken])

  return <div ref={box} />
}
