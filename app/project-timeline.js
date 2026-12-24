export const SKILLS_START = .483
export const PROJECTS_START = .73
export const PROJECT_STORE = .797
export const PROJECT_EXIT = .978
export const CORRIDOR_RETURN = 1.040
export const EXPERIENCE_START = 1.057
export const CERTIFICATIONS_START = 1.345
export const TOUR_LENGTH = 1.940

export const projects = [
  {
    title: 'Medical Research Paper Summarizer & Q&A Bot',
    description: 'An AI-powered document intelligence app for medical research PDFs. Users can upload complex journals and get concise, structured summaries through a conversational interface. It uses AWS Textract and Comprehend to extract clinical insights and generates summaries using Amazon Bedrock and Lex.',
    highlights: [
      'Text extraction from medical PDFs via AWS Textract',
      'Clinical entity recognition with AWS Comprehend',
      'Conversational summary generation using Bedrock and Lex',
    ],
    image: '/images/medical.png',
    tags: ['AWS', 'Bedrock', 'Textract', 'Comprehend', 'Lex', 'Python', 'Flask'],
    repo: 'https://github.com/srividya2104/Medical-Research-Paper-Summariser-Q-A-Bot-',
  },
  {
    title: 'AWS FinOps Accelerator',
    description: 'An automated cloud cost-governance pipeline for AWS environments. It continuously monitors billing metrics, detects unusual spending spikes, and triggers proactive alerts to prevent cost overruns. The workflow combines serverless EventBridge rules and Lambda functions with Amazon SageMaker for anomaly detection and CloudWatch for real-time tracking.',
    highlights: [
      'Serverless cost-monitoring workflows on Lambda and EventBridge',
      'Billing anomaly detection using Amazon SageMaker',
      'Automated alerts via SNS, SES, and CloudWatch',
    ],
    image: '/images/finops.png',
    tags: ['AWS Lambda', 'S3', 'SageMaker', 'EventBridge', 'CloudWatch', 'Python'],
    repo: 'https://github.com/srividya2104/AWS-FinOps-Accelerator-AI-Powered-Predictive-Cost-Governance-',
  },
  {
    title: 'Recipe Finder Web Application',
    description: 'A lightweight web app that helps users discover recipes quickly through an intuitive interface. It uses structured JSON storage and Python Flask to serve fast search and browse experiences. Built with a responsive HTML, CSS, and JavaScript frontend connected to a clean Flask backend.',
    highlights: [
      'Fast recipe lookup backed by structured JSON storage',
      'Lightweight Python Flask backend routing',
      'Clean responsive frontend with HTML, CSS, and JavaScript',
    ],
    image: '/images/recipe.png',
    tags: ['Python', 'Flask', 'HTML', 'CSS', 'JavaScript', 'JSON'],
    repo: 'https://github.com/srividya2104/RECIPE-FINDER',
    demo: 'https://recipe-finder-ect8.onrender.com/',
  },
  {
    title: 'Continuous Monitoring & Self-Healing System',
    description: 'An automated observability system built to keep applications healthy with minimal manual intervention. It tracks system performance metrics, identifies anomalies early, and initiates automated recovery workflows. The backend pairs Isolation Forest anomaly detection with Redis for fast state tracking and event handling.',
    highlights: [
      'Automated anomaly detection using Isolation Forest',
      'Fast state tracking and event handling with Redis',
      'Self-healing recovery workflows to minimize downtime',
    ],
    image: '/images/Continous.jpg',
    tags: ['Python', 'Isolation Forest', 'Redis', 'Monitoring', 'Automation'],
    repo: 'https://github.com/srividya2104/Continuous-monitoring-and-self-healing-system',
  },
  {
    title: 'TrustLens',
    description: 'A full-stack web application built with a relational database backend for structured data handling and reliable deployment. It supports end-to-end record workflows with a clean web interface. Deployed with a MySQL database for live access and persistent storage.',
    highlights: [
      'Full-stack architecture with MySQL database integration',
      'Cloud deployment with persistent storage',
      'Structured relational data management workflows',
    ],
    image: '/images/Trustlens.jpg',
    tags: ['Java', 'Spring Boot', 'MySQL', 'Render'],
    repo: 'https://github.com/srividya2104/TrustLens',
    demo: 'https://authentic-light-production.up.railway.app/',
  },
  {
    title: 'RIDERGUARD',
    description: 'An edge-based TinyML safety and rider-behavior monitoring device designed for two-wheelers. It detects crashes, harsh braking, and riding anomalies directly on the hardware in real time. Built on an Arduino Nano 33 BLE Sense, it combines onboard IMU sensor analysis with an external GPS module to log location coordinates during incidents.',
    highlights: [
      'Lightweight TinyML inference on Arduino Nano 33 BLE Sense',
      'Motion and behavior tracking via onboard IMU',
      'Real-time location logging with external GPS module',
    ],
    image: '/images/RiderGuard.jpg',
    tags: ['TinyML', 'Arduino Nano 33', 'IMU', 'GPS', 'C/C++'],
    repo: 'https://github.com/srividya2104/Rider-Guard-main',
  },
]

export const projectTaps = projects.map((_, index) => .815 + index * .021)

export function fromSkillsProgress(progress) {
  if (progress <= SKILLS_START) return progress
  return SKILLS_START + (progress - SKILLS_START) * (PROJECTS_START - SKILLS_START) / (1 - SKILLS_START)
}
