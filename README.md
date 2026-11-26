# 🎓 EduNexus LMS — Powered by SuperShelf PDF Engine

> A high-performance, single-page Learning Management System (LMS) application integrated directly with **SuperShelf** to securely fetch, authenticate, and display DRM-protected curriculum PDFs and textbooks using scoped SuperShelf API keys.

---

## 🌟 Key Features

1. **SuperShelf Cloud API Integration**:
   - Fetches organization documents via `GET /api/v1/documents` authenticated with `X-API-Key: ss_live_...`.
   - Generates cryptographically signed HMAC-SHA256 viewing tokens on demand via `POST /api/v1/tokens/generate`.
   - API calls go through the LMS proxy (`/supershelf-proxy`), which adds the SuperShelf API key on the server so it never reaches the browser.
   - Built-in fallback cache with authentic curriculum documents (e.g. *Grade 7 Computational Thinking & AI*, *SuperShelf Enterprise Security Architecture*, and *Distributed Systems*).

2. **Zero-Trust Canvas PDF Reader**:
   - Streamed vector rendering directly onto HTML5 canvas with forensic student watermarks (e.g. `Jane Cooper (STU-2026-8492) • CS-401 • 2026-11-25`).
   - Anti-screenshot defense: automatically blurs canvas in 0ms on screenshot triggers (`PrintScreen`, `Win + Shift + S`, `Ctrl + P`) to deter piracy.
   - Interactive reading controls: page thumbnail jump, zoom in/out/fit (75%–175%), and full-screen mode.
   - Persistent Student Study Notes scratchpad auto-saved to browser `localStorage` per document.

3. **Curriculum & Course Management**:
   - Course syllabi mapped to SuperShelf reading materials (*CS-401: Cloud Security*, *AI-107: Computational Thinking & AI*, *SE-204: Software Design*, *BUS-310: Technology Strategy*).
   - Track lesson progress and reading milestones across modules.

4. **Background API Authentication**:
   - All SuperShelf API interactions and HMAC token generation are handled securely in the background using environment variables in `.env`.
   - No sensitive API credentials or engine management tools are exposed to students or instructors in the user interface.

---

## 🚀 Quickstart

### 1. Start the SuperShelf Server (if running locally)
In your SuperShelf directory:
```bash
cd D:\supershelf\server
npm start
# Runs SuperShelf API on http://localhost:4000
```

### 2. Start the LMS Single Page Application
In `Demo-LMS`:
```bash
npm run dev
# Launches LMS SPA on http://localhost:5174
```

Open your browser to [http://localhost:5174](http://localhost:5174).

### 3. Build for Production
```bash
npm run build
npm run preview
```

---

## 🔐 SuperShelf API Configuration

Copy `.env.example` to `.env` and fill it in:

| Variable | Bundled into browser JS? | Notes |
| :--- | :--- | :--- |
| `SUPERSHELF_API_KEY` | **No** (server only) | Key from the SuperShelf server below, with the `Read documents` and `Create viewing tokens` permissions |
| `VITE_SUPERSHELF_BASE_URL` | Yes | The SuperShelf server the key was created on, e.g. `https://super-shelf-pdf-viewer.vercel.app` |
| `VITE_SUPERSHELF_USE_PROXY` | Yes | Keep `true` so API calls go through the LMS proxy |

The browser never sees the API key. It calls `/supershelf-proxy/*` on the LMS's own server, which adds the key and forwards
only the calls the LMS needs (list/read documents, view/download a document, create a viewing token):

- **`npm run dev` / `npm run preview`:** the Vite server is the proxy (`vite.config.js`).
- **Production on Vercel:** the function in `api/supershelf-proxy.js` is the proxy (`vercel.json` routes `/supershelf-proxy/*` to it).
  In the Vercel project, set `SUPERSHELF_API_KEY` and `VITE_SUPERSHELF_BASE_URL` under **Settings → Environment Variables**, then redeploy.

The LMS has no sign-in of its own, so anyone who can open the deployed site can use these proxied calls. The key itself stays secret
and can be revoked in SuperShelf at any time.

---

## 📁 Project Architecture

```
Demo-LMS/
├── index.html                   # HTML entry point with dark theme
├── package.json                 # React 18, Vite 5, Tailwind CSS, Lucide icons
├── vite.config.js               # Dev server with /supershelf-proxy reverse proxy
├── tailwind.config.js           # Indigo & slate palette with glassmorphism
├── src/
│   ├── main.jsx                 # Application bootstrapper
│   ├── App.jsx                  # Main SPA shell & view router
│   ├── index.css                # Tailwind directives & DRM blur animations
│   ├── constants.js             # Initial state, courses, and mock fallbacks
│   ├── services/
│   │   └── supershelfService.js # SuperShelf API client, token minter & event logger
│   ├── context/
│   │   └── LmsContext.jsx       # State management for credentials, docs & progress
│   └── components/
│       ├── Navbar.jsx           # Top header, search & student/faculty switcher
│       ├── Sidebar.jsx          # Tab navigation & SuperShelf gateway card
│       ├── DashboardView.jsx    # Welcome overview, stats & continue reading
│       ├── CoursesView.jsx      # Course curriculum linked to SuperShelf PDFs
│       ├── LibraryView.jsx      # Document catalog & reading launcher
│       ├── ReaderView.jsx       # Zero-trust canvas reader with anti-capture DRM
│       └── AnalyticsView.jsx    # Reading dwell time & curriculum progress
```
