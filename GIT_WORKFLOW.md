# CINDER Git Collaboration Workflow (3-Developer Team)

This guide defines the branching, commit, and pull-request workflow for our 3-developer BMSCE Full Stack Development team (`26CS3AEFSD` / `23CS3AEFWD`).

## Developer Ownership & Branches

| Developer | Branch | Primary Ownership |
| :--- | :--- | :--- |
| **Developer 1** (Front-End & UX Integration Lead) | `feature/dev1-frontend` | `/client/src/` (Contexts, REST services, AuthModal, Modals, Layout, SDG badges, Print Certificate, Pages) |
| **Developer 2** (Backend & Database Engineer) | `feature/dev2-backend` | `/server/models/`, `/server/controllers/`, `/server/routes/`, `/server/services/geoService.js`, `seed.js` |
| **Developer 3** (AI, Security & DevOps Engineer) | `feature/dev3-ai-security-devops` | `geminiService.js`, `fallbackEngine.js`, `CopilotDrawer.jsx`, Helmet/CORS/RateLimit/Validation, `api.test.js`, `render.yaml`, `vercel.json`, Postman |

---

## Conventional Commit Plan (Minimum 3 Commits per Branch)

### 1. `feature/dev2-backend`
1. `feat(db): define Mongoose schemas with 2dsphere geospatial indexes`
2. `feat(api): implement auth, exchanges ($geoNear), hardware bids, jobs, and impact controllers`
3. `feat(seed): add idempotent seed script with demo accounts and mock data`

### 2. `feature/dev1-frontend`
1. `feat(client): add HTTP client wrapper, AuthContext, and REST service layer`
2. `feat(ui): build AuthModal with demo role switcher and inline per-field validation`
3. `feat(pages): wire Dashboard, Matchmaker, Marketplace, and Jobs to live APIs with optimistic bids and printable PDF certificate`

### 3. `feature/dev3-ai-security-devops`
1. `feat(ai): implement Gemini 2.5 Flash service with 10s timeout and deterministic fallback engine`
2. `feat(security): add Helmet, CORS whitelist, express-rate-limit, and input sanitization`
3. `test(api): add Supertest integration suite, Postman collection, and Vercel/Render deploy configs`

---

## PR Merge Order into `main`

1. **Merge #1**: `feature/dev2-backend` → `main` (establishes database models, seed script, and REST contract).
2. **Merge #2**: `feature/dev3-ai-security-devops` → `main` (layers security middleware, Gemini AI + fallback, and automated tests).
3. **Merge #3**: `feature/dev1-frontend` → `main` (wires React client to all verified endpoints and runs final `npm test` + `npm --prefix client run build`).
