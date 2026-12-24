// Links come from .env (see .env.example) and are baked in at build time.
const env = import.meta.env;
const github = env.VITE_GITHUB_URL.replace(/\/$/, '');
const gh = github + '/';

export const LINKS = {
  github,
  linkedin: env.VITE_LINKEDIN_URL,
  openvsx: env.VITE_OPENVSX_URL,
  marketplace: env.VITE_MARKETPLACE_URL,
  resume: env.VITE_RESUME_URL, // a Google Drive file link to the PDF; empty hides the résumé buttons
};

export const HERO = {
  name: 'Rajan Kumar',
  line: 'Full-stack developer and Solution Analyst at Argusoft.',
};

export const INTRO =
  'I build web apps, AI tools and the small extensions that make coding easier. When something real breaks, a blender or a build, I like being the one who fixes it.';

export const WORK = {
  intro: 'What I built, and what got better because of it.',
  roles: [
    {
      title: 'Solution Analyst',
      when: 'Jul 2025 to now',
      text: 'Built a multi-agent AI dashboard builder, then made it fast.',
      nums: [
        ['about ', 50, '%', 'less manual analysis'],
        ['', 80, '%', 'lower load latency'],
        ['', 40, '%', 'faster chart rendering'],
      ],
    },
    {
      title: 'Programmer Analyst',
      when: 'Jul 2023 to Jun 2025',
      text: 'Built a healthcare platform with a live three-way chat, and moved it to TypeScript.',
      nums: [
        ['', 12, '+', 'modules shipped'],
        ['', 35, '%+', 'fewer repeat API calls, with RTK Query'],
      ],
    },
  ],
  skills: [
    'TypeScript', 'JavaScript', 'SQL', 'React', 'Redux Toolkit + RTK Query', 'Tailwind CSS', 'ECharts',
    'Node.js + Express', 'REST + GraphQL', 'WebSockets', 'Prisma', 'PostgreSQL', 'Redis', 'DynamoDB',
    'AWS (EC2, Lambda)', 'Docker', 'Multi-agent LLM apps', 'GitLab',
  ],
};

export const PROJECTS = [
  {
    id: 'sonare',
    name: 'Sonare',
    kind: 'Flagship · Music player',
    tag: 'A music player for Android, Linux, Windows and the web.',
    stack: ['React 19', 'Vite', 'Neutralino', 'React Native', 'Express 5', 'TypeScript', 'PostgreSQL', 'Redis'],
    points: [
      'Streams music with no ads or tracking, and plays your own files too.',
      'Offline downloads, account sync, synced lyrics and self-updates.',
      'An Express 5 API with PostgreSQL and Redis, in front of a private Piped backend running on spare Android phones. If one fails, a standby phone takes over, then the PC.',
      'It grew out of my first playlist downloaders.',
    ],
    links: [
      { label: env.VITE_SONARE_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''), href: env.VITE_SONARE_URL },
      { label: 'GitHub', href: gh + 'sonare' },
    ],
    // shot: the whole picture, in the case study. cover: the part of it that hangs on the line
    shot: '/images/projects/linux-nowplaying-1440.webp',
    alt: 'Sonare desktop app playing a song, with album art and synced lyrics',
    shot2: '/images/projects/android-nowplaying-720.webp',
    alt2: 'Sonare on Android, now playing screen',
    cover: { src: '/images/projects/linux-nowplaying-1440.webp', w: 1440, h: 900 },
    short: 'A music player for Android, Linux, Windows and the web. No ads, no tracking, offline downloads and synced lyrics.',
    hook: 'Its backend runs on spare Android phones. If one fails, a standby phone takes over, then the PC.',
    study: {
      role: 'Solo: design, apps, API and infrastructure',
      platforms: 'Android, Linux, Windows, web',
      problem: [
        'I wanted one player that streams without ads or tracking, plays my own files, and works the same on my phone and my PC. Nothing did all three.',
        'It grew out of my first playlist downloaders, which only solved the download half.',
      ],
      built: [
        ['Four apps, one codebase', 'React 19 on the web, Neutralino on the desktop, React Native on Android.'],
        ['Offline first', 'Downloads, account sync, synced lyrics and self-updates.'],
        ['An API that stays up', 'Express 5 with PostgreSQL and Redis, in front of a private Piped backend.'],
        ['Your files too', 'Local music plays alongside streams in the same library.'],
      ],
    },
  },
  {
    id: 'taskhub',
    name: 'Task Hub',
    kind: 'VS Code extension',
    tag: 'Every command your project can run, one click away.',
    stack: ['TypeScript', 'VS Code API'],
    points: [
      'Finds npm, pnpm, yarn and bun scripts, plus Makefile, justfile, Docker Compose, Gradle and more.',
      'One click to run, stop or restart, with live status.',
      'Opens dev-server links and runs commands in ordered groups.',
    ],
    links: [
      { label: 'GitHub', href: gh + 'task-hub' },
      { label: 'Open VSX', href: LINKS.openvsx.replace('/namespace/', '/extension/') + '/task-hub' },
    ],
    shot: '/images/projects/taskhub-hero.webp',
    alt: 'Task Hub sidebar in VS Code listing project scripts with run buttons',
    cover: { src: '/images/projects/taskhub-sidebar.webp', w: 374, h: 736, tall: true },
  },
  {
    id: 'wherewasi',
    name: 'Where Was I?',
    kind: 'VS Code extension',
    tag: 'See what changed in the last commit, right in the editor.',
    stack: ['TypeScript', 'VS Code API', 'Git'],
    points: [
      'Highlights the lines changed in the latest commit with soft gradients.',
      'Colour presets and a filter by author.',
      'Turn it on or off any time with Ctrl+Alt+W.',
    ],
    links: [{ label: 'GitHub', href: gh + 'Git-Commit-Code-Visualizer' }],
    shot: '/images/projects/wherewasi-highlights.webp',
    alt: 'Code editor with the lines from the last commit highlighted in soft colours',
    cover: { src: '/images/projects/wherewasi-editor.webp', w: 963, h: 516 },
  },
  {
    id: 'cleanpush',
    name: 'Clean Push',
    kind: 'VS Code extension',
    tag: 'Catch debug leftovers before you push.',
    stack: ['TypeScript', 'VS Code API', 'Git'],
    points: [
      'Checks only the lines you changed for console.log, debugger, .only, new TODOs, secrets and conflict markers.',
      'Lists them in a Leftovers section in Source Control.',
      'Quick fixes clean a whole file at once.',
    ],
    links: [{ label: 'GitHub', href: gh + 'clean-push' }],
    shot: '/images/projects/cleanpush-leftovers.webp',
    alt: 'Source Control panel listing leftover console.log and TODO lines',
    cover: { src: '/images/projects/cleanpush-sidebar.webp', w: 420, h: 712, tall: true },
  },
];

export const EARLY = [
  { name: 'opencode-nvidia-sync', text: 'A command-line tool that keeps OpenCode on the fastest NVIDIA models.', href: gh + 'opencode-nvidia-sync' },
  { name: 'Playlist downloaders', text: 'Where Sonare started: a UI downloader, a terminal-only one, and a YouTube video downloader.', href: gh + 'Playlist-downloader-by-UI' },
  { name: 'Python mini apps', text: 'A translator, text-to-speech, a notepad, a calculator and an autotyper.', href: gh + '?tab=repositories' },
];

export const ABOUT = {
  title: ['Not just a software problem solver.', 'A real-life one.'],
  paras: [
    'I came to programming through electronics. I always wanted to know how things work inside, and when something broke, whether I could fix it. That habit is what pulled me into code.',
    "Today I'm a Solution Analyst. In my free time I join electronics with programming, and I keep a list of IoT ideas to make everyday life easier. An engineer should be able to fix real, working things, not only pass coding tests.",
    'I live in a village surrounded by fields. I listen to a lot of music, play racing games, and watch sci-fi, adventure films and anime.',
  ],
  dongle: {
    title: 'A Bluetooth dongle from a broken neckband',
    text: 'It turns anything with a headphone jack wireless, and plays 60+ hours on a charge.',
    parts: [
      ['jack', '3.5 mm jack'],
      ['usb', 'USB-C charging'],
      ['cell', 'Battery from a used vape'],
      ['board', 'Board from the neckband'],
    ],
    img: '/images/dongle.webp',
  },
  repairs: ['Blenders', 'A washing machine', 'Earphones', 'Tablets', 'A mouse', 'Fans'],
  now: 'Researching DIY smart ambient lighting and a surround sound system, refining Sonare, building this site.',
};
