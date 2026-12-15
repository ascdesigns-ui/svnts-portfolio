// The six rooms on the floor. Everything about a room lives here:
// job names, profile details for the room's card, icon and light color.
// The intros, skills and tools are placeholder
// until the real team details are in.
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

export const ROOMS = [
  {
    id: 'technical-lead',
    number: '01',
    role: 'Technical Lead',
    blurb: 'Architecture, code reviews and the systems everything else runs on.',
    skills: ['System design', 'Code review', 'Performance', 'Mentoring', 'API design'],
    tools: ['TypeScript', 'Go', 'PostgreSQL', 'Redis', 'GitHub Actions'],
    portfolio: 'https://ascdesigns-ui.github.io/ronnel-suan/',
    icon: 'Cpu',
    furniture: 'senior',
    position: [col(0), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'full-stack-engineer-a',
    number: '02',
    role: 'Full Stack Software Engineer',
    blurb: 'From database schema to the last pixel of the interface.',
    skills: ['Frontend', 'Backend', 'Data modeling', 'Testing'],
    tools: ['React', 'Node.js', 'PostgreSQL', 'Prisma', 'Vitest'],
    portfolio: 'https://kurtduane.dev/',
    icon: 'Layers',
    furniture: 'fullstackA',
    position: [col(1), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'cloud-engineer',
    number: '03',
    role: 'Cloud Engineer',
    blurb: 'Infrastructure, pipelines and keeping everything up at 3am.',
    skills: ['Infrastructure as code', 'CI/CD', 'Monitoring', 'Security', 'Cost control'],
    tools: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'Grafana'],
    portfolio: 'https://ric.svnts.xyz/',
    icon: 'Cloud',
    furniture: 'cloud',
    position: [col(2), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'project-manager',
    number: '04',
    role: 'Project Manager',
    blurb: 'Plans, priorities and getting the right thing shipped on time.',
    skills: ['Planning', 'Roadmaps', 'Stakeholders', 'Agile delivery', 'Risk'],
    tools: ['Jira', 'Linear', 'Notion', 'Confluence', 'Figma'],
    portfolio: null, // no site yet: the card leaves the button out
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
    role: 'UI/UX Designer',
    blurb: 'Research, flows and interfaces people enjoy using.',
    skills: ['User research', 'Interaction design', 'Design systems', 'Prototyping', 'Accessibility'],
    tools: ['Figma', 'FigJam', 'Maze', 'Framer', 'Adobe CC'],
    portfolio: 'https://ascdesigns-ui.github.io/portfolio/#top',
    icon: 'PenTool',
    furniture: 'designer',
    position: [col(2), 0, FRONT_Z],
    light: '#DDE3EC',
  },
]
