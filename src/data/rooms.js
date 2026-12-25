// The six rooms on the floor. Everything about a room lives here:
// job names, profile details for the room's card, icon and light color.
// Names, skills and tools come from each member's own portfolio.
//
// Layout: two rows of three rooms, with a corridor running between them.
//   back row  (z < 0): 01 02 03
//   front row (z > 0): 04 05 06
//
// `light` is the color the room's lights glow with. It stays a neutral
// placeholder until the glowing lights are added.

export const ROOM_W = 7 // room width along x
export const ROOM_D = 5 // room depth along z
export const CORRIDOR = 3 // corridor width between the two rows

const col = (i) => (i - 1) * ROOM_W // -7, 0, 7
const BACK_Z = -(CORRIDOR / 2 + ROOM_D / 2) // -4
const FRONT_Z = CORRIDOR / 2 + ROOM_D / 2 // 4

// Each member's color: their mascot and the icon on their card.
export const TEAM = { ronnel: '#4C8DF0', kurt: '#35B87A', ricardo: '#F59E2E', alyssa: '#A97BF5' }

export const ROOMS = [
  {
    id: 'technical-lead',
    number: '01',
    name: 'Ronnel Suan',
    role: 'Technical Lead',
    blurb: 'Architecture, code reviews and the systems everything else runs on.',
    skills: ['Solution architecture', 'Backend and APIs', 'AI and LLM integration', 'Cloud and CI/CD', 'Mentoring'],
    tools: ['NestJS', 'PostgreSQL', 'LangGraph', 'AWS', 'Docker'],
    portfolio: 'https://rsu.exe.svnts.xyz/',
    icon: 'Cpu',
    furniture: 'senior',
    color: TEAM.ronnel,
    position: [col(0), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'full-stack-engineer-a',
    number: '02',
    name: 'Kurt Duane Alagar',
    role: 'Full Stack Software Engineer',
    blurb: 'From database schema to the last pixel of the interface.',
    skills: ['Backend', 'Frontend', 'Databases', 'Code review'],
    tools: ['Laravel', 'NestJS', 'Vue', 'SvelteKit', 'MySQL'],
    portfolio: 'https://www.kurtduane.dev/',
    icon: 'Layers',
    furniture: 'fullstackA',
    color: TEAM.kurt,
    position: [col(1), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'cloud-engineer',
    number: '03',
    name: 'Ricardo De Guzman Jr.',
    role: 'Full Stack and Cloud Engineer',
    blurb: 'Builds features, hunts down bugs and keeps everything up at 3am.',
    skills: ['Full-stack development', 'Debugging', 'Infrastructure as code', 'CI/CD', 'Linux administration'],
    tools: ['AWS', 'Terraform', 'Docker', 'NestJS', 'SvelteKit'],
    portfolio: 'https://ric.svnts.xyz/',
    icon: 'Cloud',
    furniture: 'cloud',
    color: TEAM.ricardo,
    position: [col(2), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'planning',
    number: '04',
    name: null, // a shared room, not one person's: the card shows the room's name
    role: 'Planning Room',
    blurb: 'Where the whole team plans each project: what to build, in which order, and how.',
    skills: ['Scope', 'Architecture', 'Roadmaps', 'Priorities', 'Risk'],
    tools: [],
    portfolio: null, // the card leaves the button out
    icon: 'SquareKanban',
    furniture: 'pm',
    position: [col(0), 0, FRONT_Z],
    light: '#DDE3EC',
  },
  {
    id: 'services',
    number: '05',
    role: 'Services Room',
    // this room isn't one person's: it shows a card for each service instead
    services: [
      { name: 'Web apps', text: 'Web products designed, built and tested from database to interface.', icon: 'AppWindow' },
      { name: 'Cloud & DevOps', text: 'Infrastructure, deployment pipelines and monitoring.', icon: 'Cloud' },
      { name: 'UI/UX design', text: 'Research, user flows and interfaces people enjoy using.', icon: 'PenTool' },
      { name: 'Project delivery', text: 'Clear plans and priorities, from first brief to launch.', icon: 'SquareKanban' },
      { name: 'Consulting', text: 'Technical advice before you commit to a build.', icon: 'MessagesSquare' },
    ],
    furniture: 'services',
    position: [col(1), 0, FRONT_Z],
    light: '#DDE3EC',
  },
  {
    id: 'ui-ux-designer',
    number: '06',
    name: 'Alyssa Comia',
    role: 'UI/UX Designer',
    blurb: 'Research, flows and interfaces people enjoy using.',
    skills: ['Product and interaction design', 'UX research', 'Design systems', 'Prototyping'],
    tools: ['Figma', 'FigJam', 'Adobe CC', 'Claude'],
    portfolio: 'https://ascdesigns.svnts.xyz/',
    icon: 'PenTool',
    furniture: 'designer',
    color: TEAM.alyssa,
    position: [col(2), 0, FRONT_Z],
    light: '#DDE3EC',
  },
]
