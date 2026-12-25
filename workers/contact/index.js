import { EmailMessage } from 'cloudflare:email'

// Receives the contact forms and emails them. Nothing is stored.
// Answers fetch() with JSON, and a plain HTML form with a redirect back to it.
// It is also the shared inbox: mail to contact@svnts.xyz goes to the whole team.
//
// Secrets: TEAM (addresses, comma separated), CONTACT_TO (Ric's own inbox),
// ALYSSA (Alyssa's own inbox) and TURNSTILE_SECRET. Every address must be verified in Cloudflare Email Routing.

const FROM = 'contact@svnts.xyz' // also the shared inbox, see email() below

// Only these sites may send. The name goes in the subject line, and `to` is the
// secret that holds the inboxes. With `shared`, Reply goes to the visitor and to
// the shared inbox, so the whole team sees who has answered.
const SITES = {
  'https://svnts.xyz': { name: 'SVNTS', to: 'TEAM', shared: true },
  'https://ascdesigns-ui.github.io': { name: 'SVNTS', to: 'TEAM', shared: true },
  'https://ric.svnts.xyz': { name: 'Ric portfolio', to: 'CONTACT_TO' },
  'https://ascdesigns.svnts.xyz': { name: 'ascdesign', to: 'ALYSSA' },
}

const LIMITS = { name: 100, email: 200, company: 150, topics: 200, message: 5000 }

const oneLine = (s) => s.replace(/\s+/g, ' ').trim()

function base64(text) {
  let bytes = ''
  for (const b of new TextEncoder().encode(text)) bytes += String.fromCharCode(b)
  return btoa(bytes)
}

// Returns the cleaned fields, or null when something is missing or too long.
export function clean(data) {
  const out = {}
  for (const [key, max] of Object.entries(LIMITS)) {
    const value = data[key] ?? ''
    if (typeof value !== 'string' || value.length > max) return null
    out[key] = key === 'message' ? value.trim() : oneLine(value)
  }
  const emailOk = /^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[^\s@<>,;:"()]+$/.test(out.email)
  return out.name && emailOk && out.message.length >= 10 && !data.website ? out : null
}

// Everything a visitor typed is either base64 or checked by clean(), so it
// can't add headers of its own.
export function compose({ name: site, shared }, v, to) {
  const details = [
    `Name: ${v.name}`,
    `Email: ${v.email}`,
    v.company && `Company: ${v.company}`,
    v.topics && `Topics: ${v.topics}`,
  ]
  const text = `${details.filter(Boolean).join('\n')}\n\n${v.message}\n`
  // mail headers allow 75 characters per encoded word, so keep the name short
  const subject = [...`${site}: ${v.name}`].slice(0, 14 + site.length).join('')
  return [
    `From: ${site} contact form <${FROM}>`,
    `To: <${to}>`,
    `Reply-To: <${v.email}>${shared ? `, <${FROM}>` : ''}`,
    `Subject: =?utf-8?B?${base64(subject)}?=`,
    `Message-ID: <${crypto.randomUUID()}@svnts.xyz>`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64(text).replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n')
}

// Runs `send` for every inbox. One that isn't verified yet fails alone, so this
// only throws when nobody got the message.
async function toAll(list, send) {
  const results = await Promise.allSettled(list.split(',').map((to) => send(to.trim())))
  const failed = results.filter((r) => r.status === 'rejected')
  if (failed.length) console.warn(`${failed.length} of ${results.length} inboxes failed:`, String(failed[0].reason))
  if (failed.length === results.length) throw new Error('No inbox accepted the message')
}

// Asks Turnstile whether a person sent this, from the site it claims to be.
async function isHuman(token, request, env) {
  if (typeof token !== 'string' || !token) return false
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({
      secret: env.TURNSTILE_SECRET,
      response: token,
      remoteip: request.headers.get('CF-Connecting-IP') ?? '',
    }),
  })
  const { success, hostname } = await res.json()
  return success && hostname === new URL(request.headers.get('Origin')).hostname
}

async function handle(request, env, site) {
  if (request.method !== 'POST') return 405
  if (Number(request.headers.get('Content-Length')) > 20_000) return 413
  const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? '' })
  if (!success) return 429
  let data
  let values
  try {
    const json = request.headers.get('Content-Type')?.includes('application/json')
    data = json ? await request.json() : Object.fromEntries(await request.formData())
    values = clean(data)
  } catch {
    return 400
  }
  if (!values) return 400
  try {
    if (!(await isHuman(data['cf-turnstile-response'], request, env))) return 403
    await toAll(env[site.to], (to) => env.EMAIL.send(new EmailMessage(FROM, to, compose(site, values, to))))
    return 200
  } catch (error) {
    console.error('contact', error)
    return 502
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const site = Object.hasOwn(SITES, origin ?? '') && SITES[origin]
    if (!site) return new Response('Forbidden', { status: 403 })

    const headers = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })

    const status = await handle(request, env, site)
    if (request.headers.get('Accept')?.includes('text/html')) {
      return Response.redirect(`${origin}/#${status === 200 ? 'message-sent' : 'message-failed'}`, 303)
    }
    return Response.json({ ok: status === 200 }, { status, headers })
  },

  async email(message, env) {
    await toAll(env.TEAM, (to) => message.forward(to))
  },
}
