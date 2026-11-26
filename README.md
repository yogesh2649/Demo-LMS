# 🎓 EduNexus LMS — Powered by SuperShelf PDF Engine

> A high-performance, single-page Learning Management System (LMS) application integrated directly with **SuperShelf** to securely fetch, authenticate, and display DRM-protected curriculum PDFs and textbooks using scoped SuperShelf API keys.

---

## 🌟 Key Features

1. **SuperShelf Cloud API Integration**:
   - Fetches organization documents via `GET /api/v1/documents` authenticated with `X-API-Key: ss_live_...`.
   - Generates cryptographically signed HMAC-SHA256 viewing tokens on demand via `POST /api/v1/tokens/generate`.
   - Pre-configured with built-in development API keys and Vite reverse proxy (`/supershelf-proxy`) to eliminate browser CORS restrictions.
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

| Parameter | Default Value | Notes |
| :--- | :--- | :--- |
| **SuperShelf API Key** | `ss_live_64656661756c745f73757065725f7368` | Scopes: `documents:read`, `tokens:create` |
| **Server Base URL** | `http://localhost:4000` | Or custom deployment URL (Render / Vercel) |
| **Vite Dev Proxy** | Enabled (`/supershelf-proxy`) | Eliminates browser CORS during development |
| **Token TTL** | 86,400 seconds (24 Hours) | Configurable per exam or assignment |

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
