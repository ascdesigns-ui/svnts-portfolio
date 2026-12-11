// The six rooms on the floor. Everything about a room lives here:
// names, profile details for the room's card, icon and light color.
// Everything under a person (name, location, skills, tools, links) is
// placeholder until the real team details are in.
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
    id: 'senior-software-engineer',
    number: '01',
    role: 'Senior Software Engineer',
    person: 'Team member 01',
    blurb: 'Placeholder: architecture, code reviews and the systems everything else runs on.',
    location: 'City, Country',
    experience: '8+ years',
    skills: ['System design', 'Code review', 'Performance', 'Mentoring', 'API design'],
    tools: ['TypeScript', 'Go', 'PostgreSQL', 'Redis', 'GitHub Actions'],
    links: { email: 'member01@example.com', portfolio: '#' },
    icon: 'Cpu',
    furniture: 'senior',
    position: [col(0), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'full-stack-engineer-a',
    number: '02',
    role: 'Full Stack Software Engineer',
    person: 'Team member 02',
    blurb: 'Placeholder: from database schema to the last pixel of the interface.',
    location: 'City, Country',
    experience: '5 years',
    skills: ['Frontend', 'Backend', 'Data modeling', 'Testing'],
    tools: ['React', 'Node.js', 'PostgreSQL', 'Prisma', 'Vitest'],
    links: { email: 'member02@example.com', portfolio: '#' },
    icon: 'Layers',
    furniture: 'fullstackA',
    position: [col(1), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'cloud-engineer',
    number: '03',
    role: 'Cloud Engineer',
    person: 'Team member 03',
    blurb: 'Placeholder: infrastructure, pipelines and keeping everything up at 3am.',
    location: 'City, Country',
    experience: '6 years',
    skills: ['Infrastructure as code', 'CI/CD', 'Monitoring', 'Security', 'Cost control'],
    tools: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'Grafana'],
    links: { email: 'member03@example.com', portfolio: '#' },
    icon: 'Cloud',
    furniture: 'cloud',
    position: [col(2), 0, BACK_Z],
    light: '#DDE3EC',
  },
  {
    id: 'project-manager',
    number: '04',
    role: 'Project Manager',
    person: 'Team member 04',
    blurb: 'Placeholder: plans, priorities and getting the right thing shipped on time.',
    location: 'City, Country',
    experience: '7 years',
    skills: ['Planning', 'Roadmaps', 'Stakeholders', 'Agile delivery', 'Risk'],
    tools: ['Jira', 'Linear', 'Notion', 'Confluence', 'Figma'],
    links: { email: 'member04@example.com', portfolio: '#' },
    icon: 'SquareKanban',
    furniture: 'pm',
    position: [col(0), 0, FRONT_Z],
    light: '#DDE3EC',
  },
  {
    id: 'services',
    number: '05',
    role: 'Services Room',
    person: 'Services',
    blurb: 'Placeholder: where we sit down with clients, talk through the project and plan the work together.',
    location: 'Client lounge',
    // labels for the two lists on the card, since this room isn't one person's
    labels: { skills: 'What we offer', tools: 'How we work' },
    skills: ['Web apps', 'Cloud & DevOps', 'UI/UX design', 'Project delivery', 'Consulting'],
    tools: ['Discovery call', 'Proposal', 'Design', 'Build', 'Launch & support'],
    links: { email: 'hello@example.com', portfolio: '#' },
    icon: 'Handshake',
    furniture: 'services',
    position: [col(1), 0, FRONT_Z],
    light: '#DDE3EC',
  },
  {
    id: 'ui-ux-designer',
    number: '06',
    role: 'UI/UX Designer',
    person: 'Team member 06',
    blurb: 'Placeholder: research, flows and interfaces people enjoy using.',
    location: 'City, Country',
    experience: '5 years',
    skills: ['User research', 'Interaction design', 'Design systems', 'Prototyping', 'Accessibility'],
    tools: ['Figma', 'FigJam', 'Maze', 'Framer', 'Adobe CC'],
    links: { email: 'member06@example.com', portfolio: '#' },
    icon: 'PenTool',
    furniture: 'designer',
    position: [col(2), 0, FRONT_Z],
    light: '#DDE3EC',
  },
]
