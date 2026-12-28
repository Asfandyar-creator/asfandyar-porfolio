export const PORTFOLIO_DATA = {
  name: "Asfandyar",
  location: "Faisalabad, Pakistan",
  headline: "AI & Backend Engineer",
  subheadline: "Specializing in GenAI/LLMs, Computer Vision Systems, and Scalable Backend Architecture.",
  status: "Full-Time Engineer & Open for Freelance on PeoplePerHour",
  socials: {
    github: "https://github.com/Asfandyar-creator",
    linkedin: "https://www.linkedin.com/in/asfand-yar-scientist/",
    pph: "https://www.peopleperhour.com/freelancer/technology-programming/asfand-yar-python-data-science-ml-ai-nlp-llms-zzqxjqmv", // You can replace with your direct PPH link later
    email: "mailto:asfandyar.creator@gmail.com",
  },
  skills: [
    "Python", "FastAPI", "OpenAI GPT", "LangChain", "Streamlit",
    "YOLOv8", "DeepSORT", "Computer Vision", "SQL Server / PostgreSQL",
    "Docker", "Microservices", "REST APIs"
  ],
  projects: [
    {
      id: "genai-sql",
      title: "GenAI SQL Autonomous Agent",
      badge: "Generative AI & Data",
      stack: ["Python", "Streamlit", "OpenAI GPT", "LangChain", "MS SQL Server"],
      summary: "Conversational memory-aware agent that translates natural language to SQL queries, understands database schemas, and auto-generates dynamic data visualizations.",
      features: [
        "Natural Language to SQL query translation on enterprise database schemas",
        "Auto-visualization: dynamically compiles Bar & Line charts via Matplotlib",
        "Memory-aware multi-turn interactive chat interface",
        "Secure Trusted Windows Authentication integration"
      ],
      github: "https://github.com/Asfandyar-creator/SQL_conversational_memory_aware_agent_using_OpenAI_API",
    },
    {
      id: "ppe-detection",
      title: "Automated PPE Compliance Monitor",
      badge: "Edge Computer Vision",
      stack: ["Python", "YOLOv8", "DeepSORT", "OpenCV", "SMTP Alerts"],
      summary: "Real-time industrial safety compliance monitoring system using edge vision and tracking to enforce safety gear (helmets, vests, gloves).",
      features: [
        "Live object detection and tracking using YOLOv8 + DeepSORT algorithms",
        "Configurable polygonal Region of Interest (ROI) monitoring area",
        "Partial visibility handling logic to minimize false positives",
        "Automated audio alarm triggers and instant snapshot email alerts"
      ],
      github: "https://github.com/Asfandyar-creator/Automated_PPE_Compliance_Monitoring_System",
    },
    {
      id: "enterprise-backend",
      title: "Production Backend & Systems Architecture",
      badge: "Job Experience (1+ Year)",
      stack: ["FastAPI", "PostgreSQL", "Redis", "Docker", "AsyncIO"],
      summary: "High-throughput backend microservices and database engines supporting production workloads with resilient fault-tolerance.",
      features: [
        "Asynchronous task queues and pipeline batching",
        "REST API design with low response latencies",
        "Optimized relational database querying and schema migrations",
        "Modular microservice deployment with Docker containerization"
      ],
      github: "https://github.com/Asfandyar-creator",
    },
    {
      id: "freelance-solutions",
      title: "Custom AI & Automation Solutions",
      badge: "PeoplePerHour Freelancing",
      stack: ["Python", "APIs", "Data Scraping", "Automation"],
      summary: "Delivered client-tailored automation pipelines, AI integrations, and backend scripts for clients on PeoplePerHour.",
      features: [
        "End-to-end client requirement scoping and swift execution",
        "Data extraction, cleaning, and custom API wrappers",
        "High client satisfaction rating on freelancing platforms"
      ],
      github: "https://github.com/Asfandyar-creator",
    }
  ]
};