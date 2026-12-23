export const GITHUB = 'cjw21332'
export const EMAIL = 'waletcharlesjames3@gmail.com'
export const PHONE = '0994-713-7570'
export const FACEBOOK = 'https://www.facebook.com/its.charles.james'
export const CV = '/Walet_Charles_James_CV.pdf'
export const SITE = 'https://cjwalet.is-a.dev'

export const codeUrl = (p: Project) => `https://github.com/${GITHUB}/${p.repo}${p.commit ? `/tree/${p.commit}` : ''}`

export type Project = {
  name: string
  repo: string
  /** Set while the version shown here is not on the default branch yet. A commit, so the link outlives the branch. */
  commit?: string
  /** Month of the first commit on GitHub (YYYY-MM). Sorted newest first. */
  started: string
  platform: string
  /** One or two short sentences for the counter. */
  line: string
  summary: string
  stack: string[]
  /** Address under /work/, folder in public/shots, and key in cases.json. */
  slug: string
  source: string
}

// Order = first upload to GitHub, newest first (verified against each repo's first commit).
export const projects: Project[] = [
  {
    name: 'PhysiqueQuest',
    repo: 'PhysiqueQuest',
    commit: '446a427e6f8231746ccf42258f4c0bf00e94822c',
    slug: 'physiquequest',
    line: 'Log sets, estimate the macros in a photographed meal, and ask an assistant that runs on a self-hosted model.',
    source: 'from version 6.1.0, sample data',
    started: '2026-09',
    platform: 'Web + Android/iOS via Expo',
    summary:
      'Mobile-first fitness app: a workout coach with experimental camera rep counting, a nutrition scanner and daily food log, quests, and an in-app assistant that runs on a self-hosted open-weight model instead of a paid AI API.',
    stack: ['Next.js', 'NestJS', 'MongoDB Atlas', 'Expo', 'Ollama', 'TypeScript'],
  },
  {
    name: 'Tri-Stone Construction',
    repo: 'Tristone',
    slug: 'tristone',
    line: 'One admin app for a construction business: projects, receipts, crew days, payroll and materials. The public website sits next to it.',
    source: 'from the repo, sample data',
    started: '2025-10',
    platform: 'Web',
    summary:
      'Admin suite and public website for a construction company: projects and daily site progress, costs and receipts, crew and payroll, materials inventory, and reports. Website inquiries land in a Flask API.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'Flask', 'MongoDB'],
  },
  {
    name: 'UPC Deparo Church',
    repo: 'upcdeparochurch',
    slug: 'upc',
    line: 'Visitors fill in one form. Staff search, edit and export every registration to Excel or PDF.',
    source: 'local run, sample data',
    started: '2025-06',
    platform: 'Web',
    summary:
      'Registration system for a church: one validated visitor form with baptism date and prayer request, and an admin dashboard to filter, edit and delete submissions and export them to Excel or PDF.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Flask', 'MongoDB', 'ExcelJS', 'jsPDF'],
  },
  {
    name: 'Choosedae',
    repo: 'Choosedae---full-system',
    slug: 'choosedae',
    line: 'Online ordering for a soft-serve shop. Build a sundae in four steps and watch the price change as you go.',
    source: 'from the repo, sample data',
    started: '2025-05',
    platform: 'Web',
    summary:
      'Online ordering for a soft-serve shop in Cadena de Amor, Quezon City: menu, a four-step build-a-sundae with live pricing, delivery or pickup checkout, and receipts. Staff manage orders, products, stock and promo codes.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'Chart.js', 'Flask', 'JWT', 'MongoDB'],
  },
  {
    name: 'QCU Library Management System',
    repo: 'Library-Management-System',
    slug: 'library',
    line: 'Students borrow, renew and reserve study rooms. Librarians run circulation from the same system.',
    source: 'local run, demo data',
    started: '2025-04',
    platform: 'Web',
    summary:
      'Student library portal for Quezon City University: catalog search, borrow, renew and return with 14-day loans, a study-room booking timeline, and a librarian console with circulation and live figures.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'PHP 8', 'MySQL'],
  },
  {
    name: 'LOOK',
    repo: 'Look',
    slug: 'look',
    line: 'A job and events board for university students, with a separate side where companies post roles and review applicants.',
    source: 'local run, sample data',
    started: '2024-12',
    platform: 'Web',
    summary:
      'Job and events portal for QCU students: browse jobs and tech events, apply with a résumé and track the application. Companies post jobs, describe their culture and review applicants.',
    stack: ['PHP 8', 'MySQL', 'JavaScript', 'CSS'],
  },
  {
    name: 'Kai-Vegan POS',
    repo: 'kaivegan',
    slug: 'kaivegan',
    line: 'A till for a plant-based food stall. Tap the photos, take cash, print an 80 mm receipt.',
    source: 'from the repo, sample data',
    started: '2024-11',
    platform: 'Web, phone and tablet',
    summary:
      'Point of sale for a plant-based food stall: photo menu, dine-in or take-out, cash with live change, 80 mm receipt printing and daily sales. A rewrite of the original VB.NET Windows Forms system.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'Express', 'MySQL'],
  },
  {
    name: 'Cafe POS',
    repo: 'cafepos',
    commit: '5f566c66cbeb2f084e22ab193daadb65c5bee7ab',
    slug: 'cafepos',
    line: 'A café till that applies Senior and PWD discounts before VAT, with a manager screen for stock and prices.',
    source: 'local run, demo data',
    started: '2024-11',
    platform: 'Web',
    summary:
      'Café point of sale: a cashier register with Senior/PWD discount and VAT math, cash, e-wallet or card checkout and printable receipts, plus a manager screen for stock, prices and restocking.',
    stack: ['PHP', 'MariaDB', 'JavaScript', 'CSS'],
  },
]

export const experience = {
  role: 'IT Technician (Intern)',
  org: 'Concentrix',
  site: 'SM Megamall',
  period: '15 Sep to 5 Nov 2026',
  summary: 'IT Operations intern who kept workstations running, resolved hardware and software issues, and handled computer deployments.',
  duties: [
    'Troubleshot and resolved internal hardware and software issues for end users',
    'Reimaged system units to restore or refresh workstation configurations',
    'Installed and configured applications on company computers for IT support requests',
    'Diagnosed and repaired desktop and laptop hardware within IT Operations',
  ],
}

export const skills: { group: string; items: string[] }[] = [
  { group: 'Frontend', items: ['React', 'TypeScript', 'Next.js', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'Zustand', 'JavaScript', 'HTML & CSS', 'Bootstrap'] },
  { group: 'Backend', items: ['Node.js', 'NestJS', 'Express', 'Flask', 'PHP 8', 'REST APIs', 'JWT'] },
  { group: 'Data', items: ['MySQL', 'MariaDB', 'MongoDB', 'PostgreSQL', 'Supabase', 'Prisma'] },
  { group: 'Mobile', items: ['Expo'] },
  { group: 'Tools', items: ['Git & GitHub', 'Vercel', 'AWS Amplify', 'Postman', 'XAMPP', 'Ollama'] },
]

/** `image` names two files in public/certificates: the full picture, and a 246 by 186 one ending in -small for the list. */
export type Cert = { title: string; note: string; issuer: string; date: string; file: string; image: string }
const aws = 'AWS Training and Certification'
export const certs: Cert[] = [
  { title: 'Foundations of Prompt Engineering', note: 'Course', issuer: aws, date: '1 Jul 2025', file: 'Foundations of Prompt Engineering cert.pdf', image: 'prompt-engineering' },
  { title: 'Practice question set: AWS Machine Learning Engineer Associate', note: 'Exam practice', issuer: aws, date: '1 Jul 2025', file: 'Machine Learning Engineering.pdf', image: 'ml-engineer-practice' },
  { title: 'Exam prep: AWS Developer Associate', note: 'Overview course', issuer: aws, date: '2 Jul 2025', file: 'Certified Developer - Associate.pdf', image: 'developer-prep' },
  { title: 'Introduction to Generative AI: Art of the Possible', note: 'Course', issuer: aws, date: '2 Jul 2025', file: 'Introduction to Generative AI - Art of the Possible.pdf', image: 'generative-ai' },
  { title: 'AWS Amplify Getting Started', note: 'Course', issuer: aws, date: '2 Jul 2025', file: 'AWS Amplify Getting Started.pdf', image: 'amplify' },
  { title: 'Amazon Q Developer Getting Started', note: 'Course', issuer: aws, date: '2 Jul 2025', file: 'Amazon Q Developer Getting Started.pdf', image: 'q-developer' },
  { title: 'Getting Started with Amazon Location Service', note: 'Course', issuer: aws, date: '2 Jul 2025', file: 'Getting Started with Amazon Location Service.pdf', image: 'location-service' },
  { title: 'Fundamentals of Research and Capstone Writing', note: 'Webinar', issuer: 'National College of Business and Arts, Fairview', date: '12 Apr 2026', file: 'Fundamentals of Research and Capstone Writing.pdf', image: 'capstone-writing' },
  { title: 'CyberSafety Seminar', note: 'Seminar', issuer: 'Quezon City University with Rotary Club of QC MediaTech and Maralabs', date: '7 Mar 2025', file: 'CyberSafety Seminar.pdf', image: 'cybersafety' },
]

export const education = [
  {
    school: 'Quezon City University',
    degree: 'Bachelor of Science in Information Technology',
    period: '4th year, graduating 2027',
    notes: ['Focus on software development, web technologies and database management.'],
  },
  {
    school: 'San Francisco High School',
    degree: 'Senior High School, STEM strand (2021 to 2023), and Junior High School (2017 to 2021)',
    period: '2017 to 2023',
    notes: ['With Honors, Grades 11 and 12', 'Leadership Awardee, Grade 12', 'Math Quiz Bee Overall Champion, Grade 10', 'With Honors, Grade 10'],
  },
]
