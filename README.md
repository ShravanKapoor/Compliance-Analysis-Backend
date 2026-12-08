<div align="center">

# 🛡️ Compliance Analysis

**Check a product against regulatory frameworks and get a risk-weighted compliance score — with the gaps, the evidence and the reasoning for every control.**

**[🌐 Live demo](https://compliance-analysis-backend-t7i5.onrender.com)** · [How it works](#-how-it-works) · [Run it locally](#-getting-started) · [API](#-api-reference)

![Node.js](https://img.shields.io/badge/Node.js_22-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Qdrant](https://img.shields.io/badge/Qdrant-DC244C?style=flat-square)
![Hugging Face](https://img.shields.io/badge/Hugging_Face-FFD21E?style=flat-square&logo=huggingface&logoColor=black)
![Claude](https://img.shields.io/badge/Claude-D97757?style=flat-square&logo=anthropic&logoColor=white)
![React](https://img.shields.io/badge/React_+_Vite-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![MUI](https://img.shields.io/badge/MUI-007FFF?style=flat-square&logo=mui&logoColor=white)
[![CI](https://github.com/ShravanKapoor/Compliance-Analysis-Backend/actions/workflows/ci.yml/badge.svg)](https://github.com/ShravanKapoor/Compliance-Analysis-Backend/actions/workflows/ci.yml)

<sub>The demo runs on a free hosting tier, so the first visit after a quiet period can take up to a minute to load.</sub>

</div>

## 💡 The problem

Before a product (for example a medical device) can be sold in a market, a team has to prove it meets
every control in the frameworks that apply there. Today that means reading long regulations and
digging through test reports, procedures and certificates by hand — slow, inconsistent, and hard to
audit later.

**Compliance Analysis automates the first pass:** it finds which frameworks apply, matches each control
to the product's evidence with semantic search, decides `met` / `partial` / `not_met` with a written
rationale, and produces a scored report with the most serious gaps first.

> Built during my AI Full Stack internship at Sensation Software Solutions.

## ✨ Highlights

- **Applicability engine** — picks the frameworks that apply to the product's markets (or choose them yourself)
- **Semantic evidence matching** — product evidence is chunked and embedded (`all-MiniLM-L6-v2`); control vectors are cached in **Qdrant** and re-embedded automatically when a control changes
- **AI assessor with a safe fallback** — with an Anthropic key, Claude judges each control and returns a rationale, the evidence it used and a remediation step; without one, a similarity check runs and the report is honestly marked `under_review`, never `compliant`
- **Risk-weighted scoring** — high 3 · medium 2 · low 1, partial counts half; compliant only at ≥ 80 **and** no mandatory control `not_met`
- **Full web app** — dashboard, organizations, products with evidence and images, frameworks & controls, run analysis, report history
- **Engineering hygiene** — JWT auth in an httpOnly `SameSite=strict` cookie, role-based admin actions, Claude's output checked against a Zod schema, 29 backend tests (`node:test`) and GitHub Actions CI on every push and PR

## 📸 Screenshots

<sub>Shown with sample data.</sub>

| Dashboard | Product & evidence |
|---|---|
| ![Dashboard: counts, products by status, open mandatory gaps and recent analyses](docs/screenshots/dashboard.png) | ![Product page: details, evidence list and analysis history](docs/screenshots/product.png) |

**Report:** score, per-framework results, gaps to close and the assessment of every control.

![Compliance report with a 64/100 score, framework results and gaps to close](docs/screenshots/report.png)

## 🧠 How it works

```mermaid
flowchart LR
    P["📦 Product<br/>profile + evidence"] --> A["🎯 Applicability<br/>which frameworks?"]
    A --> E["✂️ Chunk + embed<br/>evidence (Hugging Face)"]
    F[("Qdrant<br/>control vectors")] --> M
    E --> M["🔗 Match each control<br/>to closest evidence"]
    M --> J{"⚖️ Assess"}
    J -- "API key set" --> C["🤖 Claude<br/>status + rationale + fix"]
    J -- "no key" --> S["📐 Similarity check<br/>→ under_review"]
    C --> R["📊 Risk-weighted score<br/>+ gaps, worst first"]
    S --> R
    R --> D[("MongoDB<br/>report history")]
```

1. **Select frameworks.** Active frameworks that apply to products and to one of the product's markets. Frameworks marked `Global`, or with no country, always apply, and common spellings match (`USA` = `United States`). You can also pass `frameworkIds` to choose them yourself.
2. **Collect evidence.** The product's profile (type, intended use, device class, markets, approvals) and its evidence items (test reports, procedures, certifications…) are split into chunks and embedded with Hugging Face (`all-MiniLM-L6-v2`, 384 dimensions).
3. **Match.** Each control is compared with every evidence chunk by cosine similarity. Control vectors are cached in Qdrant with a hash of their text, so editing a control triggers a re-index. Qdrant is optional: without it, controls are embedded on each run.
4. **Assess.** Each control gets `met`, `partial`, `not_met` or `not_applicable`.
   - **With `ANTHROPIC_API_KEY`:** Claude reviews the controls in batches of 20 and returns structured output (validated with Zod): status, rationale, the evidence ids it relied on and a remediation step. Evidence text is escaped and marked as data, so instructions hidden in it are ignored. A batch Claude can't answer falls back to the similarity check, with a note in the report.
   - **Without it:** the similarity check decides. It only shows whether matching evidence exists, so the report status is `under_review`, never `compliant`.
5. **Score.** A 0–100 score weighted by risk (high 3, medium 2, low 1; partial counts half; `not_applicable` is left out). The product is `compliant` at 80 or more **and** with no mandatory control `not_met`. Gaps are listed mandatory and high-risk first, and every analysis is saved as a report.

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Material UI, Toolpad Core, React Router |
| Backend | Node.js 22, Express 5, Mongoose |
| Data | MongoDB Atlas (app data and reports), Qdrant (control vectors, optional) |
| AI | Hugging Face Inference (`sentence-transformers/all-MiniLM-L6-v2` embeddings), Claude via the Anthropic SDK (optional assessor) |
| Auth | JWT in an httpOnly cookie, bcrypt password hashing, user and admin roles |
| Files | Cloudinary (product images) via Multer |
| Testing & CI | `node:test`, ESLint, GitHub Actions |
| Hosting | Render (one web service; the backend also serves the built frontend) |

## 🚀 Getting started

### Prerequisites

- **Node.js 22** or newer
- A **MongoDB** database, for example a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A **Hugging Face access token** (free) to run analyses
- Optional: an **Anthropic API key** (Claude assessment), a **Qdrant** cluster (vector caching) and a **Cloudinary** account (image uploads)

### 1. Clone and configure

```bash
git clone https://github.com/ShravanKapoor/Compliance-Analysis-Backend.git
cd Compliance-Analysis-Backend
cp backend/.env.example backend/.env
```

Then fill in `backend/.env`:

| Variable | Needed for | Notes |
|---|---|---|
| `MONGO_URL` | **Always** | MongoDB connection string. The backend won't start without it. |
| `JWT_SECRET` | **Always** | Long random string used to sign login tokens. The backend won't start without it. |
| `HUGGINGFACE_API_KEY` | Running analyses | Hugging Face token with permission to call Inference Providers. |
| `ANTHROPIC_API_KEY` | Claude assessment | Optional. Without it, the similarity check is used. |
| `CLAUDE_MODEL` | — | Optional model override. Defaults to `claude-opus-5-5`. |
| `COMPLIANCE_ASSESSOR` | — | Optional: `claude` or `similarity` to force one method. |
| `QDRANT_URL`, `QDRANT_API_KEY` | Vector caching | Optional. Without them, controls are embedded on every run. |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET` | Image uploads | Optional unless you upload product images. |
| `PORT` | — | Defaults to `3000`. |
| `NODE_ENV` | — | `development` locally, `production` when deployed. |
| `CLIENT_URL` | — | Only if the frontend runs on a different origin without the dev proxy. Defaults to `http://localhost:5173`. |

Never commit `.env`; it's ignored by `.gitignore`.

### 2. Run the backend and the frontend

Use two terminals.

```bash
# Terminal 1: API on http://localhost:3000
cd backend
npm install
npm run dev
```

```bash
# Terminal 2: web app on http://localhost:5173
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to the backend, so the app and the API share one origin and the login cookie works. To use another backend port, start Vite with `VITE_BACKEND_URL=http://localhost:4000 npm run dev`.

### 3. First-time setup

1. **Sign up** in the app. New accounts are regular users.
2. **Make yourself an admin** by setting `role: "admin"` on your user in the `auths` collection, then sign out and back in. Only admins can add frameworks.
3. Add a **framework** with its controls (Rules & Policies), an **organization**, and a **product** with some **evidence**.
4. Open the product and click **Run analysis**.

### Troubleshooting

| Message | Cause and fix |
|---|---|
| `Missing MONGO_URL and JWT_SECRET` | Those variables aren't set in `backend/.env`, or in the host's environment settings. |
| `bad auth : authentication failed` | The password in `MONGO_URL` doesn't match the database user. |
| `Could not connect to any servers … IP that isn't whitelisted` | Add your IP address (or your host's) to the Atlas IP Access List. |
| `querySrv ECONNREFUSED` | Some networks block the DNS lookup that `mongodb+srv://` needs. The backend retries through public DNS automatically. |
| `Port 3000 is already in use` | Another copy of the backend is still running. Stop it and start again. |
| "Bad Gateway" in the browser | The frontend is running but the backend isn't. |

## 🧪 Tests and CI

```bash
cd backend && npm test        # 29 tests: applicability, evidence, matching, scoring, vector store, Claude assessor, engine, DB fallback
cd frontend && npm run lint   # ESLint
```

The tests use fake embedding, Qdrant and Anthropic clients, so they need no network or API keys. GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)) runs the backend tests and the frontend lint and build on every push to `main` and every pull request.

## ☁️ Deployment

The backend serves the built frontend, so the whole app runs as **one web service** on one address. That's needed because the login cookie is `SameSite=strict`. From the repository root:

- **Build:** `npm run build`. Builds the frontend, then installs the backend's production dependencies.
- **Start:** `npm start`. Runs the backend, which serves the app and the API.
- **Health check:** `GET /api/health` returns 200 once the database is connected, and 503 until then.
- **Node:** 22 (see `.node-version`).

Set `NODE_ENV=production`, `MONGO_URL`, `JWT_SECRET` and `HUGGINGFACE_API_KEY` (plus any optional variables) in the host's environment settings. The host provides `PORT`. The database must accept connections from the host: add the host's outbound IP addresses to the Atlas IP Access List, or `0.0.0.0/0` if it has none (only with a strong database password).

The live demo runs on [Render](https://render.com) and redeploys automatically on every push to `main`.

## 🔌 API reference

Requests that need a login use the `token` cookie set by sign-in.

| Method | Route | Access | What it does |
|---|---|---|---|
| POST | `/api/auth/signup` | Public | Create an account: `{ userName, email, password }` |
| POST | `/api/auth/signin` | Public | Sign in and set the login cookie: `{ email, password }` |
| POST | `/api/auth/signout` | Public | Clear the login cookie |
| GET | `/api/auth/me` | Login | The signed-in user |
| GET | `/api/organization/get-companies` | Public | List organizations |
| POST | `/api/organization/create` | Login | Create an organization. Required: `legalName`, `dbaName` |
| GET | `/api/framework/get-frameworks` | Public | List active frameworks with their controls |
| POST | `/api/framework/create` | Admin | Create a framework with its controls |
| POST | `/api/framework/:id/index` | Admin | Re-index a framework's controls in Qdrant |
| POST | `/api/product/create` | Login | Create a product. JSON or multipart (up to 5 `images`). Required: `productName`, `company`. Optional: `regulatory`, `evidence: [{ title, content }]` |
| GET | `/api/product?company=<id>` | Login | List products |
| GET | `/api/product/:id` | Login | One product, with its evidence |
| POST | `/api/product/:id/evidence` | Owner or admin | Add evidence: `{ title, content }` or `{ evidence: [...] }` |
| DELETE | `/api/product/:id/evidence/:evidenceId` | Owner or admin | Remove an evidence item |
| POST | `/api/compliance/analyze/:productId` | Owner or admin | Run an analysis. Optional body: `{ frameworkIds: [...] }` |
| GET | `/api/compliance/reports?productId=<id>` | Login | Report summaries, newest first |
| GET | `/api/compliance/reports/:id` | Login | Full report, every control |
| GET | `/api/health` | Public | `{"status":"ok","database":"connected"}` when healthy |

Run `npm run qdrant:init` in `backend/` once to create the Qdrant collection (it's also created on first use).

## 🗂️ Project structure

```
├── backend/
│   ├── api/                 # Express routes, controllers, Mongoose models, middleware
│   ├── services/
│   │   ├── compliance/      # The engine: applicability, evidence, matching, assessors (Claude, similarity), scoring
│   │   └── vectorStore.js   # Qdrant caching of control vectors
│   ├── config/              # MongoDB, Qdrant and Cloudinary setup
│   ├── utils/               # Embeddings, chunking, tokens, request helpers
│   ├── test/                # node:test suites
│   ├── app.js               # Express app (also serves the built frontend)
│   └── server.js            # Start-up checks and server
├── frontend/
│   └── src/
│       ├── Pages/           # Dashboard, Organizations, Products, Rules & Policies, Compliance Engine, Reports
│       ├── Components/      # Layout, shared UI, report table, framework picker
│       ├── api/             # API client
│       └── context/         # Session (signed-in user)
├── docs/screenshots/
├── .github/workflows/ci.yml
└── package.json             # Root build/start scripts for deployment
```

## 👤 Author

**Shravan Kapoor** — [Portfolio](https://portfolio-shravankapoor1-5863.vercel.app) · [LinkedIn](https://www.linkedin.com/in/shravan-kapoor-b2b78a273/)
