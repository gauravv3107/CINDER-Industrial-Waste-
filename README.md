# CINDER — Industrial Waste Heat & Circular Hardware Marketplace

**CINDER** is a B2B Thermal Energy and Circular Hardware Marketplace for AI Data Centers, built as a layered **MERN + Gemini AI** full-stack application.

## 5-Minute Local Setup

1. **Install dependencies** (root, client, and server):
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

2. **Configure environment variables**:
   - Server env is at `server/.env` (see `server/.env.example`).
     - If `MONGODB_URI` is left blank in development, the server automatically starts an in-memory `MongoMemoryServer` and seeds demo data on boot.
     - To enable live Gemini AI responses, paste your key from [aistudio.google.com](https://aistudio.google.com) into `server/.env`:
       ```env
       GEMINI_API_KEY=your_key_here
       GEMINI_MODEL=gemini-2.5-flash
       ```
     - **Without a Gemini key**, all AI endpoints (`/api/ai/rationale`, `/api/ai/job-compat`, `/api/ai/copilot`) run seamlessly via the deterministic `fallbackEngine.js`.
   - Client env is at `client/.env` (see `client/.env.example`).

3. **Seed the database** (idempotent; pass `--reset` to wipe & reload):
   ```bash
   npm --prefix server run seed
   ```

4. **Start backend + frontend concurrently**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5001/api/health`

5. **Run automated backend tests**:
   ```bash
   npm test
   ```

---

## Seeded Demo Accounts (Demo-Only)

Use the **One-Click Demo Role Switcher** in the Sign In modal, or sign in manually with these seeded demo-only credentials (password stored in `server/seed.js` for academic demonstration only):

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Data Center Operator** (`operator`) | `operator@cinder.demo` | `CinderDemo2026!` | Full CRUD on Thermal Exchanges & Hardware listings |
| **Industrial Heat Buyer** (`buyer`) | `buyer@cinder.demo` | `CinderDemo2026!` | Browse, place/withdraw optimistic bids, request intros |
| **Green Technician** (`technician`) | `tech@cinder.demo` | `CinderDemo2026!` | Browse jobs, run AI resume compatibility, apply to jobs |

---

## Architecture & Deployment

- **Frontend (`/client`)**: React 18, Vite 5, Tailwind 3, Recharts, Lucide Icons — deployable to **Vercel** (`client/vercel.json`).
- **Backend (`/server`)**: Node.js, Express, Mongoose (`2dsphere` `$geoNear`), Helmet, CORS, Rate Limiting, `express-validator`, `@google/generative-ai` — deployable to **Render** (`render.yaml`).
- **Database**: MongoDB Atlas (with automatic `mongodb-memory-server` fallback for local dev/testing).
- **API Testing**: Import `CINDER.postman_collection.json` and `CINDER.postman_environment.json` into Postman.
