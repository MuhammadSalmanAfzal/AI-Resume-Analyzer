# 🎯 JobMatch — AI-Based Resume Analyzer & Job Matching System

A full-stack **AI-Based Resume Analyzer & Job Matching Platform** built with **React 18**, **Vite**, **Bootstrap 5**, **Node.js**, **Express 5**, **PostgreSQL**, and **JWT Authentication**. It parses uploaded resumes (`PDF`, `DOCX`, `TXT`), extracts technical skills using NLP matching, analyzes resume completeness, and ranks job openings with real-time compatibility scores.

---

## 🌟 Key Features

### 📄 Resume Parsing & NLP Analysis
* **Multi-Format Upload:** Supports `.pdf` (via `unpdf`), `.docx` (via `mammoth`), and `.txt` files up to 2MB, or direct text paste.
* **Automated Skill Extraction:** Detects technical skills from resume text and normalizes them against a curated skills taxonomy.
* **Resume Completeness Audit:** Evaluates sections (contact info, education, experience, skills) and generates actionable improvement feedback.
* **Original File Storage & Download:** Stores uploaded resume files in PostgreSQL (`BYTEA`) for instant re-download.

### 🎯 Smart Job Matching & Recommendations
* **Weighted Compatibility Scoring:** Computes match percentages between a candidate's profile/resume skills and job requirements.
* **Skill Gap Breakdown:** Clearly highlights **Matched Skills** vs. **Missing Skills** for each job listing.
* **Persistent Match History:** Saves calculated scores per user and job in PostgreSQL (`match_results`).
* **Job Explorer:** Browse seeded job listings with category, city, and keyword filters.

### 👤 User Profiles & Authentication
* **JWT Authentication:** Secure user registration and login with `bcryptjs` password hashing.
* **Profile Management:** Manage contact details, bio, manual skills, **Education**, and **Work Experience** records.

---

## 🏗️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, React Router v6, Vite 6, Bootstrap 5 |
| **Backend** | Node.js, Express 5, Multer, `unpdf`, `mammoth`, JWT, `bcryptjs` |
| **Database** | PostgreSQL (`pg` connection pool) |
| **Deployment** | Vercel (Frontend & Serverless Express API) + Neon PostgreSQL |

---

## 📁 Project Structure

```text
jobmatch/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── Account.jsx     # Profile, Education, Experience & Resume upload/download
│   │   ├── Matching.jsx    # Job listings & AI match score dashboard
│   │   ├── Public.jsx      # Home & Authentication (Login/Register)
│   │   ├── ui.jsx          # Shared API client (VITE_API_URL) & UI components
│   │   └── main.jsx        # Router & app shell
│   ├── vercel.json         # SPA rewrite rules for Vercel
│   └── vite.config.js      # Local dev proxy (/api -> localhost:5000)
└── server/                 # Express REST API & NLP engine
    ├── api/index.js        # Vercel serverless entry point
    ├── index.js            # Express routes, JWT auth & Multer upload
    ├── nlp.js              # Skill extraction, resume analyzer & job matcher
    ├── data.js             # Curated skills & sample job listings
    ├── schema.sql          # PostgreSQL relational schema
    ├── seed.js             # Database schema + job seeding script
    ├── vercel.json         # Vercel Node build/route config
    └── .env.example        # Environment variable template
```

---

## 🔌 REST API Endpoints

* `GET /api/health` — API health check
* `GET /api/stats` — Platform statistics (jobs, users, tracked skills)
* `GET /api/jobs` — List all available job postings
* `POST /api/auth/register` — Register a new user account
* `POST /api/auth/login` — Authenticate user & issue JWT token
* `GET /api/profile` / `PUT /api/profile` — Retrieve or update user profile & skills
* `POST / PUT / DELETE /api/education` — Manage education history
* `POST / PUT / DELETE /api/experience` — Manage work experience history
* `POST / GET / DELETE /api/resume` — Upload, analyze, retrieve, or delete resume
* `GET /api/resume/file` — Download original uploaded resume file
* `GET /api/matches` — Compute and return ranked job matches with skill gaps

---

## 🚀 Getting Started Locally

### 1. Setup Backend
```bash
cd server
npm install
cp .env.example .env
# Update DATABASE_URL and JWT_SECRET in server/.env

npm run seed   # Creates PostgreSQL tables and seeds job listings
npm start      # Starts API at http://localhost:5000
```

### 2. Setup Frontend
```bash
cd client
npm install
npm run dev    # Starts Vite dev server at http://localhost:5173
```

---

## 🌐 Production Deployment (Vercel + Neon)

1. **Database (Neon):** Create a free PostgreSQL database on [neon.tech](https://neon.tech) and run `npm run seed` against your Neon `DATABASE_URL`.
2. **Backend (Vercel):** Import the repo with Root Directory `server`, set `DATABASE_URL`, `JWT_SECRET`, and `CLIENT_URL`, and deploy.
3. **Frontend (Vercel):** Import the repo with Root Directory `client`, set `VITE_API_URL` (Type: `Config`) to `<your-backend-url>/api`, and deploy.
