# Portfolio

A developer portfolio with two faces: a fast, recruiter-friendly **CV** on the home page, and an opt-in **Netflix-style** experience for anyone who wants to explore every project, with profile switching, horizontal rows, full-screen project pages, a CLI terminal, an AI chatbot and a shareable "My List".

**Stack:** React 19 · React Router 7 · Framer Motion 12 · Tailwind CSS 4 · Vite 7

| CV (home) | "Who's watching?" | Mobile |
|---|---|---|
| ![CV home page](docs/screenshots/cv-desktop.jpg) | ![Profile selection screen](docs/screenshots/profile-gate.jpg) | <img src="docs/screenshots/cv-mobile.jpg" alt="CV on a phone" width="200"> |

## How it is organised

- **`/` is the CV.** Hero, stats, skills, experience, filterable projects, education and contact. Visitors who just want the facts never have to click through anything.
- **The Netflix side is opt-in.** Buttons in the hero, the nav and under the Projects section lead to a "Who's watching?" screen where you pick a profile (**Personal**, **Fullstack** or **AI/ML**) and browse that lens on the work.
- **Content lives in one file.** Every project is defined once in `src/data/profiles.js` and composed into profiles and CV sections by id.

## Features

**CV home**
- Single-page layout with anchored sections and animated reveals (plain CSS, no animation library)
- Project cards with category tabs, a poster-strip teaser and a "Browse everything" link into the Netflix side
- Downloadable resume (`public/resume.pdf`)

**Netflix side**
- Profile switching with a different billboard and rows per profile
- Horizontal rows: keyboard accessible (Tab / Enter), arrow buttons on desktop, swipe + scroll-snap on touch
- Project modal and full-screen project pages with case study, features, metrics, gallery and "More like this"
- All Projects page with live search and tag filters (press `/` on the browse page to start a search)
- New & Popular rankings
- **My List**: saved in `localStorage`, with a **Share my list** button that produces a read-only link (`/list?ids=...`)
- **Terminal** (`` Ctrl + ` `` or the navbar icon, also at `/terminal`) with command history
- **AI chatbot** that is only downloaded when someone clicks it

**Terminal commands:** `help`, `about`, `skills`, `projects`, `project <id>`, `work`, `education`, `resume`, `download`, `contact`, `search <term>`, `stats`, `random`, `techstack`, `clear`, `gui` (plus a few hidden ones).

## Getting started

Requires **Node.js 20.19+ or 22.12+** (a Vite 7 requirement).

```bash
git clone https://github.com/RecurringNoob/Portfolio.git
cd Portfolio
npm install
cp .env.example .env     # then edit the values
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint, failing on any warning |
| `npm run images:localize` | Download remote project images into `public/` (see [Images](#images)) |

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_URL` | For the chatbot | Base URL of the chatbot backend (`GET /health`, `POST /chat`). Without it the chat reports that it is not configured. |
| `VITE_SITE_URL` | Optional | Public URL of the deployed site. When set, the build adds `og:url`, `og:image` and a large Twitter card so shared links preview well. |

`.env` is git-ignored: set the same variables in your hosting dashboard for production builds.

## Routes

| Path | Page | Needs a profile? |
|---|---|---|
| `/` | CV home | No |
| `/select-profile` | "Who's watching?" | No |
| `/browse` | Netflix home (billboard + rows) | Yes |
| `/projects` | All projects with search and filters (shows every project when no profile is chosen) | No |
| `/project/:id` | Project detail (shareable) | No |
| `/new-popular` | Rankings | Yes |
| `/my-list` | Your saved projects | Yes |
| `/list?ids=a,b,c` | A shared, read-only list | No |
| `/terminal` | Full-page terminal | No |
| `/portfolio` | Redirects to `/` | No |

Routes that need a profile redirect to `/select-profile`; unknown URLs redirect to `/`.

## Project structure

```
src/
├── App.jsx                  Routes; the CV is bundled, the Netflix side is lazy-loaded
├── layouts/NetflixLayout    Page transitions + reduced-motion config for the Netflix routes
├── pages/
│   ├── PortfolioPage        CV home
│   ├── ProfileSelectionPage "Who's watching?"
│   ├── BrowsePage           Billboard + rows (lazy terminal, on-demand chatbot)
│   ├── ProjectPage          Full-screen project detail
│   ├── ProjectsPage         Search and filter grid
│   ├── NewPopularPage       Rankings
│   ├── MyListPage           My List + shared list (same page, two modes)
│   └── Terminal             Full-page terminal
├── components/              Row, Billboard, ProjectModal, Chatbox, ChatLauncher, MyListButton...
│   └── layout/Navbar        Netflix-side navigation and search
├── contexts/                Selected-profile state (persisted in localStorage)
├── hooks/useMyList.js       Shared My List store
├── terminal/easterEggs.js   Hidden terminal commands shared by both terminals
├── service/chatService.js   Chatbot API client (wake-up ping, cold-start handling)
└── data/profiles.js         ALL content: projects, profiles, sections
```

## Adding or editing content

Everything is in `src/data/profiles.js`.

1. Add the project once to `allProjects` under a stable slug. Fields used: `id`, `title`, `description`, `category`, `image`, `technologies`, `tags`, `match`, `year`, `rating`, `duration`, `role`, `difficulty`, `links: { demo, code }`, `metrics`, `features`, and an optional `caseStudy: { problem, solution, outcome }`.
2. Reference its id from any profile section (via the `get(...)` helper) to show it in that profile's rows.
3. To show it on the CV, add it to the `PROJECT_IDS` list in `src/pages/PortfolioPage.jsx`.

## Images

Project images are hosted on Unsplash (a stable CDN) and a few on `i.postimg.cc`, a free image host with no uptime guarantee that can break hotlinked images. To serve those from your own domain instead:

```bash
npm run images:localize -- --dry-run   # list what would change
npm run images:localize                # download into public/images/projects and rewrite the URLs
```

Review the diff, then commit the downloaded files.

## Performance and accessibility

- **Code splitting.** The CV home page loads only React, the router and its own code. Framer Motion, icons, the Netflix pages, the terminal and the chatbot are separate chunks loaded when needed (and warmed up when a visitor hovers or focuses a "Netflix" button).
- **Vendor chunks** for React and Framer Motion keep long-term cache hits across deploys.
- **Images** use `loading="lazy"`, explicit dimensions (no layout shift) and a skeleton until they arrive; hero images are fetched with high priority.
- **Keyboard and screen readers.** Cards are real links or buttons with visible focus rings, icon buttons have labels, dialogs have roles and close on Escape, and rows announce as labelled regions.
- **Reduced motion.** `prefers-reduced-motion` is honoured for CSS animations, Framer Motion and smooth scrolling.
- **Touch.** Titles are always visible on touch devices, rows swipe with scroll-snap, and hover-only controls (My List, remove) are always shown without hover.

## Deployment

It is a static single-page app, so any static host works.

1. Build command `npm run build`, output directory `dist`.
2. Set `VITE_API_URL` (and optionally `VITE_SITE_URL`) in the host's environment variables.
3. Client-side routing needs a fallback to `index.html`, so shared links like `/project/webrtc-platform` survive a refresh. `vercel.json` and `public/_redirects` (Netlify) already include it; other hosts need the equivalent rewrite rule.

GitHub Actions (`.github/workflows/ci.yml`) runs lint, tests (`npm test`, Node's built-in runner) and build on every push and pull request.

## The chatbot backend

The chat widget (`src/components/Chatbox.jsx`, state in `src/chat/useChat.js`, API client in `src/service/chatService.js`) talks to a separate backend:

| Endpoint | Used for |
|---|---|
| `GET /health` | silent wake-up ping when the site loads |
| `GET /config` | the owner's name, so the widget isn't tied to one person |
| `POST /chat` | `{ message, sessionId }`. Sent with `Accept: text/event-stream`, the reply streams progress ("Reading the profile…", "Writing an answer…", "Checking it against the profile…") and then the answer; any other client gets one JSON body |
| `POST /feedback` | thumbs up / down on a model-written answer |
| `POST /job-match` | "Match a job description": how many required skills appear in the profile |

What the widget does with it:

- **Waking server.** Free-tier hosts put idle servers to sleep. The chat shows a "waking up" state and retries one request at a time (never two in flight), so a late wake-up can't produce duplicate replies.
- **Survives a refresh.** The conversation id and transcript are kept in `sessionStorage` (per tab). **New chat** clears both. If the server was restarted and no longer knows the id, the chat says so instead of answering as if nothing happened.
- **Readable replies.** Short Markdown (paragraphs, lists, bold) is rendered from data, never as HTML. Source chips link to the project pages.
- **Rate limits.** A `429` with `retryAfter` locks the message box with a countdown instead of letting the visitor retry into another `429`. Server errors show the widget's own wording, never the raw status text.
- **Starter questions** follow the profile picked on the landing page (Personal, Fullstack, AI/ML). If the model's answer can't be verified against the profile, the chat offers questions the profile does cover.
- **Pasting a job description** into the message box (500+ characters) opens the job-match form, prefilled, instead of sending it as a chat message.
