/**
 * Portfolio Data Configuration
 */
window.PORTFOLIO_DATA = {
  "profile": {
    "name": "Devansh Sharma",
    "initials": "DS",
    "role": "B.Tech CSE Student • AI & Full-Stack Developer",
    "tagline": "Building RAG systems, offline-first web apps, and MCP integrations with Python, TypeScript, and SQL.",
    "location": "Hapur / Ghaziabad, Uttar Pradesh, India",
    "phone": "+91 8679623474",
    "email": "sharmadevansh0606@gmail.com",
    "github": "https://github.com/Shadow-18-creator",
    "linkedin": "https://linkedin.com/in/devansh-sharma-5312933ab",
    "resumeUrl": "assets/Devansh_Sharma_Resume.pdf",
    "about": {
      "summary": "First-year B.Tech Computer Science & Engineering student at ABES Engineering College (2026–2030) specializing in AI engineering and full-stack web development using Python, TypeScript, and SQL. Experienced in building RAG systems, offline-first web applications, and MCP integrations, backed by leadership and communication experience as a Class Representative, debater, and club coordinator.",
      "highlights": [
        "AI engineering & full-stack web development using Python, TypeScript, and SQL",
        "Experienced in building RAG systems, offline-first PWAs, and Model Context Protocol (MCP) integrations",
        "370+ GitHub contributions across 10+ repositories, shipping multiple live full-stack and AI applications",
        "Class Representative (CR), parliamentary debater, and active club coordinator at ABESEC"
      ]
    }
  },
  "education": [
    {
      "id": "edu-1",
      "degree": "B.Tech in Computer Science & Engineering",
      "institution": "ABES Engineering College (ABESEC), Ghaziabad",
      "period": "2026 – 2030",
      "grade": "1st Year Undergraduate",
      "details": "JEE Main (Jan 2026): 90.06 Percentile (AIR 154,648 among ~1.5M candidates)."
    },
    {
      "id": "edu-2",
      "degree": "Senior Secondary (CBSE Class XII)",
      "institution": "Saraswati Bal Mandir",
      "period": "2026",
      "grade": "90.2% Aggregate",
      "details": "Completed CBSE Class XII Senior Secondary examinations."
    },
    {
      "id": "edu-3",
      "degree": "Secondary (CBSE Class X)",
      "institution": "Saraswati Bal Mandir",
      "period": "2024",
      "grade": "95.4% Aggregate",
      "details": "Scored 100/100 in Artificial Intelligence."
    }
  ],
  "skills": [
    {
      "category": "Languages",
      "items": ["Python", "SQL", "C++", "TypeScript", "JavaScript", "HTML/CSS"]
    },
    {
      "category": "AI & Data",
      "items": [
        "LangGraph",
        "LangChain",
        "RAG Pipelines",
        "MCP (Model Context Protocol)",
        "Groq API",
        "Gemini API",
        "Pandas"
      ]
    },
    {
      "category": "Web & Backend",
      "items": [
        "FastAPI",
        "Next.js 14",
        "React",
        "TanStack Start/Router",
        "Streamlit",
        "Tailwind CSS"
      ]
    },
    {
      "category": "Databases & Tools",
      "items": ["PostgreSQL", "SQLite", "Supabase", "Firebase", "n8n", "Git/GitHub", "Vitest"]
    }
  ],
  "projects": [
    {
      "id": "proj-1",
      "title": "The Truth Chronicles Reader",
      "category": "Full-Stack / AI",
      "shortDescription": "Full-stack serialized fiction and multiverse platform supporting 22 languages, AES-256-GCM encrypted author vaults, and Model Context Protocol (MCP) integration.",
      "fullDescription": "Built a full-stack serialized fiction and multiverse platform supporting 22 languages, AES-256-GCM encrypted author vaults, and Model Context Protocol (MCP) integration. Engineered dual RAG companions alongside an n8n character-persona compilation and chat server deployed on Hugging Face Spaces, and authored automated Vitest end-to-end test suites.",
      "techStack": [
        "TypeScript",
        "React",
        "TanStack Start",
        "Supabase",
        "Firebase",
        "n8n",
        "Vitest"
      ],
      "features": [
        "Supports 22 languages, AES-256-GCM encrypted author vaults, and Model Context Protocol (MCP) integration",
        "Dual RAG companions (The Keeper for spoiler-free reader guidance and The Watcher for authors) + n8n persona server on Hugging Face Spaces",
        "Automated end-to-end test suites using Vitest covering vault encryption, data synchronization, and AI room workflows"
      ],
      "liveUrl": "https://the-truth-chronicles-reader.lovable.app/",
      "githubUrl": "https://github.com/Shadow-18-creator/the-truth-chronicles-reader",
      "imageUrl": "assets/preview-truth.svg",
      "date": "2026"
    },
    {
      "id": "proj-2",
      "title": "Student Portal — Offline-First Campus Grievance PWA",
      "category": "PWA / AI",
      "shortDescription": "Offline-resilient campus grievance Progressive Web App built for low-connectivity environments using local offline queuing and cellular SMS fallback routing.",
      "fullDescription": "Designed an offline-resilient campus grievance Progressive Web App built to handle low-connectivity campus environments using local offline queuing and cellular SMS fallback routing. Implemented a 5-stage Gemini API fallback chain, Firebase JWT authentication, and Supabase Row-Level Security (RLS) to protect student submissions.",
      "techStack": ["JavaScript", "Firebase", "Supabase", "Gemini API", "PWA"],
      "features": [
        "Local offline queuing and cellular SMS fallback routing for low-connectivity campus environments",
        "5-stage Gemini API fallback chain for resilient AI-assisted routing",
        "Firebase JWT authentication and Supabase Row-Level Security (RLS) protecting student submissions"
      ],
      "liveUrl": "https://student-query-portal-three.vercel.app/",
      "githubUrl": "https://github.com/Shadow-18-creator/Student-Portal",
      "imageUrl": "assets/preview-portal.svg",
      "date": "2026"
    },
    {
      "id": "proj-3",
      "title": "PeerGroup — Collaborative AI Study & Code Evaluation Platform",
      "category": "AI / Full-Stack",
      "shortDescription": "Collaborative AI study and code-evaluation platform that scores uploaded GitHub repositories across code quality, architecture, and security.",
      "fullDescription": "Deployed Adaption AI (fullstack_eval), a fine-tuned code-evaluation model with a fast fallback agent that scores uploaded GitHub repositories across code quality, architecture, and security. Built institute-vs-open room access tiers, an automated credit-scoring reward ledger, and led end-to-end QA debugging and documentation.",
      "techStack": ["TypeScript", "Python", "Full-Stack Architecture", "Adaption AI"],
      "features": [
        "Deployed Adaption AI (fullstack_eval), a fine-tuned code-evaluation model with a fast fallback agent",
        "Scores uploaded GitHub repositories across code quality, architecture, and security",
        "Institute-vs-open room access tiers, automated credit-scoring reward ledger, and end-to-end QA"
      ],
      "liveUrl": "https://peergroup.onrender.com/",
      "githubUrl": "https://github.com/Shadow-18-creator/peergroup",
      "imageUrl": "assets/preview-peergroup.svg",
      "date": "2026"
    }
  ],
  "certifications": [],
  "achievements": [
    {
      "id": "ach-1",
      "title": "Perfect Score in Artificial Intelligence",
      "date": "2024",
      "description": "Scored 100/100 in Artificial Intelligence in the CBSE Class X Board Examinations (2024).",
      "link": ""
    },
    {
      "id": "ach-2",
      "title": "National Engineering Entrance (JEE Main)",
      "date": "2026",
      "description": "Achieved 90.06 Percentile in JEE Main (Jan 2026) out of ~1.5 million candidates (AIR 154,648).",
      "link": ""
    },
    {
      "id": "ach-3",
      "title": "Open-Source & Product Shipping",
      "date": "2026",
      "description": "Recorded 370+ GitHub contributions across 10+ repositories, shipping multiple live full-stack and AI applications.",
      "link": "https://github.com/Shadow-18-creator"
    },
    {
      "id": "ach-4",
      "title": "Public Speaking & Debates",
      "date": "2024 – 2026",
      "description": "Multiple wins and podium finishes in school and college-level debate and speech competitions.",
      "link": ""
    }
  ],
  "clubs": [
    {
      "id": "club-1",
      "role": "Class Representative (CR) — B.Tech CSE (1st Year)",
      "organization": "ABES Engineering College",
      "period": "2026 – Present",
      "description": "Primary liaison between students and faculty, coordinating academic schedules, announcements, and classroom logistics."
    },
    {
      "id": "club-2",
      "role": "Member — Agora (College Debating Society)",
      "organization": "ABESEC",
      "period": "Nov 20, 2026 – Present",
      "description": "Participate in parliamentary and formal debates, sharpening structured argumentation, policy analysis, and impromptu public speaking."
    },
    {
      "id": "club-3",
      "role": "Member, Content Writing Department",
      "organization": "ACES Club, ABESEC",
      "period": "Dec 11, 2026 – Present",
      "description": "Script interview questions, episode outlines, and promotional copy for alumni podcasts connecting students with industry graduates."
    },
    {
      "id": "club-4",
      "role": "Member, Events Management Department",
      "organization": "Auto Innovators Club, ABESEC",
      "period": "Dec 14, 2026 – Present",
      "description": "Plan and coordinate event logistics, scheduling, and participant engagement for technical club events."
    }
  ],
  "hobbies": [
    {
      "name": "Parliamentary Debating",
      "icon": "🎙️",
      "note": "Structured argumentation, policy analysis & public speaking"
    },
    {
      "name": "Shipping AI & Web Apps",
      "icon": "🚀",
      "note": "Building RAG pipelines, PWAs & MCP integrations"
    },
    {
      "name": "Open-Source Contributing",
      "icon": "💻",
      "note": "370+ GitHub contributions across 10+ repositories"
    },
    {
      "name": "Content Writing",
      "icon": "✍️",
      "note": "Podcast scripting, episode outlines & technical docs"
    }
  ],
  "more": [
    {
      "id": "more-1",
      "title": "Direct Contact",
      "tag": "Contact",
      "description": "Phone: +91 8679623474 • Email: sharmadevansh0606@gmail.com • Based in Hapur / Ghaziabad, Uttar Pradesh, India.",
      "link": "mailto:sharmadevansh0606@gmail.com"
    },
    {
      "id": "more-2",
      "title": "GitHub Profile & Repositories",
      "tag": "Open Source",
      "description": "Explore 10+ repositories and 370+ contributions across AI engineering, RAG, and full-stack web apps.",
      "link": "https://github.com/Shadow-18-creator"
    }
  ]
}
;
