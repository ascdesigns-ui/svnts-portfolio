# SVNTS studio site

A 3D floor plan of the studio: each room introduces one team member. Built with React, Vite and
three.js (through react-three-fiber).

## Run it

```sh
npm install
npm run dev      # local site with live reload
npm run verify   # lint and build, the same checks as CI
npm run deploy   # build and publish to GitHub Pages (force-pushes the gh-pages branch)
```

## Contact form

The form posts to a small Cloudflare Worker, `workers/contact`, which checks for spam with Turnstile,
emails the message to the whole team and stores nothing. Mail sent to contact@svnts.xyz reaches the
same people. The addresses are a secret on the Worker, and its two files explain how to change them.
The public settings are in `.env.production`; `npm run dev` has none, so test messages never reach
the team.

## Where things are

- `src/data/rooms.js`: the rooms, people, skills, tools and links
- `src/data/work.js`: the products on the About page
- `src/components/`: the normal page parts (cards, contact form, About)
- `src/scene/`: the 3D building
- `workers/contact/`: sends the contact form as email

## Keeping the 3D scene fast

- **Pacer** decides when to draw. The scene rests when nothing moves, so a new animation must wake it.
- **StaticBatch** merges everything that stays still. Put moving things in a group with `userData={MOVES}`.
- **surface()** in `materials.js` shares plain materials. Use it instead of a new `<meshStandardMaterial>`.
- **Lamps** is one small set of real lights, lent to whichever rooms are lit.
- **Canvas** lists the three.js classes the JSX uses. Add a class there before using its tag.
