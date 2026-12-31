# BriefReady — Fact-First Project Brief Reviewer

**BriefReady** is a web application that turns informal, vague client project requests (from WhatsApp, Slack, or email) into clear, editable project briefs—**without silently inventing unstated details**.

It separates **Confirmed** facts, **Unclear** wording, and **Missing** decisions, anchors every review alongside the original quoted request, adapts deliverables checklists to the detected project type (Website, Mobile App, Game, Software, etc.), and generates prioritized questions ready to send back to the client.

---

## Live Links
- **Live App (Frontend):** `https://brief-ready-zhqd.onrender.com`
- **API (Backend):** `https://briefready-tdid.onrender.com`

---

## Features Completed
- **Landing Page & Navigation:** Dark glassmorphic hero view with custom `BriefReady` SVG brand logo, live sample preview card, and **Let's Start** flow.
- **Multi-Language Input Support:** Accepts project requests in English, Telugu, Tamil, Hindi, Tenglish, Hinglish, and mixed-script chats—keeping exact quotes verbatim in the original language while keeping briefs and checklists clear in English.
- **Quick-Load Multi-Domain Presets:** One-click sample requests for *Bakery Website*, *2D Mobile Game*, *SaaS Software*, *Super Vague*, and *Telugu / Tenglish*.
- **Hybrid Vague-Word Scanner:** Static regex pre-scanner highlights ambiguous terms (e.g., `modern`, `simple`, `ASAP`, `fast`, `budget-friendly`) directly inside the anchored original text.
- **Structured AI Requirement Breakdown:** Detects project type and labels every point as **Confirmed**, **Unclear**, or **Missing** with exact phrase citations (`quote = null` for missing items) and filter pills (`All`, `Confirmed`, `Unclear`, `Missing`).
- **Live Brief Readiness Score:** Real-time progress bar that updates as deliverables are toggled between `Confirmed` and `To be confirmed`.
- **Inline Editing:** Edit, add, or delete deliverables checklist items and prioritized client questions directly in the browser.
- **Export & Copy:** One-click **Copy Final Brief (Markdown)**, **Copy Client Questions**, and clean, print-ready **Export Brief (PDF)**.

---

## Tech Stack & Architecture

**Flow:** `React Frontend` → `FastAPI Backend (POST /api/analyze)` → `Static Regex Vague-Word Scanner` + `Gemini API (Structured JSON Output)` → `Validated JSON` → `Split-Screen Review UI`

- **Frontend:** React.js (Vite), Tailwind CSS (`@tailwindcss/vite`), `lucide-react`, custom inline SVG logo.
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, `python-dotenv`, CORS middleware.
- **AI Model:** Google Gemini API (`gemini-3.5-flash-lite`) via the `google-genai` SDK with low temperature (`0.1`) and Pydantic schema enforcement (`BriefAnalysis`).
- **Deployment:** Vercel (Frontend) & Render (Backend).

---

## Local Setup

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd BriefReady