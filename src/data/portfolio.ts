// Edit all site content here.

export type ProjectLink = { label: string; url: string };

export type Project = {
  title: string;
  subtitle?: string;
  /** One-line problem statement. */
  problem: string;
  /** "What I built" — 2–3 short bullets, based only on the real repo. */
  built: string[];
  tags: string[];
  /** Honest status label. */
  status: string;
  /** Exact repository URL. Leave it out until the real link exists. */
  repoUrl?: string;
  /** Real screenshot in public/shots (1440 x 900, .webp). Projects with one show as large cards; keep them first. */
  shot?: string;
  /** The project's own colour, used behind its screenshot. Grey if left out. */
  tint?: string;
  /** Extra links shown inside the card (other repos, live demos). */
  links?: ProjectLink[];
};

const projects: Project[] = [
  {
    title: "Jiraiya Bot Monitor",
    subtitle: "Mechanic shop management · Admin panel",
    problem: "A mechanic shop tracked services, kits and invoices by hand across Discord messages.",
    built: [
      "Discord bot that reads service, kit and invoice messages — including screenshots via OCR",
      "Logs entries to Google Sheets with kit/service pricing",
      "Web admin dashboard with a login portal and role-based access control",
    ],
    tags: ["Python", "Discord.py", "OCR", "Google Sheets API", "Flask", "Render"],
    status: "Deployed (Render)",
    repoUrl: "https://github.com/Amulpappu/jiraiya-bot-monitor",
    shot: "/shots/jiraiya.webp",
    tint: "#8f63ff",
  },
  {
    title: "Hakemate",
    subtitle: "AI teammate finder for hackathons",
    problem:
      "Students miss hackathons because they can't find teammates with the right skills and free time.",
    built: [
      "Team DNA engine in Postgres that scores each teammate out of 100 and explains why",
      "Google sign-in, team invites, team chat and a task board on Supabase with row-level security",
      "College search over ~70,000 Indian institutions and skill suggestions from a student's GitHub repos",
    ],
    tags: ["React", "Vite", "Node.js", "Express", "Supabase", "PostgreSQL", "Vercel"],
    status: "Live on Vercel",
    repoUrl: "https://github.com/Amulpappu/hakemate",
    shot: "/shots/hakemate.webp",
    tint: "#ff7b1c",
    links: [{ label: "Live", url: "https://hakemate.vercel.app" }],
  },
  {
    title: "NoteNinja",
    subtitle: "Campus notes hub and smart timetable",
    problem:
      "Juniors lose seniors' notes in WhatsApp groups and miss classes and deadlines kept in different places.",
    built: [
      "One dashboard: seniors share notes, papers and tips; moderators approve before they show as Verified",
      "Smart timetable with clash checks, assignment deadlines and reminders sent only once",
      "Every rule enforced in Postgres functions on Supabase, with Google/GitHub sign-in; 27/27 server tests pass",
    ],
    tags: ["JavaScript", "HTML", "CSS", "Supabase", "PostgreSQL", "Vercel"],
    status: "Live on Vercel · Team Lead",
    repoUrl: "https://github.com/Amulpappu/God-Promo-Raale",
    shot: "/shots/noteninja.webp",
    tint: "#2f8bff",
    links: [{ label: "Live", url: "https://noteninja-alpha.vercel.app" }],
  },
  {
    title: "SkillPath AI",
    subtitle: "Multi-agent learning paths · PromptWars × RTC",
    problem:
      "Learning platforms give everyone the same courses, whatever skills they already have or career they want.",
    built: [
      "Five Gemini agents (Skill Analyst, Career Matcher, Learning Planner, Assessment Agent, AI Mentor) with a live hand-off log",
      "Weighted career-match score and a week-by-week roadmap that adds revision steps after a failed quiz or rebuilds on a goal change",
      "465 levelled quiz questions, rule-engine fallback when the AI is down, and 37 automated tests",
    ],
    tags: ["Next.js", "TypeScript", "Gemini API", "Tailwind", "Zod", "Vitest", "Vercel"],
    status: "Live on Vercel · 95.99/100 AI evaluation",
    repoUrl: "https://github.com/Amulpappu/skillpath-ai",
    shot: "/shots/skillpath.webp",
    tint: "#23b566",
    links: [{ label: "Live", url: "https://skillpath-ai-green.vercel.app" }],
  },
  {
    title: "MediSync AI",
    subtitle: "Medicine stock planning for hospitals",
    problem:
      "One hospital runs out of a medicine while another has it sitting unused, close to its expiry date.",
    built: [
      "Predicts the date each medicine will run out",
      "Finds stock that will expire before it is used",
      "Suggests which facility should send it, and what to order",
    ],
    tags: ["Next.js", "TypeScript", "React", "Gemini API", "Zod", "Vitest", "Vercel"],
    status: "Live on Vercel · sample data",
    repoUrl: "https://github.com/Amulpappu/medisync-ai",
    shot: "/shots/medisync.webp",
    tint: "#17b3c9",
    links: [{ label: "Live", url: "https://medisync-ai-kappa.vercel.app" }],
  },
  {
    title: "QueueLess AI",
    subtitle: "Order-ahead for the campus café",
    problem: "Students lose their break standing in the café queue.",
    built: [
      "Order from the phone after scanning the café's changing QR code",
      "The kitchen sees only paid orders, oldest first",
      "Forecasts what to cook before the next rush",
    ],
    tags: ["Next.js", "TypeScript", "Tailwind", "Supabase", "Zod", "Vercel"],
    status: "Live on Vercel · demo mode",
    repoUrl: "https://github.com/Amulpappu/queueless-ai",
    shot: "/shots/queueless.webp",
    tint: "#ffab2e",
    links: [{ label: "Live", url: "https://queueless-ai-wine.vercel.app" }],
  },
  {
    title: "AgriGuard",
    problem: "Indian farmers lack quick access to crop disease screening.",
    built: ["AI crop disease detection", "Crop health monitoring for farmers"],
    tags: ["Next.js", "FastAPI", "Supabase", "Tailwind", "AI/ML"],
    status: "Prototype · in development",
    repoUrl: "https://github.com/Amulpappu/AgriGuard",
    shot: "/shots/agriguard.webp",
    tint: "#5fb838",
    links: [{ label: "Live", url: "https://agriguard-two-phi.vercel.app" }],
  },
  {
    title: "ResQMesh",
    subtitle: "Offline disaster SOS network · Techspire Social Hackathon",
    problem:
      "When towers and internet fail in a disaster, trapped people can't call for help and rescue teams can't see who needs them first.",
    built: [
      "SOS API that runs offline on a laptop at the rescue HQ with SQLite and syncs to a cloud copy over HTTPS when internet returns; Prisma also supports PostgreSQL, MySQL and SQL Server",
      "Live command dashboard, mesh-node health and rescue-team app over Socket.IO, with automatic priority for trapped and medical alerts",
      "Security: per-SOS device tokens, hashed node API keys, JWT roles, strict Zod validation, anonymised drone device IDs; 9 automated tests",
    ],
    tags: [
      "TypeScript",
      "Node.js",
      "Express",
      "Prisma",
      "SQLite",
      "PostgreSQL",
      "Socket.IO",
      "Zod",
      "Vitest",
    ],
    status: "Working prototype · runs offline",
    // The ResQMesh repo is private. Add repoUrl back when it is public.
    tint: "#ff2f9e",
  },
  {
    title: "Manjummel",
    problem: "Discord servers juggle many single-purpose bots.",
    built: [
      "Music player with button controls",
      "Welcome cards, invite tracker and server stats",
      "Moderation with audit logs",
    ],
    tags: ["Python", "discord.py", "Pillow"],
    status: "Working bot",
    repoUrl: "https://github.com/Amulpappu/Manjummel",
    tint: "#16b8d4",
  },
  {
    title: "Hackathon Hunters Bot",
    problem: "Students miss Tamil Nadu and online hackathons scattered across different sites.",
    built: [
      "Checks Unstop, Devpost, Devfolio and Knowafest three times a day",
      "Posts new hackathons to Discord and skips repeats and closed ones",
    ],
    tags: ["Python", "GitHub Actions", "Discord webhooks"],
    status: "Running on GitHub Actions",
    repoUrl: "https://github.com/Amulpappu/hackathon-hunters-bot",
    tint: "#5865f2",
  },
  {
    title: "SpendWise",
    problem: "Tracking bank and UPI spending without giving up privacy.",
    built: [
      "Android expense tracker with on-device privacy",
      "Live Google Sheets sync",
      "Bank-statement generator",
    ],
    tags: ["Kotlin", "Android", "Firebase Auth"],
    status: "Android app (APK)",
    // The SpendWise repo is private. Add repoUrl back when it is public.
    tint: "#12c79f",
  },
  {
    title: "Moonlight ML Workshop",
    problem: "Showing how machine learning works in real time, in the browser.",
    built: [
      "Webcam/mic ML apps trained with Google Teachable Machine",
      "Separate image, audio and pose recognition projects",
    ],
    tags: ["ml5.js", "p5.js", "JavaScript"],
    status: "Workshop projects",
    tint: "#a56bff",
    links: [
      { label: "Image", url: "https://github.com/Amulpappu/MoonLight-Machine-Learning-Workshop" },
      {
        label: "Audio",
        url: "https://github.com/Amulpappu/MoonLight-Machine-Learning-Workshop-Audio-",
      },
      {
        label: "Pose",
        url: "https://github.com/Amulpappu/MoonLight-Machine-Learning-Workshop-Pose-",
      },
    ],
  },
  {
    title: "Gamer Portfolio",
    problem: "A personal site that feels like a game, not a résumé.",
    built: ["Gaming-themed portfolio with a terminal intro", "Live Discord/Steam status"],
    tags: ["HTML", "CSS", "JavaScript"],
    status: "Single-page site",
    repoUrl: "https://github.com/Amulpappu/Designer",
    tint: "#ff3d4a",
  },
];

/**
 * Icon for each skill, from public/icons. `mono` icons are one colour and follow the theme.
 * A skill that isn't listed here still shows, with its name only.
 */
export const skillIcons: Record<string, { file: string; mono?: boolean }> = {
  "Discord.py": { file: "discord" },
  "discord.py": { file: "discord" },
  "Gemini API": { file: "gemini" },
  Kotlin: { file: "kotlin" },
  "Firebase Auth": { file: "firebase" },
  Python: { file: "python" },
  TypeScript: { file: "typescript" },
  JavaScript: { file: "javascript" },
  React: { file: "react" },
  "Next.js": { file: "nextjs", mono: true },
  Vite: { file: "vite" },
  Tailwind: { file: "tailwind" },
  "Node.js": { file: "nodejs" },
  Express: { file: "express", mono: true },
  FastAPI: { file: "fastapi" },
  Flask: { file: "flask", mono: true },
  HTML: { file: "html" },
  CSS: { file: "css" },
  "ml5.js": { file: "neural-net", mono: true },
  "Teachable Machine": { file: "camera-learn", mono: true },
  OCR: { file: "ocr", mono: true },
  "Discord bots (discord.py)": { file: "discord" },
  "Google Sheets API": { file: "google-sheets" },
  PostgreSQL: { file: "postgresql" },
  SQLite: { file: "sqlite" },
  Prisma: { file: "prisma", mono: true },
  "Socket.IO": { file: "socket-io", mono: true },
  Firebase: { file: "firebase" },
  Supabase: { file: "supabase" },
  Docker: { file: "docker" },
  Vercel: { file: "vercel", mono: true },
  Render: { file: "render", mono: true },
  Oracle: { file: "oracle" },
  "Microsoft Excel": { file: "excel" },
  "Google Sheets": { file: "google-sheets" },
  Spreadsheets: { file: "spreadsheet", mono: true },
  Blender: { file: "blender" },
  "After Effects": { file: "after-effects" },
  Runway: { file: "runway", mono: true },
  ChatGPT: { file: "chatgpt", mono: true },
  Claude: { file: "claude" },
  Gemini: { file: "gemini" },
  Antigravity: { file: "antigravity" },
  "Google AI Studio": { file: "ai-studio", mono: true },
  Lovable: { file: "lovable" },
  Ollama: { file: "ollama", mono: true },
  "Cyber Security (student)": { file: "shield", mono: true },
};

export const site = {
  name: "Lohith K",
  monogram: "LK",
  headline: "Building secure, useful things with code & AI.",
  subline:
    "First-year B.E. CSE (Cyber Security) student at Rathinam Technical Campus. I build Discord bots, admin dashboards, AI tools and full-stack apps.",
  status: "Available for internships & hackathons",
  /** Link to your résumé PDF. Leave empty to hide the Résumé button. */
  resumeUrl: "/Lohith_K_Resume.pdf",
  facts: [
    // Counts itself from the projects list above, so it stays right when you add a project.
    { label: "Projects", value: `${projects.length} projects on GitHub` },
    { label: "Currently", value: "B.E. CSE (Cyber Security), Year 1" },
    { label: "Based in", value: "Coimbatore, India. Open to internships and remote work" },
  ],
  about:
    "I'm a first-year Cyber Security student in Coimbatore who likes turning ideas into shipped software — from Discord automation and admin dashboards to Android apps and AI tools. I'm interested in security, AI and building things people actually use.",
  education: [
    {
      title: "B.E. CSE (Cyber Security)",
      place: "Rathinam Technical Campus, Coimbatore",
      period: "2026 – present · Semester 1",
    },
    {
      title: "Class 12 — Computer Science group, Tamil Nadu State Board",
      place: "Srividyalayam Matric Hr. Sec. School, Madurai",
      period: "Completed 2026",
    },
  ],
  projects,
  skills: [
    { group: "Software development", items: ["Python", "TypeScript", "JavaScript", "Kotlin"] },
    {
      group: "Web",
      items: [
        "React",
        "Next.js",
        "Vite",
        "Tailwind",
        "Node.js",
        "Express",
        "FastAPI",
        "Flask",
        "HTML",
        "CSS",
      ],
    },
    {
      group: "AI & automation",
      items: [
        "ml5.js",
        "Teachable Machine",
        "OCR",
        "Discord bots (discord.py)",
        "Google Sheets API",
      ],
    },
    {
      group: "AI tools",
      items: [
        "ChatGPT",
        "Claude",
        "Gemini",
        "Antigravity",
        "Google AI Studio",
        "Lovable",
        "Ollama",
        "Runway",
      ],
    },
    {
      group: "Data & cloud",
      items: [
        "PostgreSQL",
        "SQLite",
        "Prisma",
        "Socket.IO",
        "Firebase",
        "Supabase",
        "Docker",
        "Vercel",
        "Render",
        "Oracle",
      ],
    },
    { group: "Productivity", items: ["Microsoft Excel", "Google Sheets", "Spreadsheets"] },
    { group: "Creative tools", items: ["Blender", "After Effects"] },
    { group: "Focus area", items: ["Cyber Security (student)"] },
  ],
  achievements: [
    {
      title: "PromptWars × Rathinam Technical Campus (Google for Developers · Hack2skill)",
      detail: "SkillPath AI · solo · AI evaluation 95.99/100",
      status: "Top 10 of 572",
    },
    {
      title: "Seva First Innovation Challenge (SFIC)",
      detail: "AgriGuard",
      status: "Under review",
    },
    {
      title: "Vishwakarma Awards 2026–27",
      detail: "CurrentGuard AI · Sustainable Energy · Smart Grids",
      status: "Reached Level 2",
    },
    {
      title: "IT HAPPENS @ RAALE #14 (Rathinam Centre of Excellence)",
      detail: "NoteNinja · Team Lead · both challenges in one dashboard",
      status: "Under review",
    },
    {
      title: "International Hackathon 5.0 (ACE TeamUp Challenge)",
      detail: "Hakemate · Domain 4, AI & Student Collaboration",
      status: "Participated (24-hour hackathon)",
    },
  ],
  links: {
    github: "https://github.com/Amulpappu",
    linkedin: "https://www.linkedin.com/in/lohith-k-b1331a3a8",
    /** Your email. Leave empty to hide the email link. */
    email: "lohithgamer12@gmail.com",
  },
};
