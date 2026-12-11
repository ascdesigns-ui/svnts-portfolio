// Scene colors: deep navy-charcoal, kept dark so lit areas stand out.
// Scene colors. Kept in one place so the 3D scene matches the CSS tokens
// in src/styles.css. Room glow colors live in src/data/rooms.js.

export const SCENE = {
  bg: '#0F1218',
  slab: '#0C0F15',
  slabEdge: '#1A202B',
  corridor: '#121722',
  floor: '#181E29',
  wall: '#202736',
  wallTop: '#3A4458',
  glass: '#5D6E88',

  // floor trim along the base of the walls (a shade, not a light)
  trim: '#262E3D',
  trimHover: '#3A4458',
  trimSelected: '#7A2E33',

  // blueprint linework around the building
  blueprint: '#7FA2D8',

  // corridor pendant lights
  fixture: '#1B2029',
  ceilingLight: '#FFF2DE', // warm white
  roomLight: '#FFC47E', // warmer, for the room pendants

  // furniture
  deskTop: '#4B5468',
  frame: '#252C39',
  chair: '#1C222D',
  device: '#07090D',
  rack: '#11151C',
  paper: '#7E889A',
  plant: '#3E5E4E',
  pot: '#3D4556',
  sofa: '#2A3140',
  sofaCushion: '#333B4C',
  lampShade: '#B8AE9C',
  screenOff: '#0A0D12', // switched-off screen, a touch lighter than the bezel
  screenOn: '#2DD4BF', // teal glow when the room is hovered or selected
  mat: '#141922',
  matEdge: '#262E3D',

  // brand accents (from the SVNTS logo)
  accent: '#EE5355',
  accentAlt: '#F9D744',
}
