import customProjectsJson from './custom-projects.json';

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  year: string;
  category: string;
  description: string;
  highlights: string[];
  tech: string[];
  metric: string;
  githubUrl: string;
  liveUrl: string;
  /** Path under /public/previews/ (supports .svg, .png, .webp, .gif) or uploaded data URL */
  imageDataUrl?: string;
  source?: 'featured' | 'github' | 'custom';
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  summary: string;
  highlights: string[];
  stack: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  detail: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  detail: string;
  badge: string;
}

export interface ProofPoint {
  label: string;
  proof: string;
}

export const PORTFOLIO_DATA = {
  owner: {
    name: 'Atharva',
    fullName: 'Atharva Siddhanti',
    role: 'CS Student • Computer Vision, ML & Full-Stack Builder',
    tagline:
      'B.E. Computer Science student building real-time gesture recognition, offline AI voice assistants, and interactive TypeScript web apps.',
    currentlyBuilding:
      'Exploring in-browser MediaPipe gesture demos & interactive 3D web experiences.',
    location: 'Pune, Maharashtra',
    availability: 'Seeking Software & AI/ML Internships',
    email: 'siddhantiatharva@gmail.com',
    githubUsername: 'sidatharva',
    github: 'https://github.com/sidatharva',
    linkedin: 'https://www.linkedin.com/in/atharva-siddhanti-2a7436359',
    instagramHandle: '@sid_atharva',
    instagram: 'https://www.instagram.com/sid_atharva/',
    instagramQrSrc: '/instagram-qr.png',
    resumePdfUrl: '/Atharva_Siddhanti_Resume.pdf',
    passSerial: 'AS-2026',
    avatarInitials: 'AS',
    bio: 'B.E. Computer Science student at Dr. D. Y. Patil Technical Campus and Computer Engineering diploma graduate (87.76%) focused on Computer Vision, Machine Learning, and practical automation.',
    /** Verifiable proof points instead of arbitrary skill percentages */
    proofPoints: [
      {
        label: 'Computer Vision & ML',
        proof: '~95% classifier accuracy on ReLang across 21 MediaPipe hand landmarks',
      },
      {
        label: 'Offline Speech & Automation',
        proof: 'Hands-free Windows voice + text assistant with Vosk & modular LLM hooks',
      },
      {
        label: 'Production Web Apps',
        proof: 'Live StudyHub deployment on Vercel with React, TypeScript & Vite',
      },
      {
        label: 'AI Data Engineering',
        proof: 'Annotated Garbage Detection AI datasets at StomatoBot Technologies',
      },
    ] satisfies ProofPoint[],
    skillGroups: [
      { label: 'Languages', items: ['Python', 'C', 'C++', 'SQL', 'TypeScript'] },
      { label: 'AI & ML', items: ['Machine Learning', 'Computer Vision', 'Data Annotation'] },
      { label: 'Libraries & Web', items: ['OpenCV', 'MediaPipe', 'Scikit-learn', 'React', 'Vite'] },
      { label: 'Databases & Tools', items: ['MySQL', 'Git', 'GitHub', 'Linux'] },
    ],
    coreSkills: [
      'Python',
      'OpenCV',
      'MediaPipe',
      'Scikit-learn',
      'C / C++',
      'SQL / MySQL',
      'TypeScript / React',
      'Git & Linux',
    ],
    certifications: [
      'Introduction to Artificial Intelligence',
      'Linux Tutorial for Beginners',
      'C Programming Basics',
    ],
    softSkills: ['Communication', 'Problem Solving', 'Teamwork'],
    languagesSpoken: ['English', 'Hindi', 'Marathi'],
  },

  education: [
    {
      id: 'edu-be',
      degree: 'B.E. in Computer Science',
      institution: 'Dr. D. Y. Patil Technical Campus, Varale, Talegaon',
      period: '2026 – Present',
      detail: 'Direct Second Year Entry • Expected Graduation: 2029',
    },
    {
      id: 'edu-diploma',
      degree: 'Diploma in Computer Engineering',
      institution: 'Jayawantrao Sawant Polytechnic, Pune',
      period: '2026',
      detail: 'Aggregate: 87.76%',
    },
    {
      id: 'edu-ssc',
      degree: 'Secondary School Certificate (SSC)',
      institution: 'M.M.S. High School, Pune',
      period: 'Mar 2023',
      detail: 'Aggregate: 81.80%',
    },
  ] satisfies EducationItem[],

  projects: [
    {
      id: 'relang-gesture-control',
      title: 'ReLang – Hand Gesture Recognition',
      subtitle: 'Real-Time Sign-Gesture Translator (~95% Accuracy)',
      year: '2026',
      category: 'Computer Vision / ML',
      description:
        'End-to-end live webcam pipeline extracting 21 normalized MediaPipe hand landmarks per frame and classifying gestures into real-time text.',
      highlights: [
        'Normalized 21 hand landmarks per frame for invariance to hand position and camera distance',
        'Evaluated ML classifiers reaching ~95% recognition accuracy',
      ],
      tech: ['Python', 'OpenCV', 'MediaPipe', 'Scikit-learn'],
      metric: '~95% Accuracy',
      githubUrl: 'https://github.com/sidatharva/ReLang',
      liveUrl: '',
      imageDataUrl: '/previews/relang.svg', // Swap with /previews/relang.gif when demo GIF is recorded
      source: 'featured',
    },
    {
      id: 'friday-voice-assistant',
      title: 'Friday – AI Virtual Assistant',
      subtitle: 'Offline Voice & Text Desktop Automation',
      year: '2026',
      category: 'Python / AI Automation',
      description:
        'Desktop assistant combining offline Vosk speech recognition with a modular command layer for app launching, file tasks, and LLM plug-ins.',
      highlights: [
        'Handles both voice commands and typed prompts completely offline via Vosk',
        'Modular skill architecture designed to plug in Gemini API or custom actions cleanly',
      ],
      tech: ['Python', 'Vosk', 'Pygame', 'Automation'],
      metric: 'Offline + Modular',
      githubUrl: 'https://github.com/sidatharva/Friday',
      liveUrl: '',
      imageDataUrl: '/previews/friday.svg', // Swap with /previews/friday.gif when demo GIF is recorded
      source: 'featured',
    },
    {
      id: 'studyhub',
      title: 'StudyHub',
      subtitle: 'Organized Study Library & Exam Prep App',
      year: '2026',
      category: 'Full-Stack / Web',
      description:
        'Centralized study library organizing notes, important questions, previous-year papers, and concept diagrams for listed and uploaded subjects.',
      highlights: [
        'Supports curated subject collections and user-uploaded study materials',
        'Deployed live on Vercel with React + TypeScript + Vite',
      ],
      tech: ['TypeScript', 'React', 'Vite', 'Vercel'],
      metric: 'Live on Vercel',
      githubUrl: 'https://github.com/sidatharva/StudyHub',
      liveUrl: 'https://studyhub-green-rho.vercel.app',
      imageDataUrl: '/previews/studyhub.svg',
      source: 'featured',
    },
    {
      id: 'upi-digital-payments-analytics',
      title: 'UPI Payments Analytics',
      subtitle: 'Interactive FinTech Transaction Dashboard',
      year: '2026',
      category: 'Data Analytics / React',
      description:
        'Responsive React dashboard inspecting deterministic UPI transaction patterns across gross value, payment apps, device mix, and city trends.',
      highlights: [
        'Interactive filters across payment outcomes, categories, and regional volume',
        'Client-side deterministic dataset generation with printable reports',
      ],
      tech: ['TypeScript', 'React', 'Vite', 'Analytics'],
      metric: 'Interactive UI',
      githubUrl: 'https://github.com/sidatharva/upi-digital-payments-analytics',
      liveUrl: '',
      imageDataUrl: '/previews/upi-analytics.svg',
      source: 'featured',
    },
    ...(customProjectsJson as ProjectItem[]),
  ] satisfies ProjectItem[],

  experience: [
    {
      id: 'exp-stomatobot',
      role: 'Annotation Engineer Intern',
      company: 'StomatoBot Technologies Pvt. Ltd.',
      // TODO: Update with exact start–end months and dataset counts (e.g. "Sep 2024 – Nov 2024")
      period: 'Sep 2024',
      location: 'Pune, Maharashtra',
      summary:
        'Annotated and QA-reviewed image datasets for a Garbage Detection AI object-detection pipeline, ensuring consistent bounding-box quality.',
      highlights: [
        'Annotated and labeled image datasets for a Garbage Detection AI project',
        'Maintained labeling consistency and quality for object detection training',
      ],
      stack: ['Data Annotation', 'Computer Vision', 'Dataset QA'],
    },
    {
      id: 'exp-antarnaad',
      role: 'Graphic Design Intern',
      company: 'Antarnaad Kala Academy',
      // TODO: Update with exact month range (e.g. "Jun 2024 – Aug 2024")
      period: '2024',
      location: 'Pune, Maharashtra',
      summary:
        'Designed social media creatives, flyers, brochures, and event banners with consistent brand typography and visual identity.',
      highlights: [
        'Created flyers, brochures, social media creatives, and event banners',
        'Maintained consistent visual identity across print and digital assets',
      ],
      stack: ['Visual Design', 'Brand Identity', 'Print & Digital'],
    },
  ] satisfies ExperienceItem[],

  /** Distinct milestones & certifications that do not duplicate Education or Projects */
  achievements: [
    {
      id: 'ach-dse',
      title: 'Direct Second Year B.E. Admission (CS)',
      issuer: 'Dr. D. Y. Patil Technical Campus',
      year: '2026',
      detail:
        'Advanced directly into second-year B.E. Computer Science following diploma completion.',
      badge: 'DSE CS',
    },
    {
      id: 'ach-certs-ai-linux',
      title: 'AI & Linux Technical Certifications',
      issuer: 'Verified Coursework',
      year: '2024 – 2026',
      detail:
        'Completed Introduction to Artificial Intelligence, Linux Tutorial for Beginners, and C Programming Basics.',
      badge: '3 Certs',
    },
    {
      id: 'ach-multilingual',
      title: 'Cross-Disciplinary Design & Engineering',
      issuer: 'Antarnaad & StomatoBot Internships',
      year: '2024',
      detail:
        'Combined production visual design experience with supervised computer-vision dataset engineering.',
      badge: '2 Internships',
    },
  ] satisfies AchievementItem[],
};
