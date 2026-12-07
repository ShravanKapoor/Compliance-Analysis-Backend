<div align="center">

# 🛡️ Compliance Analysis

**Check a product against regulatory frameworks and get a risk-weighted compliance score — with the gaps, the evidence and the reasoning for every control.**

![Node.js](https://img.shields.io/badge/Node.js_22-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Qdrant](https://img.shields.io/badge/Qdrant-DC244C?style=flat-square)
![Hugging Face](https://img.shields.io/badge/Hugging_Face-FFD21E?style=flat-square&logo=huggingface&logoColor=black)
![Claude](https://img.shields.io/badge/Claude-D97757?style=flat-square&logo=anthropic&logoColor=white)
![React](https://img.shields.io/badge/React_+_Vite-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![MUI](https://img.shields.io/badge/MUI-007FFF?style=flat-square&logo=mui&logoColor=white)
[![CI](https://github.com/ShravanKapoor/Compliance-Analysis-Backend/actions/workflows/ci.yml/badge.svg)](https://github.com/ShravanKapoor/Compliance-Analysis-Backend/actions/workflows/ci.yml)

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

- **Applicability engine** — picks the frameworks that apply to the product's type and markets (or choose them yourself)
- **Semantic evidence matching** — product evidence is chunked and embedded (`all-MiniLM-L6-v2`); control vectors are cached in **Qdrant** and re-embedded automatically when a control changes
- **AI assessor with a safe fallback** — with an Anthropic key, Claude judges each control and returns a rationale, the evidence it used and a remediation step; without one, a similarity check runs and the report is honestly marked `under_review`, never `compliant`
- **Risk-weighted scoring** — high 3 · medium 2 · low 1, partial counts half; compliant only at ≥ 80 **and** no mandatory control `not_met`
- **Full web app** — dashboard, organizations, products with evidence and images, frameworks & controls, run analysis, report history
- **Engineering hygiene** — JWT auth in an httpOnly `SameSite=strict` cookie, role-based admin actions, Claude's output checked against a Zod schema, ~30 backend tests (`node:test`) and GitHub Actions CI on every push and PR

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

## 📸 Screenshots

<!-- Add 2–3 screenshots here: Dashboard, Compliance Engine, Report detail -->
<!-- ![Dashboard](docs/dashboard.png) -->

---

## 🗂️ Repository layout


| Folder | What it is | Stack |
|---|---|---|
| `backend/` | REST API: auth, organizations, frameworks, products; vector search for compliance matching | Node.js, Express, MongoDB, Qdrant, Cloudinary, Hugging Face |
| `frontend/` | Web app | React, Vite, MUI |

## 🚀 Running locally

Backend (port 3000 by default):

```bash
cd backend
cp .env.example .env   # then fill in your own values
npm install
npm run dev
```

Frontend (Vite dev server, port 5173 by default):

```bash
cd frontend
npm install
npm run dev
```

Never commit `.env`; it is ignored by `.gitignore`.

In development the frontend's Vite server forwards `/api` requests to the backend on port 3000, so the app and the API share one origin and the login cookie works. To point it at another backend port, start Vite with `VITE_BACKEND_URL=http://localhost:4000 npm run dev`. In production, serve the built frontend (`npm run build`, output in `frontend/dist`) and the API from the same site, for example by routing `/api` to the backend. The login cookie is `SameSite=strict`, so a frontend on a different site can't sign in.

## ☁️ Deploying

The backend serves the built frontend, so the whole app runs as **one web service** on one address (needed for the `SameSite=strict` login cookie). From the repository root:

- **Build:** `npm run build`. Installs and builds the frontend, then installs the backend's production dependencies.
- **Start:** `npm start`. Runs the backend, which serves the app and the API.
- **Health check:** `GET /api/health` returns 200 once the database is connected, and 503 until then.
- **Node:** 22 (see `.node-version`).

Environment variables on the host: `NODE_ENV=production`, `MONGO_URL`, `JWT_SECRET`, `HUGGINGFACE_API_KEY`, plus the optional ones from `backend/.env.example`. The host sets `PORT`. `CLIENT_URL` isn't needed, because the app and the API share an origin.

The database must accept connections from the host: add the host's outbound IP addresses to the Atlas IP Access List, or `0.0.0.0/0` if it has none (only with a strong database password).

GitHub Actions (`.github/workflows/ci.yml`) runs the backend tests and the frontend lint and build on every push to `main` and every pull request.

## 🖥️ Frontend pages

| Page | What it's for |
|---|---|
| Dashboard | Headline counts, products by status, open mandatory gaps, recent analyses, and a getting-started checklist |
| Organizations | List and add companies |
| Products | List and add products (with images and a first evidence item); open a product to manage its evidence, run an analysis and see its history |
| Rules & Policies | Frameworks and their controls; admins add frameworks and re-index them |
| Compliance Engine | Pick a product and frameworks, and run an analysis |
| Reports | Every analysis; open one for the score, gaps and the result, reasoning and evidence for each control |

Sign-up creates a regular user. To make someone an admin, set `role: "admin"` on their user in MongoDB.

Backend tests: `cd backend && npm test`

## ⚙️ Compliance engine in detail

The engine checks a product against the controls of every framework that applies to it and produces a scored report.

1. **Select frameworks.** Active frameworks that apply to products and to one of the product's markets (frameworks marked `Global`, or with no country, always apply). You can also pass `frameworkIds` to choose them yourself.
2. **Collect evidence.** The product's profile (type, intended use, device class, markets, approvals) plus its evidence items (test reports, procedures, certifications...) are split into chunks and embedded with Hugging Face (`all-MiniLM-L6-v2`).
3. **Match.** Each control is compared with every evidence chunk. Control vectors are cached in Qdrant and re-embedded automatically when a control changes. Without Qdrant they are embedded on each run.
4. **Assess.** Each control gets a status: `met`, `partial`, `not_met` or `not_applicable`.
   - **With `ANTHROPIC_API_KEY`:** Claude reads the closest evidence and decides, with a rationale, the evidence it relied on and a remediation step.
   - **Without it:** an evidence-similarity check decides. This only shows whether matching evidence exists, so the report status is `under_review`, not `compliant`.
5. **Score.** A 0-100 score weighted by risk (high 3, medium 2, low 1; partial counts half). The product is `compliant` when the score is at least 80 and no mandatory control is `not_met`. The report lists the gaps, most serious first.

### 🔌 API

All routes need the login cookie.

| Method | Route | What it does |
|---|---|---|
| POST | `/api/product/create` | Create a product. JSON or multipart (up to 5 `images`). Required: `productName`, `company`. Optional: `regulatory`, `evidence: [{ title, content }]` |
| GET | `/api/product?company=<id>` | List products |
| GET | `/api/product/:id` | One product, with its evidence |
| POST | `/api/product/:id/evidence` | Add evidence: `{ title, content }` or `{ evidence: [...] }` (owner or admin) |
| DELETE | `/api/product/:id/evidence/:evidenceId` | Remove an evidence item (owner or admin) |
| POST | `/api/compliance/analyze/:productId` | Run an analysis. Optional body `{ frameworkIds: [...] }` (owner or admin) |
| GET | `/api/compliance/reports?productId=<id>` | Report summaries, newest first |
| GET | `/api/compliance/reports/:id` | Full report, every control |
| POST | `/api/framework/:id/index` | Re-index a framework's controls in Qdrant (admin) |

Run `npm run qdrant:init` once to create the Qdrant collection (it is also created on first use).

## 👤 Author

**Shravan Kapoor** — [Portfolio](https://portfolio-shravankapoor1-5863.vercel.app) · [LinkedIn](https://www.linkedin.com/in/shravan-kapoor-b2b78a273/)
