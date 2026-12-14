export const GITHUB = 'cjw21332'
export const EMAIL = 'waletcharlesjames3@gmail.com'
export const PHONE = '0994-713-7570'
export const FACEBOOK = 'https://www.facebook.com/its.charles.james'
export const CV = '/Walet_Charles_James_CV.pdf'

export type Project = {
  name: string
  repo: string
  /** Month of the first commit on GitHub (YYYY-MM). Sorted newest first. */
  started: string
  platform: string
  summary: string
  stack: string[]
  /** Folder in public/shots with manifest.json; source says where the screens came from. */
  shots: string
  source: string
}

// Order = first upload to GitHub, newest first (verified against each repo's first commit).
export const projects: Project[] = [
  {
    name: 'PhysiqueQuest',
    repo: 'PhysiqueQuest',
    shots: 'physiquequest',
    source: 'from its UI test runs',
    started: '2026-09',
    platform: 'Web + Android/iOS via Expo',
    summary:
      'Mobile-first fitness app: a workout coach with camera form checks, a nutrition scanner and daily food log, quests, and an in-app assistant that runs on a self-hosted open-weight model instead of a paid AI API.',
    stack: ['Next.js', 'NestJS', 'MongoDB Atlas', 'Expo', 'Ollama', 'TypeScript'],
  },
  {
    name: 'Tri-Stone Construction',
    repo: 'Tristone',
    shots: 'tristone',
    source: 'from the repo docs',
    started: '2025-10',
    platform: 'Web',
    summary:
      'Admin suite and public website for a construction company: projects and daily site progress, costs and receipts, crew and payroll, materials inventory, and reports. Website inquiries land in a Flask API.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'Flask', 'MongoDB'],
  },
  {
    name: 'UPC De Paro Church',
    repo: 'upcdeparochurch',
    shots: 'upc',
    source: 'local run, sample data',
    started: '2025-06',
    platform: 'Web',
    summary:
      'Registration system for a parish: validated attendee and baptism forms, prayer requests, and an admin dashboard to filter, edit and delete submissions and export them to Excel or PDF.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Flask', 'MongoDB', 'ExcelJS', 'jsPDF'],
  },
  {
    name: 'Choosedae',
    repo: 'Choosedae---full-system',
    shots: 'choosedae',
    source: 'from the repo docs',
    started: '2025-05',
    platform: 'Web',
    summary:
      'Online ordering for a soft-serve shop in Cadena de Amor, Quezon City: menu, a four-step build-a-sundae with live pricing, delivery or pickup checkout, and receipts. Staff manage orders, products, stock and promo codes.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'Chart.js', 'Flask', 'JWT', 'MongoDB'],
  },
  {
    name: 'QCU Library Management System',
    repo: 'Library-Management-System',
    shots: 'library',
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
    shots: 'look',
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
    shots: 'kaivegan',
    source: 'from the repo docs',
    started: '2024-11',
    platform: 'Web, phone and tablet',
    summary:
      'Point of sale for a plant-based food stall: photo menu, dine-in or take-out, cash with live change, 80 mm receipt printing and daily sales. A rewrite of the original VB.NET Windows Forms system.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'Express', 'MySQL'],
  },
  {
    name: 'Cafe POS',
    repo: 'cafepos',
    shots: 'cafepos',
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
  period: 'Sept 15, 2026 – Nov 5, 2026',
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

export type Cert = { title: string; issuer: string; date: string; file: string }
export const certs: Cert[] = [
  { title: 'Foundations of Prompt Engineering', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'Foundations of Prompt Engineering cert.pdf' },
  { title: 'AWS ML Engineer – Associate (MLA-C01) Prep', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'Machine Learning Engineering.pdf' },
  { title: 'Intro to Generative AI: Art of the Possible', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'Introduction to Generative AI - Art of the Possible.pdf' },
  { title: 'AWS Amplify – Getting Started', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'AWS Amplify Getting Started.pdf' },
  { title: 'Amazon Q Developer – Getting Started', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'Amazon Q Developer Getting Started.pdf' },
  { title: 'Amazon Location Service – Getting Started', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'Getting Started with Amazon Location Service.pdf' },
  { title: 'AWS Developer – Associate (DVA-C02) Prep', issuer: 'AWS Training & Certification', date: 'Jul 2025', file: 'Certified Developer - Associate.pdf' },
  { title: 'Fundamentals of Research & Capstone Writing', issuer: 'Quezon City University', date: 'Academic', file: 'Fundamentals of Research and Capstone Writing.pdf' },
  { title: 'CyberSafety Seminar', issuer: 'Quezon City University', date: 'Academic', file: 'CyberSafety Seminar.pdf' },
]

export const education = [
  {
    school: 'Quezon City University',
    degree: 'Bachelor of Science in Information Technology',
    period: '4th year · expected 2027',
    notes: ['Focus on software development, web technologies and database management.'],
  },
  {
    school: 'San Francisco High School',
    degree: 'Senior High School, STEM strand (2021–2023) · Junior High School (2017–2021)',
    period: '2017 – 2023',
    notes: ['With Honors, Grades 11 and 12', 'Leadership Awardee, Grade 12', 'Math Quiz Bee Overall Champion, Grade 10', 'With Honors, Grade 10'],
  },
]
