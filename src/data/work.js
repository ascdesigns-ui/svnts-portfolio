// Products our members have worked on, from their own portfolios. They were made
// in the members' own jobs, not by SVNTS, and the page says so: keep it that way.
const RONNEL = 'https://rsu.exe.svnts.xyz/'
const ALYSSA = 'https://ascdesigns.svnts.xyz/#work'
const KURT = { part: 'Full-stack development', name: 'Kurt Duane Alagar', url: 'https://www.kurtduane.dev/#work' }
const RICARDO = { part: 'Planning, full-stack and cloud', name: 'Ricardo De Guzman Jr.', url: 'https://ric.svnts.xyz/#work' }

export const WORK = [
  {
    title: 'PLUX',
    text: 'A digital asset wallet platform moving from custodial infrastructure to MPC wallets.',
    credits: [
      { part: 'Planning and lead backend', name: 'Ronnel Suan', url: `${RONNEL}#plux` },
      RICARDO,
      { part: 'Design', name: 'Alyssa Comia', url: ALYSSA },
    ],
  },
  {
    title: 'AI Task Management',
    text: 'A workforce platform where AI agents weigh team workload and estimate tasks.',
    credits: [
      { part: 'Planning and lead backend', name: 'Ronnel Suan', url: `${RONNEL}#ai-task` },
      RICARDO,
      KURT,
      { part: 'Design', name: 'Alyssa Comia', url: ALYSSA },
    ],
  },
  {
    title: 'Digi-job',
    text: 'A talent platform that takes professionals from resume to signed contract.',
    credits: [
      { part: 'Planning and lead backend', name: 'Ronnel Suan', url: `${RONNEL}#digi-job` },
      RICARDO,
      KURT,
      { part: 'Design', name: 'Alyssa Comia', url: ALYSSA },
    ],
  },
]
