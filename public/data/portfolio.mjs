// Single source of truth for Asfandyar's Desk content and enhanced APIs.
// Served to the browser at /data/portfolio.mjs and imported by server.mjs.

export const portfolio = {
  "meta": {
    "name": "Asfandyar",
    "role": "AI & Backend Engineer",
    "location": "Faisalabad, Pakistan",
    "timezone": "Asia/Karachi",
    "tagline": "I architect backends & intelligent systems.",
    "description": "Asfandyar, AI & Backend Engineer in Faisalabad, Pakistan. Specializing in GenAI/LLMs, Computer Vision Systems, and Scalable Backend Architecture.",
    "site": "https://asfandyar-datascientist.netlify.app/",
    "title": "Asfandyar, AI & Backend Engineer",
    "status": "Full-Time Engineer & Open for Freelance on PeoplePerHour",
    "githubBio": "Data is the foundation, AI is the tool, and together they build the future."
  },
  "contact": {
    "email": "asfandyar.creator@gmail.com",
    "github": "https://github.com/Asfandyar-creator",
    "githubHandle": "Asfandyar-creator",
    "linkedin": "https://www.linkedin.com/in/asfand-yar-scientist/",
    "linkedinHandle": "asfand-yar-scientist",
    "peopleperhour": "https://www.peopleperhour.com/freelancer/technology-programming/asfand-yar-python-data-science-ml-ai-nlp-llms-zzqxjqmv",
    "kaggle": "https://kaggle.com/asfand21321",
    "site": "https://asfandyar-datascientist.netlify.app/",
    "resume": "/Asfandyar-CV.pdf",
    "resumeDownload": "Asfandyar-CV.pdf"
  },
  "bio": [
    "I'm Asfandyar, an AI and backend engineer based in Faisalabad, Pakistan. My focus centers on the intersection of scalable asynchronous backends (FastAPI, PostgreSQL, Redis, Docker) and intelligent reasoning systems (LangChain, GPT-4o, LangGraph, YOLOv8).",
    "Data is the foundation, AI is the tool, and together they build the future. That philosophy runs through everything I ship — from enterprise SQL agents and industrial PPE vision monitors to multi-agent LangGraph workflows and automated document pipelines.",
    "Full-time, I build fault-tolerant backend microservices and AI pipelines at Omega RCM Solutions. Alongside that, I work with global clients on PeoplePerHour delivering custom web scrapers, data extraction engines, and API integrations with 100% on-time milestone delivery.",
    "My GitHub (github.com/Asfandyar-creator) hosts 83+ public repositories spanning Generative AI, RAG (NVIDIA NIM, HuggingFace), CrewAI and LangGraph agents, open-source LLM fine-tuning, Tesseract OCR, Django/Flask apps, time-series forecasting, and classic ML/DL.",
    "Python, SQL, FastAPI, LangChain, OpenAI GPT-4o, YOLOv8, DeepSORT, PostgreSQL, Redis, and Docker are my daily toolkit — built for clean execution, low latency, and reliable production uptime."
  ],
  "skills": [
    {
      "group": "GenAI & Agentic Systems",
      "items": [
        "OpenAI / GPT-4o",
        "LangChain",
        "LangGraph",
        "CrewAI",
        "RAG (NVIDIA NIM & HuggingFace)",
        "Gemini & Groq LPU",
        "Open-Source Fine-Tuning",
        "Multi-Agent Workflows"
      ]
    },
    {
      "group": "Computer Vision & ML",
      "items": [
        "YOLOv8",
        "DeepSORT",
        "OpenCV",
        "Tesseract OCR",
        "PyTorch",
        "TensorFlow / Keras",
        "Scikit-learn",
        "Time Series (ARIMA / LSTM)"
      ]
    },
    {
      "group": "Backend, Data & Infra",
      "items": [
        "Python",
        "FastAPI",
        "Django & Flask",
        "Streamlit",
        "REST APIs & AsyncIO",
        "SQL Server / PostgreSQL",
        "Redis",
        "Docker",
        "Microservices",
        "Pandas & Matplotlib",
        "Web Scraping & Automation"
      ]
    }
  ],
  "projects": [
    {
      "id": "genai-sql",
      "name": "GenAI SQL Agent",
      "pitch": "Natural language to MS SQL with memory and auto-generated charts.",
      "tagline": "Conversational memory-aware agent that translates natural language to SQL queries, understands database schemas, and auto-generates dynamic data visualizations.",
      "badge": "Generative AI & Data",
      "poster": "/demos/genai-sql-poster.svg",
      "video": null,
      "videoMp4": null,
      "github": "https://github.com/Asfandyar-creator/SQL_conversational_memory_aware_agent_using_OpenAI_API",
      "recordingNote": "Architecture schematic: Streamlit conversational UI connected via ODBC Driver 17 and Trusted Windows Auth to MS SQL Server, resolving tables and foreign keys before compiling SQL and downloadable Matplotlib PNG charts.",
      "stack": [
        "Python",
        "Streamlit",
        "OpenAI GPT-4o",
        "LangChain",
        "MS SQL Server",
        "Matplotlib"
      ],
      "readme": [
        {
          "heading": "Why I built it",
          "body": [
            "Non-technical stakeholders shouldn't have to wait on ad-hoc SQL queries just to inspect sales, orders, or regional trends inside enterprise databases.",
            "I built a conversational SQL agent that understands relational schemas automatically and answers follow-up questions with both exact SQL results and visual charts."
          ]
        },
        {
          "heading": "What it does",
          "body": [
            "Natural Language to SQL query translation on enterprise Microsoft SQL Server schemas (e.g., top 5 sales by region).",
            "Auto-visualization: detects when a chart helps and dynamically compiles Bar & Line charts via Matplotlib with direct PNG downloads.",
            "Memory-aware multi-turn interactive chat interface that keeps context across follow-up questions.",
            "Secure Trusted Windows Authentication integration over ODBC Driver 17."
          ]
        },
        {
          "heading": "How it's built",
          "body": [
            "Built with Python, Streamlit, LangChain, langchain-openai, langchain-community, SQLAlchemy, Pandas, and Matplotlib.",
            "Automatically inspects table names, columns, and foreign keys so GPT-4o writes accurate JOINs instead of guessing column names.",
            "Extends earlier BI experiments such as demo_bi_conversation_streamlit into a polished, memory-aware analytical assistant."
          ]
        },
        {
          "heading": "Decisions worth noting",
          "body": [
            "Uses Windows Trusted Authentication instead of hardcoded database credentials for safer local and enterprise SQL Server access.",
            "Lets users download every generated Matplotlib figure directly from the chat window so insights drop straight into decks and reports."
          ]
        }
      ],
      "year": "2025",
      "category": "Generative AI & Data"
    },
    {
      "id": "ppe-monitor",
      "name": "PPE Compliance Monitor",
      "pitch": "Real-time YOLOv8 + DeepSORT safety gear monitoring with live alerts.",
      "tagline": "Real-time industrial safety compliance monitoring system using edge vision and tracking to enforce safety gear (helmets, vests, gloves, glasses, and shoes).",
      "badge": "Edge Computer Vision",
      "poster": "/demos/ppe-monitor-poster.svg",
      "video": null,
      "videoMp4": null,
      "github": "https://github.com/Asfandyar-creator/Automated_PPE_Compliance_Monitoring_System",
      "recordingNote": "Architecture schematic: configurable polygonal ROI monitoring frame feeding YOLOv8 detection and DeepSORT multi-object ID tracking, with partial-visibility rules, audible alarm.wav triggers, and SMTP violation snapshots.",
      "stack": [
        "Python",
        "YOLOv8",
        "DeepSORT",
        "OpenCV",
        "SMTP Alerts"
      ],
      "readme": [
        {
          "heading": "Why I built it",
          "body": [
            "Manual safety checks on industrial floors miss brief violations and don't scale across live camera feeds.",
            "I built an automated edge-vision monitor that detects, tracks, and documents missing safety gear inside the exact zones that matter."
          ]
        },
        {
          "heading": "What it does",
          "body": [
            "Live person and PPE detection (helmets, safety vests, gloves, glasses, and shoes) on recorded video or live camera streams.",
            "Configurable polygonal Region of Interest (ROI) defined with mouse clicks so only workers inside the target zone are monitored.",
            "Persistent multi-object tracking via DeepSORT assigns unique IDs to individuals across frames.",
            "Triggers an audible alarm (alarm.wav) and sends an instant SMTP email with a violation snapshot attached."
          ]
        },
        {
          "heading": "How it's built",
          "body": [
            "Combines Ultralytics YOLOv8 (yolov8s.pt) with deep_sort_realtime for fast detection and ID tracking inside OpenCV.",
            "Runs a per-person compliance check against a customizable list of required PPE items."
          ]
        },
        {
          "heading": "Decisions worth noting",
          "body": [
            "Partial-visibility handling avoids checking for items like safety shoes when a worker's lower body isn't in frame.",
            "A sustained frame threshold requires consistent non-compliance before firing alarms or emails, drastically cutting false positives."
          ]
        }
      ],
      "year": "2025",
      "category": "Edge Computer Vision"
    },
    {
      "id": "ai-docs-pipeline",
      "name": "AI Docs Automation",
      "pitch": "8-stage AI pipeline turning scraped catalogs into SEO-ready .docx docs.",
      "tagline": "End-to-end automation pipeline that scrapes competitor training data, deduplicates and clusters it with OpenAI, summarizes pricing and pedagogy, and generates polished .docx course documents.",
      "badge": "Automation & LLM Pipeline",
      "poster": "/demos/ai-docs-pipeline-poster.svg",
      "video": null,
      "videoMp4": null,
      "github": "https://github.com/Asfandyar-creator/AI_Generation_Automation-",
      "recordingNote": "Pipeline schematic: 8 modular Python stages moving files from scraped_data/ through cleaning, reference catalog diffing (C_.xlsx), OpenAI clustering, summarization, grouping, and final python-docx generation.",
      "stack": [
        "Python",
        "OpenAI API",
        "Pandas",
        "Excel",
        "python-docx"
      ],
      "readme": [
        {
          "heading": "Why I built it",
          "body": [
            "Producing consistent, SEO-ready training brochures manually from dozens of competitor catalogs takes weeks of repetitive spreadsheet cleanup and copywriting.",
            "I turned the entire workflow into deterministic, auditable Python stages powered by OpenAI classification and summarization."
          ]
        },
        {
          "heading": "What it does",
          "body": [
            "Ingests raw scraped competitor catalogs and merges/deduplicates across sources.",
            "Diffs courses against an existing reference CSV (Nos-Formations-Export-*.csv) to isolate genuinely new offerings in C_.xlsx.",
            "Uses the OpenAI API to classify items into clusters and sub-thematiques, summarize audience/pedagogy/highlights, and apply pricing logic.",
            "Outputs ready-to-publish .docx course files automatically into generated_docs/."
          ]
        },
        {
          "heading": "How it's built",
          "body": [
            "Clean stage-by-stage scripts: concatenate.py, remove_duplicates.py, cfilecode.py, clustering.py, summarization_all.py, counting.py, grouping.py, and generation.py.",
            "Each stage persists inspectable Excel artifacts in its own directory (scraped_data, cleaned_data, filtered_data, clustered_data, summarized_data, generated_docs)."
          ]
        },
        {
          "heading": "Decisions worth noting",
          "body": [
            "Separating deterministic Pandas deduplication and catalog diffing from LLM calls keeps OpenAI token usage low and results reproducible.",
            "Pairs directly with sibling repo word_to_excel_automation for bidirectional Word/Excel content ops."
          ]
        }
      ],
      "year": "2025",
      "category": "Automation & LLM Pipeline"
    },
    {
      "id": "multi-agent-sim",
      "name": "Multi-Agent System",
      "pitch": "Business, Student, Teacher & TA agents collaborating in LangGraph.",
      "tagline": "Multi-role AI agent workflow where a Business Entity, Student Agent, Teacher Agent, and Teaching Assistant Agent collaborate to turn problem statements into validated analytical solutions.",
      "badge": "Agentic AI & LangGraph",
      "poster": "/demos/multi-agent-sim-poster.svg",
      "video": null,
      "videoMp4": null,
      "github": "https://github.com/Asfandyar-creator/Multi_AI_Agent_System",
      "recordingNote": "Workflow schematic from agent-system-flowchart.mermaid: Business Entity hands problems to Student Agent, which consults Teacher Agent for broad guidance and TA Agent for task-specific hints before graded validation.",
      "stack": [
        "Python",
        "LangGraph",
        "LangChain",
        "CrewAI",
        "Groq / Gemini"
      ],
      "readme": [
        {
          "heading": "Why I built it",
          "body": [
            "Single-prompt LLM loops struggle on complex analytical tasks that benefit from specialization, critique, and staged feedback.",
            "I designed a collaborative multi-agent architecture inspired by real academic and business mentorship loops."
          ]
        },
        {
          "heading": "What it does",
          "body": [
            "Business Entity defines the problem statement, evaluates outcomes, and grades the final deliverable.",
            "Student Agent converts raw requirements into an analytical plan, implements solutions, and iterates on feedback.",
            "Teacher Agent supplies broad conceptual guidance and validates approaches; TA Agent tracks granular progress and gives task-specific hints."
          ]
        },
        {
          "heading": "How it's built",
          "body": [
            "Documented with an explicit Mermaid workflow graph alongside business_agent.py, langgraph_doc_scraping.py, and multi_ai_agent_system.ipynb.",
            "Builds on a wider GitHub family of agent experiments: LangGraph_, Crewai_Agents, Simulation_Search_Engine_Agent, AI_Adaptive_Simulation_Agent, and Groq_LPU_Chatbot."
          ]
        },
        {
          "heading": "Decisions worth noting",
          "body": [
            "Splitting broad guidance (Teacher) from task-level coaching (TA) keeps each agent's prompt and knowledge base focused rather than overloading one monolithic prompt."
          ]
        }
      ],
      "year": "2025",
      "category": "Agentic AI & LangGraph"
    },
    {
      "id": "production-backend",
      "name": "Backend & PPH Systems",
      "pitch": "Fault-tolerant microservices, async queues, and client automation.",
      "tagline": "High-throughput FastAPI microservices and database engines built for production workloads at Omega RCM Solutions, plus client-tailored AI and automation pipelines delivered on PeoplePerHour.",
      "badge": "Job & PeoplePerHour",
      "poster": "/demos/production-backend-poster.svg",
      "video": null,
      "videoMp4": null,
      "github": "https://github.com/Asfandyar-creator",
      "recordingNote": "Cluster topology schematic: 8 active services across PK-FSD (fastapi-core, gpt4o-sql-agent, yolov8-vision, deepsort-tracker, postgres-db, redis-queue, docker-engine, and pph-automation).",
      "stack": [
        "FastAPI",
        "PostgreSQL",
        "Redis",
        "Docker",
        "AsyncIO",
        "REST APIs"
      ],
      "readme": [
        {
          "heading": "Why I built it",
          "body": [
            "Models are only as useful as the backend infrastructure around them. Real workloads need low-latency APIs, resilient task queues, clean relational schemas, and predictable deployments.",
            "This body of work combines 1+ year of full-time backend engineering at Omega RCM Solutions with global freelance delivery on PeoplePerHour."
          ]
        },
        {
          "heading": "What it does",
          "body": [
            "Runs asynchronous FastAPI microservices with task queues and pipeline batching for AI and data workloads.",
            "Optimizes PostgreSQL and SQL Server queries, indexes, and schema migrations for high-throughput production systems.",
            "Delivers custom web scrapers, data cleaning engines, Word-to-Excel converters (word_to_excel_automation), and API wrappers for PeoplePerHour clients."
          ]
        },
        {
          "heading": "How it's built",
          "body": [
            "Containerized with Docker, backed by PostgreSQL for durable relational state and Redis for queueing and caching.",
            "Also spans supporting GitHub tools including Researchs_Paper_Scrapers, Web_Scrapers, Underlined_Text_Extractor_With_TesseractOCR, NVIDIA_NIM_RAG_App, and Django/Flask backends."
          ]
        },
        {
          "heading": "Decisions worth noting",
          "body": [
            "End-to-end scoping and modular microservice boundaries support 100% on-time milestone delivery on client engagements and smooth iteration in production."
          ]
        }
      ],
      "year": "2025",
      "category": "Backend & Freelancing"
    }
  ],
  "experience": [
    {
      "company": "Omega RCM Solutions",
      "role": "Backend & AI Systems Engineer",
      "when": "1+ Year · Full-Time",
      "current": true,
      "color": "#1f6fd1",
      "focus": [
        "Backend & Infra",
        "AI & LLM"
      ],
      "domains": [
        "Backend",
        "Microservices",
        "AI Pipelines"
      ],
      "highlights": [
        "Building fault-tolerant backend microservices with FastAPI, PostgreSQL, Redis, AsyncIO, and Docker.",
        "Optimizing SQL and document queries for low-latency production workloads and pipeline batching.",
        "Integrating edge AI and LLM workflows behind clean, containerized REST APIs."
      ]
    },
    {
      "company": "PeoplePerHour",
      "role": "AI & Automation Freelancer",
      "when": "Freelance · Active",
      "current": true,
      "color": "#d9534f",
      "focus": [
        "Freelancing",
        "Automation"
      ],
      "domains": [
        "Freelancing",
        "Automation",
        "APIs"
      ],
      "highlights": [
        "Delivered custom web scrapers, data processing engines, and API integrations for global clients.",
        "Maintained 100% on-time milestone delivery with end-to-end requirement scoping and execution.",
        "Built tailored Python automation pipelines including AI document generation and Word-to-Excel conversion."
      ]
    },
    {
      "company": "GitHub Open Source",
      "role": "Creator · 83 Public Repos",
      "when": "Nov 2022 to Present",
      "current": true,
      "color": "#2bb5a0",
      "focus": [
        "AI & LLM",
        "Computer Vision"
      ],
      "domains": [
        "GenAI",
        "Computer Vision",
        "ML & Data"
      ],
      "highlights": [
        "Published GenAI SQL Agent, Automated PPE Compliance Monitor, AI Docs Automation, and Multi-AI Agent System.",
        "Built RAG, agentic, OCR, scraping, and fine-tuning repos with LangChain, LangGraph, CrewAI, NVIDIA NIM, and PyTorch."
      ]
    }
  ],
  "education": [
    {
      "institution": "Govt. Graduate College Samanabad, Faisalabad",
      "detail": "BS in Computer Science (2021–Present)"
    },
    {
      "institution": "Govt. Staff Training College, Peoples Colony",
      "detail": "CCA — Computer Applications (TEVTA, Oct 2021–Mar 2022)"
    },
    {
      "institution": "Govt. Municipal Graduate College, Faisalabad",
      "detail": "Intermediate, Pre-Engineering (2019–2021)"
    },
    {
      "institution": "Govt. Muslim Model High School, Faisalabad",
      "detail": "Matriculation, Science (2017–2019)"
    }
  ],
  "stats": [
    {
      "value": "83",
      "label": "public GitHub repositories",
      "detail": "GenAI agents, computer vision, RAG, automation, ML & Django"
    },
    {
      "value": "1+ yr",
      "label": "full-time backend & AI",
      "detail": "Fault-tolerant microservices at Omega RCM Solutions"
    },
    {
      "value": "100%",
      "label": "on-time milestone delivery",
      "detail": "Global AI & automation contracts on PeoplePerHour"
    },
    {
      "value": "8/8",
      "label": "cluster services active",
      "detail": "FastAPI, GPT-4o SQL, YOLOv8, DeepSORT, Postgres, Redis, Docker, PPH"
    },
    {
      "value": "5",
      "label": "featured projects on the desk",
      "detail": "GenAI SQL Agent, PPE Monitor, AI Docs Pipeline, Multi-Agent System & Backend"
    }
  ],
  "cluster": {
    "host": "asfandyar@backend-cluster: ~",
    "region": "PK-FSD",
    "gpu": 18,
    "vramUsed": "6.2G",
    "vramTotal": "12G",
    "latencyMs": 14,
    "services": [
      { "name": "fastapi-core", "day": 99.9, "upDays": 42, "desc": "Asynchronous REST & microservice gateway powering low-latency backend APIs." },
      { "name": "gpt4o-sql-agent", "day": 100, "upDays": 18, "desc": "LangChain natural-language-to-SQL engine with multi-turn memory & auto-charts." },
      { "name": "yolov8-vision", "day": 100, "upDays": 31, "desc": "Real-time industrial PPE compliance detection pipeline running on edge CUDA." },
      { "name": "deepsort-tracker", "day": 100, "upDays": 31, "desc": "Multi-object tracking worker minimizing false positives across polygonal ROIs." },
      { "name": "postgres-db", "day": 100, "upDays": 64, "desc": "Primary relational store handling optimized schemas and enterprise queries." },
      { "name": "redis-queue", "day": 100, "upDays": 64, "desc": "High-throughput task queue and caching broker for background AI pipelines." },
      { "name": "docker-engine", "day": 100, "upDays": 64, "desc": "Containerized production runtime orchestrating isolated backend services." },
      { "name": "pph-automation", "day": 100, "upDays": 12, "desc": "Custom client web scrapers, data pipelines, and automated API wrappers." }
    ]
  },
  "nowPlaying": {
    "title": "Lo-Fi Chill Beat",
    "artist": "Late Night Coding • Lo-Fi Beats",
    "album": "Chill Synth & Ambient Workstation Mix",
    "label": "Faisalabad Nightline Synthetics",
    "quality": "320 kbps · Deep Work / Flow Mode"
  },
  "faqs": [
    {
      "q": "Who is Asfandyar?",
      "a": "Asfandyar is an AI & Backend Engineer based in Faisalabad, Pakistan. He specializes in Generative AI / LLMs, Computer Vision systems, and scalable asynchronous backend architecture."
    },
    {
      "q": "What does Asfandyar do?",
      "a": "He builds fault-tolerant backend microservices (FastAPI, PostgreSQL, Redis, Docker) at Omega RCM Solutions and ships custom AI, scraping, and automation solutions for global clients on PeoplePerHour."
    },
    {
      "q": "Where is Asfandyar based?",
      "a": "Faisalabad, Pakistan (PK-FSD, PKT UTC+5)."
    },
    {
      "q": "How can I contact Asfandyar?",
      "a": "Email asfandyar.creator@gmail.com, connect on LinkedIn at linkedin.com/in/asfand-yar-scientist/, hire him on PeoplePerHour, or browse his code at github.com/Asfandyar-creator. His CV PDF is also on the desk."
    },
    {
      "q": "Is Asfandyar available for work or freelance?",
      "a": "Yes — his status on the desk is Full-Time Engineer & Open for Freelance on PeoplePerHour, open for backend & AI engineering contracts, freelance automation, or full-time engineering roles."
    },
    {
      "q": "What is Asfandyar's education?",
      "a": "BS in Computer Science at Govt. Graduate College Samanabad (2021–Present), Certificate in Computer Applications (TEVTA, 2021–2022), Intermediate Pre-Engineering at Govt. Municipal Graduate College (2019–2021), and Matric at Govt. Muslim Model High School (2017–2019), all in Faisalabad."
    },
    {
      "q": "What projects has Asfandyar built?",
      "a": "Five featured projects sit on the desk: GenAI SQL Agent (NL-to-SQL with GPT-4o and Matplotlib charts), PPE Compliance Monitor (YOLOv8 + DeepSORT edge vision), AI Docs Automation (8-stage OpenAI + python-docx pipeline), Multi-Agent System (LangGraph Business/Student/Teacher/TA workflow), and Backend & PPH Systems."
    },
    {
      "q": "What is the AI & Backend Cluster?",
      "a": "The live cluster view on the desk (asfandyar@backend-cluster, PK-FSD) tracks 8/8 active production services: fastapi-core, gpt4o-sql-agent, yolov8-vision, deepsort-tracker, postgres-db, redis-queue, docker-engine, and pph-automation."
    },
    {
      "q": "What is on Asfandyar's GitHub?",
      "a": "83+ public repositories at github.com/Asfandyar-creator covering SQL conversational agents, PPE computer vision, multi-agent LangGraph and CrewAI systems, NVIDIA NIM RAG, Groq LPU chatbots, Tesseract OCR, open-source LLM fine-tuning, web scrapers, time-series forecasting, and Django/Flask apps."
    },
    {
      "q": "What music is playing on the desk?",
      "a": "Lo-Fi Chill Beat by Late Night Coding • Lo-Fi Beats (Chill Synth & Ambient Workstation Mix, 320 kbps, Deep Work / Flow Mode, Faisalabad Nightline Synthetics)."
    },
    {
      "q": "What is Asfandyar's desk?",
      "a": "An interactive 3D portfolio room where the monitor holds his projects, the pegboard displays his experience badges, the TV hosts his AI guide and bio, the phone holds contact details and CV, the speaker plays Lo-Fi beats, and the rack tracks his AI & backend cluster."
    }
  ]
};

export default portfolio;
