export const PROFILE = {
  name: "Vinod N",
  fullName: "Vinod N Nagabhushana",
  handle: "vinodnskandha",
  headline: "Senior UX Designer · Accessibility & Knowledge Enablement Lead · AI-Assisted Experience Design",
  location: "Bengaluru, Karnataka, India",
  email: "vinodnskandha@gmail.com",
  portrait: "./assets/images/vinod_portrait.jpg",
  summary:
    "Senior UX Designer with 8+ years of UX experience and 11+ years of overall industry experience. Evolved from Mechanical Engineering & 3D CAD into Enterprise FinTech UX, Release-Scale Accessibility Testing (SBA, Perkins, ProsperUS, LOS), Scalable Enablement Systems, Automation Skills, and Hands-On Design-to-Code.",
  tagline:
    "Tracing usability problems from the screen right into the code — uniting spatial craft, release-scale accessibility, enablement tooling, and AI-native design.",
  links: {
    linkedin: "https://www.linkedin.com/in/vinodnskandha/",
    behance: "https://www.behance.net/Vinodnskandha",
    grabcad: "https://grabcad.com/vinodnskandha-1",
    email: "mailto:vinodnskandha@gmail.com"
  },
  metrics: [
    { value: "8+", label: "Years UX Experience", detail: "Enterprise Lending, Banking, HR, Tax & Gov" },
    { value: "100+", label: "Enablement Assets", detail: "83-Page Playbook, Clueso Guides & Training" },
    { value: "41", label: "3D CAD Models", detail: "5,976+ GrabCAD Downloads · SolidWorks & Rhino" },
    { value: "2026", label: "HR Award & A11y Lead", detail: "SBA, Perkins, ProsperUS & LOS Audits" }
  ]
};

export const LATEST_IMPACT = [
  {
    id: "release-scale-a11y",
    badge: "2026 · Release-Scale Accessibility & HR Award",
    title: "Accessibility Leadership Across SBA, Perkins & ProsperUS",
    org: "STGI Technologies Consulting · Oct 2026 Recognition",
    description:
      "Standardized automated axe scans with targeted keyboard, VoiceOver screen-reader, and BrowserStack testing across Borrower, Lender, University, and Back Office portals — recognized in HR's October 2026 performance award.",
    highlights: [
      "Consolidated 17 desktop Borrower/Lender exports into 27 source-code groups & 30 Back Office exports into 40 actionable groups",
      "Verified mobile accessibility fixes in Dev & cross-browser checked via BrowserStack",
      "Built repeatable audit, fix-tracking, and row-level revalidation workflows (LOS, SBA, Perkins, ProsperUS)"
    ],
    tags: ["WCAG AA", "AXE Deque", "VoiceOver", "BrowserStack", "2026 Award"]
  },
  {
    id: "enablement-playbooks",
    badge: "2026 · Enablement & Self-Service Systems",
    title: "83-Page Playbook, Clueso Video Series & HR Design Hub",
    org: "STGI Technologies Consulting",
    description:
      "Turned complex enterprise lending workflows into reusable onboarding systems, trainer decks, Clueso guides, a Figma Make template, and a 7-tool self-service HR Design Hub pilot.",
    highlights: [
      "Authored an 83-page quick-reference playbook, trainer decks & organized a 22-link Clueso video series",
      "Co-built a 7-tool HR Design Hub pilot (new-joiner cards & welcome standees) for team self-service",
      "Launched UX Field Notes to distill team observations into short, repeatable quality checks"
    ],
    tags: ["83-Page Playbook", "Clueso", "Figma Make", "Wagtail CMS", "UX Field Notes"]
  },
  {
    id: "ai-tooling-frontend",
    badge: "2025 – 2026 · AI Ops & Design-to-Code",
    title: "Workflow Automation & Hands-On Frontend Craft",
    org: "STGI Technologies Consulting",
    description:
      "Bridged UX and engineering by building reusable automation skills, launching UX Field Notes, and tracing real UI/contrast defects from screen into HTML/CSS/Vue code.",
    highlights: [
      "Built a reusable CSV consolidation skill & completed 47/60 frontend practice actions (HTML/CSS, Vue, DevTools, Git)",
      "Reproduced and locally verified contrast & accessible-name fixes before developer handoff",
      "Experimental R&D: Built a private offline Chrome accessibility helper prototype for guided checks"
    ],
    tags: ["Agentic AI & Skills", "HTML/CSS/Vue", "DevTools & Git", "Experimental R&D"]
  }
];

export const EXPERIENCE_TIMELINE = [
  {
    period: "Apr 2022 – Dec 2026 (Current)",
    role: "Senior UX Designer · Accessibility, Enablement & Design-to-Code",
    company: "STGI Technologies Consulting Pvt Ltd",
    location: "Enterprise Lending, Banking & GovTech",
    current: true,
    summary:
      "Joined learning lending UX from the ground up and scaled into a multidisciplinary practice spanning SBA/LOS/Perkins/ProsperUS product design, release-scale accessibility testing, enablement systems, automation skills, and hands-on frontend verification.",
    achievements: [
      "2026: Standardized axe + keyboard + VoiceOver testing across SBA, Perkins & ProsperUS; consolidated 47 exports into 67 source-code issue groups; recognized in Oct 2026 HR performance award.",
      "2026: Delivered an 83-page quick-reference playbook, 22-link Clueso video series, Figma Make training template, UX Field Notes, and a 7-tool HR Design Hub pilot.",
      "2026: Built a reusable CSV consolidation skill, completed 47/60 frontend practice actions (HTML/CSS, Vue, Git), and explored an experimental offline Chrome accessibility helper prototype.",
      "2024–2025: Built repeatable LOS audit/revalidation trackers (13 borrower findings verified row-by-row), automation & orientation decks, and design-review handoff checklists.",
      "2022–2023: Designed SBA Personal Financial Statement, Schedule of Liabilities, Disaster Declaration Lookup, and signer pre-fill workflows; pioneered team screen-reader testing."
    ],
    stack: ["Figma", "AXE & VoiceOver", "BrowserStack", "Clueso", "HTML/CSS/Vue", "AI Skills"]
  },
  {
    period: "May 2021 – Jul 2022",
    role: "UX Designer",
    company: "ADP",
    location: "India (HR & Tax Compliance Platforms)",
    current: false,
    summary:
      "Designed compliance-driven enterprise experiences within HR, Payroll Tax (W2/W2C), and Wage Garnishment platforms, partnering closely with engineering through live product testing.",
    achievements: [
      "Streamlined high-stakes regulatory and wage garnishment workflows across end-to-end user journeys.",
      "Conducted live product validation and usability testing directly on active development builds.",
      "Improved workflow efficiency, compliance clarity, and data accuracy for enterprise practitioners."
    ],
    stack: ["Enterprise UX", "W2/W2C Tax", "Wage Garnishments", "Live QA Testing"]
  },
  {
    period: "Feb 2019 – May 2021",
    role: "UX Designer",
    company: "Temenos (Kony)",
    location: "Hyderabad, India (Digital Banking)",
    current: false,
    summary:
      "Designed digital banking and back-office Customer 360 Admin Console modules using Kony Fabric and Visualizer across web, tablet, and mobile banking touchpoints.",
    achievements: [
      "Architected the Campaign Management Module for omnichannel banking ad targeting (mobile, tablet, desktop, offline).",
      "Designed multi-language, multi-scenario Terms & Conditions (T&C) governance interfaces for global banks.",
      "Enhanced Loan Application management flows, edge-case error handling, and role-based navigation."
    ],
    stack: ["Kony Visualizer", "Kony Fabric", "Axure RP", "Admin Console UX", "Digital Banking"]
  },
  {
    period: "Apr 2018 – Aug 2020",
    role: "Guest Faculty — Design Thinking & UX",
    company: "Acharya School of Design",
    location: "Bengaluru, India",
    current: false,
    summary:
      "Mentored design students in Design Thinking, UX Research, Applied Ergonomics, and Human-Centered Design through hands-on studio critiques and industry workshops.",
    achievements: [
      "Led practical UX & industrial ergonomics studios bridging academic theory with enterprise product craft.",
      "Guided student portfolios, research synthesis, and interactive prototyping methodologies."
    ],
    stack: ["Design Thinking", "Ergonomics", "UX Research", "Mentorship"]
  },
  {
    period: "2017 – 2019",
    role: "Product & Enterprise UX Designer (Consulting & SaaS)",
    company: "Enterprise Analytics, GovTech & Lean Construction",
    location: "Hyderabad / Remote",
    current: false,
    summary:
      "Delivered role-based AI hiring analytics dashboards, modular career-site CMS tools, Australian public-sector future-of-work portals, and lean construction management applications.",
    achievements: [
      "Defined role-based analytics dashboards, widget banks, and internal mobility KPI views for talent platforms.",
      "Co-designed multi-stage civic & university insights portals for Australian government and academic initiatives.",
      "Designed v1 live construction planning software grounded in Lean methodology for deployments in China and Malaysia."
    ],
    stack: ["Axure RP", "Analytics Dashboards", "Information Architecture", "Design Systems"]
  },
  {
    period: "2015 – 2017",
    role: "Master of Design (M.Des) — UI/UX & Product Design",
    company: "IIITDM Jabalpur",
    location: "Jabalpur, MP, India",
    current: false,
    summary:
      "Graduate specialization in Human-Computer Interaction, Industrial Design, Cognitive Science, Applied Ergonomics, and 3D Product Styling — plus Product UX Internship at TEQZO / Gemklip (2016).",
    achievements: [
      "Secured Top 5 (4th out of 157 teams nationwide) in the KPIT Electric Bus Front Fascia Design Contest.",
      "Won Prakruti Green Design Award (2016) & published two papers on ergonomic & design issues in silk dye units.",
      "Built 16+ multidisciplinary UX, AR, IoT, and 3D CAD case studies showcased on Behance & GrabCAD."
    ],
    stack: ["SolidWorks", "Rhino 3D", "CATIA V5", "KeyShot", "After Effects", "HCI"]
  },
  {
    period: "2009 – 2015",
    role: "B.E. Mechanical Engineering · HAL & Indo Auto Tech",
    company: "VTU · Hindustan Aeronautics Limited · Indo Auto Tech",
    location: "Karnataka, India",
    current: false,
    summary:
      "Foundational mechanical engineering degree paired with Engine Division in-plant training at HAL and manufacturing quality engineering at Indo Auto Tech & Rittal.",
    achievements: [
      "Built deep mechanical CAD, manufacturing feasibility, and precision engineering intuition.",
      "Trained at HAL Engine Division (2012) and served as Graduate Engineer Trainee / QC (2013–2015)."
    ],
    stack: ["Mechanical Engineering", "CATIA V5", "Manufacturing QC", "3D Modeling"]
  }
];

export const PROJECTS = [
  {
    id: "stgi-lending-accessibility",
    title: "SBA, Perkins, ProsperUS & LOS Accessibility at Release Scale",
    category: "Enterprise UX & AI",
    year: "2022 – 2026",
    role: "Senior UX Designer · Accessibility & Enablement Lead · STGI",
    featured: true,
    accent: "#38bdf8",
    image: null,
    proceduralType: "accessibility-grid",
    summary:
      "End-to-end lending UX (SBA Personal Financial Statement, Schedule of Liabilities, Disaster Declaration Lookup), release-scale ADA/WCAG audits, 83-page training playbook, and design-to-code verification.",
    challenge:
      "Complex multi-role lending portals generated fragmented accessibility scan exports and high onboarding friction across Borrower, Lender, University, and Back Office teams.",
    solution:
      "Consolidated 17 Borrower/Lender & 30 Back Office exports into 67 source-code groups, paired axe scans with VoiceOver & BrowserStack testing, delivered 100+ enablement assets, plus explored an experimental offline accessibility helper.",
    impact: [
      "Oct 2026 HR Performance-Recognition Award for cross-functional impact",
      "83-page playbook, 22-link Clueso series, 7-tool HR Design Hub pilot & UX Field Notes",
      "47/60 frontend practice actions completed tracing usability fixes into HTML/CSS/Vue"
    ],
    tools: ["Figma", "AXE & VoiceOver", "BrowserStack", "Clueso", "HTML/CSS/Vue", "AI Skills"]
  },
  {
    id: "adp-tax-garnishments",
    title: "Tax (W2/W2C) & Wage Garnishment Workflows",
    category: "Enterprise UX & AI",
    year: "2021 – 2022",
    role: "UX Designer · ADP",
    featured: true,
    accent: "#a78bfa",
    image: null,
    proceduralType: "compliance-nodes",
    summary:
      "Compliance-driven HR and Payroll Tax user experiences simplifying multi-step W2/W2C corrections, wage garnishment processing, and live development build validation.",
    challenge:
      "High-stakes tax and garnishment regulations required zero-ambiguity validation states, strict auditability, and seamless handoff between UX research and live engineering builds.",
    solution:
      "Redesigned end-to-end exception flows and paired directly with engineering during live build testing to catch usability friction before release.",
    impact: [
      "Reduced compliance workflow friction across HR & Tax modules",
      "Validated UX edge cases directly on live developing sets"
    ],
    tools: ["Enterprise UX", "Compliance Flows", "Live QA Testing", "Prototyping"]
  },
  {
    id: "temenos-customer360",
    title: "Digital Banking Customer 360 Admin Console",
    category: "Enterprise UX & AI",
    year: "2019 – 2021",
    role: "UX Designer · Temenos (Kony)",
    featured: true,
    accent: "#2dd4bf",
    image: null,
    proceduralType: "banking-console",
    summary:
      "Back-office digital banking administration suite covering Omnichannel Campaign Targeting, Multi-Language Terms & Conditions Governance, and Loan Application Tracking.",
    challenge:
      "Bank administrators needed to configure complex customer-facing campaigns (web, tablet, mobile, offline) and multi-locale legal T&Cs without developer intervention.",
    solution:
      "Created wizard-driven configuration flows, inline target-profile builders, multi-locale T&C matrix views, and comprehensive error/edge-case recovery states in Kony Visualizer.",
    impact: [
      "Unified Campaign, T&C, and Loans admin modules in Customer 360",
      "Supported multi-channel preview & validation before live publishing"
    ],
    tools: ["Kony Visualizer", "Kony Fabric", "Axure RP", "Design Systems"]
  },
  {
    id: "kpit-electric-bus",
    title: "KPIT Electric Bus Front Fascia — 'The Rath'",
    category: "3D CAD & Industrial",
    year: "2016",
    role: "Industrial & Automotive Styling Lead · National Top 5 (4th / 157 Teams)",
    featured: true,
    accent: "#34d399",
    image: "./assets/images/kpit_rath_bus.jpg",
    proceduralType: "cad-vehicle",
    summary:
      "Futuristic electric public-transit bus front fascia balancing aerodynamic surfacing, intuitive passenger/pedestrian indicator lighting, and real-world manufacturing feasibility.",
    challenge:
      "Stand out among 157 engineering & design teams across India while keeping tooling, glass curvature, and serviceability practical for Indian transit manufacturing.",
    solution:
      "Developed dynamic LED indicator transition choreography, clean parametric surfacing in SolidWorks, and photorealistic KeyShot environmental renders.",
    impact: [
      "Shortlisted Top 10 & awarded 4th Place out of 157 teams nationwide",
      "Special Appreciation recognition at KPIT Design Contest"
    ],
    tools: ["SolidWorks", "KeyShot", "Photoshop", "Illustrator"],
    externalUrl: "https://www.behance.net/gallery/44402475/KPIT-Electric-Bus-Front-Fascia-Design"
  },
  {
    id: "bangle-watch-cad",
    title: "Sculpted Metallic Bangle Watch Concept",
    category: "3D CAD & Industrial",
    year: "2016",
    role: "3D Product Designer",
    featured: true,
    accent: "#fbbf24",
    image: "./assets/images/cad_bangle_watch.jpg",
    proceduralType: "cad-watch",
    summary:
      "Luxury wearable timepiece blending continuous ergonomic bangle geometry, intricate etched dial patterns, and brushed anodized alloy surfacing.",
    challenge:
      "Merge rigid watch-case proportions with a fluid wrist-hugging bangle silhouette without sacrificing dial legibility or clasp ergonomics.",
    solution:
      "Modeled precision Class-A bevels and integrated strap-lug curvature, rendered with physically accurate metallic reflection studies in KeyShot.",
    impact: [
      "High-precision NURBS surface modeling & studio material exploration"
    ],
    tools: ["Rhino 3D", "SolidWorks", "KeyShot"]
  },
  {
    id: "vertical-drilling-cad",
    title: "Vertical Drilling & Milling Machine Assembly",
    category: "3D CAD & Industrial",
    year: "2015",
    role: "Mechanical & CAD Engineer",
    featured: false,
    accent: "#a3e635",
    image: "./assets/images/cad_drilling_machine.jpg",
    proceduralType: "cad-machine",
    summary:
      "Full mechanical CAD assembly of a precision vertical drilling and cross-slide milling workstation including drive motor, belt housing, leadscrew table, and safety tray.",
    challenge:
      "Model an accurate multi-component industrial machine tool assembly with realistic tolerances, T-slot worktable ergonomics, and color-coded operator controls.",
    solution:
      "Engineered sub-assemblies in SolidWorks/CATIA with functional crank mechanisms and industrial studio rendering.",
    impact: [
      "Complete multi-part mechanical CAD assembly & industrial finish study"
    ],
    tools: ["SolidWorks", "CATIA V5", "KeyShot"]
  },
  {
    id: "arrna-fan-concept",
    title: "Arrna Aerodynamic Ceiling Fan Concept",
    category: "3D CAD & Industrial",
    year: "2016",
    role: "Industrial Product Designer",
    featured: false,
    accent: "#60a5fa",
    image: "./assets/images/cad_arrna_fan.jpg",
    proceduralType: "cad-turbine",
    summary:
      "Sculptural 3-blade ceiling fan featuring organic airfoil cutouts, triangular metallic central luminaire hub, and balanced airflow geometry.",
    challenge:
      "Reimagine conventional utilitarian ceiling fans into an architectural interior centerpiece without losing aerodynamic efficiency.",
    solution:
      "Designed twisted airfoil blades with negative-space cutouts and integrated warm ambient core lighting, composited in an architectural interior.",
    impact: [
      "Seamless interior lighting + industrial aerodynamics fusion"
    ],
    tools: ["Rhino 3D", "SolidWorks", "KeyShot"]
  },
  {
    id: "smart-luggage-cad",
    title: "Ergonomic Hard-Shell Travel Luggage",
    category: "3D CAD & Industrial",
    year: "2016",
    role: "Industrial Product Designer",
    featured: false,
    accent: "#f97316",
    image: "./assets/images/cad_smart_luggage.jpg",
    proceduralType: "cad-luggage",
    summary:
      "Compact carry-on luggage featuring an angled telescopic ring handle, integrated bumper rails, and high-clearance hex-hub wheel architecture.",
    challenge:
      "Improve wrist posture when pulling rolling luggage while protecting corner impact zones with clean two-tone CMF (Color, Material, Finish).",
    solution:
      "Contoured an ergonomic circular pull grip and modular side bumper shell with matte-gloss anodized copper contrast.",
    impact: [
      "Ergonomic handle angle & durable CMF industrial study"
    ],
    tools: ["Rhino 3D", "KeyShot", "CMF Design"]
  },
  {
    id: "transit-diorama-3d",
    title: "Urban Transit & Smart City 3D Diorama",
    category: "3D CAD & Industrial",
    year: "2016",
    role: "3D Environment & Mobility Designer",
    featured: false,
    accent: "#4ade80",
    image: "./assets/images/cad_transit_diorama.jpg",
    proceduralType: "cad-city",
    summary:
      "Scale 3D spatial diorama visualizing electric public transit buses integrated into an urban commercial corridor for design contest storytelling.",
    challenge:
      "Communicate how a futuristic electric bus fascia sits harmoniously within real street furniture, signage, and pedestrian zones.",
    solution:
      "Built a full miniature architectural street block with reflective tarmac, lighting poles, and multi-bus fleet staging.",
    impact: [
      "Used as spatial context visual for national automotive design review"
    ],
    tools: ["SolidWorks", "KeyShot", "Spatial Modeling"]
  },
  {
    id: "safex-emergency-ux",
    title: "SafeX — Rapid Emergency Location & Response UX",
    category: "Accessibility & Systems",
    year: "2016",
    role: "UX Researcher & Product Designer · IIITDMJ",
    featured: true,
    accent: "#fb923c",
    image: "./assets/images/ux_safex_case.jpg",
    proceduralType: "ux-mobile",
    summary:
      "Cognitive-science-backed mobile emergency reporting system designed to cut emergency dispatch communication time from 3–4 minutes down to under 1–2 minutes.",
    challenge:
      "During road accidents or civic emergencies, stressed users struggle to articulate exact landmarks and incident severity over voice calls.",
    solution:
      "Mapped cognitive load curves, designed one-tap visual incident cards (Accident, Civic Issue, Emergency Call), and automated GPS coordinate handoff.",
    impact: [
      "Complete IA, cognitive time-gain model, wireframes & high-fidelity UI",
      "Built around stressed-user accessibility & zero-jargon clarity"
    ],
    tools: ["UX Research", "Cognitive Science", "Information Architecture", "Illustrator"]
  },
  {
    id: "unity-vr-environment",
    title: "Unity VR Night Environment & Spatial Camera Rigs",
    category: "3D CAD & Industrial",
    year: "2016 – 2018",
    role: "VR & Unity 3D Experience Designer",
    featured: true,
    accent: "#a78bfa",
    image: null,
    proceduralType: "cad-city",
    summary:
      "Interactive Unity 3D virtual reality night environment and custom VR camera-rig explorations investigating spatial immersion, lighting mood, and real-time user navigation.",
    challenge:
      "Design comfortable spatial locomotion, depth cues, and atmospheric night-scene lighting in Unity without causing VR motion disorientation.",
    solution:
      "Built standalone Unity VR scenes (including macOS VR night-environment builds), tuned camera rig FOV/comfort framing, and bridged 3D CAD assets into real-time game-engine lighting.",
    impact: [
      "Hands-on Unity 3D scene assembly, VR camera calibration & spatial interaction R&D",
      "Bridged SolidWorks/Rhino 3D product modeling directly into real-time interactive VR/WebGL"
    ],
    tools: ["Unity 3D", "VR Camera Rigs", "Spatial Lighting", "3D Modeling"]
  },
  {
    id: "ar-glass-navigation",
    title: "AR Wearable Navigation & Spatial Gaming HUD",
    category: "3D CAD & Industrial",
    year: "2017",
    role: "XR Interaction & Cognitive UX Designer",
    featured: false,
    accent: "#38bdf8",
    image: "./assets/images/ux_ar_glass.jpg",
    proceduralType: "ux-ar",
    summary:
      "Low-cognitive-load AR wearable navigation and interactive spatial gaming HUD concepts for smart glasses, exploring glanceable wayfinding without peripheral clutter.",
    challenge:
      "Wearable head-up displays risk overwhelming human vision if dense mobile UI patterns are transplanted directly onto smart glasses.",
    solution:
      "Designed minimal directional spatial cues, gesture/gaze anchors, and high-contrast HUD overlays calibrated for split-second visual recognition.",
    impact: [
      "Top-liked Behance interaction concept (highest appreciation count)",
      "Explored AR spatial ergonomics across both navigation and interactive gaming"
    ],
    tools: ["AR / Spatial HUD", "Cognitive Ergonomics", "Unity / XR Concepts"],
    externalUrl: "https://www.behance.net/gallery/47486891/Augmented-navigation-system"
  },
  {
    id: "enterprise-analytics-cms",
    title: "Role-Based Hiring Analytics & Modular Career CMS",
    category: "Enterprise UX & AI",
    year: "2017 – 2019",
    role: "UX Designer · Enterprise Talent SaaS",
    featured: false,
    accent: "#06b6d4",
    image: null,
    proceduralType: "analytics-widgets",
    summary:
      "Personalized role-based analytics dashboards (Sourcer, Recruiter, TA Lead, Internal Mobility) paired with modular career-site asset and change-approval workflows.",
    challenge:
      "Different talent acquisition personas needed tailored KPI views from shared career-site telemetry, without cluttering dashboards with irrelevant widgets.",
    solution:
      "Architected a customizable widget bank, drilldown interaction patterns, location adoption maps, and structured CMS change-review workflows.",
    impact: [
      "Scalable widget bank & role-tailored telemetry architecture",
      "Streamlined career-site publishing & approval workflows"
    ],
    tools: ["Axure RP", "Data Visualization", "IA", "Enterprise SaaS"]
  },
  {
    id: "hampi-tourism-art",
    title: "Glimpse of Hampi — Cultural Heritage Visual System",
    category: "3D CAD & Industrial",
    year: "2017",
    role: "Visual & Illustration Designer",
    featured: false,
    accent: "#f59e0b",
    image: "./assets/images/art_hampi.jpg",
    proceduralType: "art-vector",
    summary:
      "Vector architectural illustration celebrating the iconic stone chariots, temple mandapas, and heritage landmarks of Hampi, Karnataka.",
    challenge:
      "Translate intricate Vijayanagara stone carvings into clean, scalable vector iconography suitable for modern cultural tourism.",
    solution:
      "Crafted geometric line-and-tone compositions preserving monumental symmetry and warm sandstone palettes.",
    impact: [
      "260+ views on Behance cultural design showcase"
    ],
    tools: ["Adobe Illustrator", "Visual Communication"],
    externalUrl: "https://www.behance.net/gallery/47829317/Illustrations_HampiFamous-symbols-of-Karnataka-Tourism"
  }
];

export const SKILLS_MATRIX = [
  {
    group: "UX & Product Strategy",
    items: ["UX Research", "Product Discovery", "Journey Mapping", "Information Architecture", "Service Design", "Enterprise Workflows"]
  },
  {
    group: "Accessibility & Compliance",
    items: ["ADA / WCAG AA", "AXE Deque", "BrowserStack", "Screen Reader Testing", "Keyboard Navigation", "Usability Audits"]
  },
  {
    group: "AI & Design Operations",
    items: ["Agentic AI Workflows", "AI-Assisted Prototyping", "Content Automation", "Prompt Engineering", "Clueso", "Wagtail CMS"]
  },
  {
    group: "3D CAD, VR & Spatial XR",
    items: ["Unity 3D", "VR Environments & Camera", "AR / Spatial HUD", "SolidWorks & CATIA V5", "Rhino 3D & KeyShot", "Three.js / WebGL"]
  },
  {
    group: "Design & Collaboration",
    items: ["Figma", "Adobe Creative Suite", "Axure RP", "After Effects", "Miro", "Jira & Confluence"]
  }
];

export const CREDENTIALS = {
  education: [
    {
      degree: "Master of Design (M.Des.)",
      field: "User Experience & Product Design",
      school: "IIITDM Jabalpur (Indian Institute of Information Technology, Design and Manufacturing)"
    },
    {
      degree: "Bachelor of Engineering (B.E.)",
      field: "Mechanical Engineering",
      school: "Visvesvaraya Technological University (VTU), Karnataka"
    }
  ],
  awardsAndCerts: [
    "4th Place (Top 5 of 157 Teams) — KPIT Electric Bus Front Fascia Design Contest",
    "Prakruti Green Design Award (2016) — Sustainable Public Design",
    "CATIA V5 Certified · HAL Engine Division In-Plant Training",
    "Published Papers: Design Issues & Ergonomic Issues in Silk Dye Units in India",
    "Languages: English · Kannada · Telugu · Hindi"
  ]
};

/**
 * External Cloud Analytics Configuration (Free Static-Site Friendly)
 * Add your ID below after publishing to GitHub Pages to aggregate global visitor stats:
 * - ga4MeasurementId: Google Analytics 4 ID (e.g. "G-XXXXXXXXXX")
 * - goatcounterCode: GoatCounter site code (e.g. "vinodnskandha" for vinodnskandha.goatcounter.com)
 */
export const ANALYTICS_CONFIG = {
  ga4MeasurementId: "G-B1PT6H97TH",
  goatcounterCode: ""
};
