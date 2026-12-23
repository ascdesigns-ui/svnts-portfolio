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

The form sends a JSON POST to `VITE_CONTACT_ENDPOINT`. Copy `.env.example` to `.env`, fill it in,
then build. Until it is set, the form tells visitors that the message did not send.

## Where things are

- `src/data/rooms.js`: the rooms, people, skills, tools and links
- `src/components/`: the normal page parts (cards, contact form, About)
- `src/scene/`: the 3D building

## Keeping the 3D scene fast

- **Pacer** decides when to draw. The scene rests when nothing moves, so a new animation must wake it.
- **StaticBatch** merges everything that stays still. Put moving things in a group with `userData={MOVES}`.
- **surface()** in `materials.js` shares plain materials. Use it instead of a new `<meshStandardMaterial>`.
- **Lamps** is one small set of real lights, lent to whichever rooms are lit.
- **Canvas** lists the three.js classes the JSX uses. Add a class there before using its tag.
