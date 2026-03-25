# Software Requirements Specification (SRS)
# Scoring Application for Padel and Tennis

---
## 1. Introduction

### 1.1 Purpose
The purpose of this document is to specify the software requirements for a mobile-first web application and a companion smartwatch application used for scoring Padel and Tennis matches.

### 1.2 Scope
The system consists of a mobile-friendly web interface and a smartwatch remote control app. It allows users to initialize a match, synchronize devices using a unique ID, track scores using a simplified UI, and share the final score sheet. The backend utilizes a NoSQL database with a strict 10-day data retention policy, all deployed on a DigitalOcean droplet via Docker.

---
## 2. Overall Description

### 2.1 Target Environment
* **Frontend:** Mobile web browsers (Chrome, Safari, Firefox).
* **Smartwatch App:** Garmin (Connect IQ). *Future support planned for WearOS (Android) and watchOS (Apple).*
* **Backend Server:** Node.js (serving static files and handling WebSocket/API connections).
* **Database:** NoSQL (e.g., MongoDB) with automated Time-To-Live (TTL) indexing.
* **Hosting:** DigitalOcean Droplet running Docker.

### 2.2 Tech Stack
* **Web Application:** Vanilla JavaScript, HTML5, CSS3.
* **Smartwatch Application:** Monkey C (Garmin).
* **Deployment:** Docker, Docker Compose, Bash script.

---
## 3. System Features

### 3.1 Match Initialization & Device Synchronization
* **Phone-Initiated:** The user opens the web app and enters a unique ID (minimum 4 characters) to create a match session. The watch app connects by entering this same ID.
* **Watch-Initiated:** To bypass difficult typing on the watch, the smartwatch app will generate a list of available IDs formatted as `DD-HHMM-[Location/Random]` (e.g., `25-1430-CourtA`). The user selects one and types it into the mobile web app to synchronize.
* **Real-time Communication:** The web app and smartwatch must maintain a real-time connection (e.g., WebSockets) to ensure scores are instantly updated across both devices.

### 3.2 Scoring Interface (Mobile & Watch)
* **Large UI:** The mobile web app must feature a large, high-contrast, simple user interface. Buttons must be easily tappable without requiring precise focus during active gameplay.
* **Game Logic:** The system must strictly adhere to the rules of Tennis and Padel (15, 30, 40, Deuce, Advantage, Game, Set, Match, Tie-breaks).
* **Remote Control:** The smartwatch acts as a remote control, capable of adding points, undoing the last point, and navigating matches.

### 3.3 Score Sheet Sharing
* Upon match completion, the web application will generate a summary score sheet.
* The web app will utilize the native Web Share API to allow users to share the results directly from their phone (via WhatsApp, SMS, Email, etc.).

### 3.4 Data Retention (10-Day Rule)
* To minimize database size, all match data, score logs, and session IDs will be stored for a maximum of 10 days. 
* The NoSQL database will be configured to automatically drop documents older than 10 days.

---
## 4. Directory Structure

The project will be organized into three main directories to separate the web application, database configuration, and smartwatch application.

```text
/project-root
│
├── webApp/                  # Frontend and Node.js Server
│   ├── public/              # Vanilla HTML, CSS, JS
│   │   ├── index.html
│   │   ├── styles.css
│   │   └── app.js           # Vanilla JS for UI and WebSockets
│   ├── server.js            # Node backend for static files & WebSockets
│   └── package.json
│
├── DB/                      # Database Configuration
│   └── init-db.js           # Script to create the 10-day TTL index
│
├── GarminApp/               # Garmin Smartwatch Source Code
│   ├── source/              
│   ├── resources/           
│   └── manifest.xml
│
├── deploy.sh                # Deployment script
├── docker-compose.yml       # Docker orchestration
└── .env                     # Environment variables (Droplet info)
````

## 5. Revision History & Maintenance Policy

### 5.1 Revision History
- **2026-03-25** — Initial scaffold created by assistant: added `webApp/` (static frontend and `server.js`), `DB/init-db.js` (TTL index script), `docker-compose.yml`, `deploy.sh`, `GarminApp/` placeholders, and supporting files (`README.md`, `.env.example`).
- **2026-03-25** — Implemented tennis/padel scoring logic, clickable per-player score UI, undo with history, and UI updates. Modified files: `webApp/public/index.html`, `webApp/public/app.js`, `webApp/server.js`.
- **2026-03-25** — Full UI redesign based on `webApp/design/` (DESIGN.md + code.html + screen.png). Implemented "Kinetic Monolith" design system: deep navy palette, Space Grotesk / Manrope / Inter typography, sidebar nav, 2-column landscape score grid with giant tap-to-score blocks, glassmorphic floating undo button, responsive portrait/landscape layouts, connect screen card, top bar with live badge, and Material Symbols icons. Modified files: `webApp/public/index.html`, `webApp/public/styles.css`, `webApp/public/app.js`.
- **2026-03-25** — Added match config to connect screen: Sport toggle (Padel/Tennis, default Padel), Best-of toggle (1/3/5, default 3), Mode dropdown (Doubles/Singles, default Doubles). Config is sent on join and stored in session state. Modified files: `webApp/public/index.html`, `webApp/public/styles.css`, `webApp/public/app.js`, `webApp/server.js`, `srs.md`.
- **2026-03-25** — Doubles mode now shows "Team A" / "Team B" instead of "Player 1" / "Player 2" in both the score blocks and the progress bar. Labels update dynamically from `state.config.mode`. Modified files: `webApp/public/index.html`, `webApp/public/app.js`, `srs.md`.
- **2026-03-25** — Auto-generated session IDs in format `T/P-Day-Country-City-HH-MM-RRRR` (e.g. `P-Sun-Isr-TLV-21-03-1234`). Added Country and City inputs to the connect screen. ID regenerates on sport toggle, location input, or refresh button click. Modified files: `webApp/public/index.html`, `webApp/public/styles.css`, `webApp/public/app.js`, `srs.md`.
- **2026-03-26** — Auto-detect country & city via browser Geolocation API + OpenStreetMap Nominatim reverse geocoding. Added locate button (my_location icon). Reordered session ID so time is next to day: `P-Sun-2103-IL-Tel Aviv-1234`. Modified files: `webApp/public/index.html`, `webApp/public/styles.css`, `webApp/public/app.js`, `srs.md`.
- **2026-03-26** — Added Golden Point rule for Padel: at 40-40 the next point wins the game (no Advantage/Deuce). UI shows "GP" instead of "Deuce" for Padel matches. Tennis retains standard Deuce/Advantage scoring. Modified files: `webApp/server.js`, `webApp/public/app.js`, `srs.md`.
- **2026-03-26** — Revised Golden Point to activate only after the 2nd deuce. At 1st deuce (40-40), standard advantage rules apply. At 2nd deuce, GP kicks in and next point wins. Added user-facing On/Off toggle on connect screen (shown only for Padel). Server tracks `deuceCount` per game. Undo correctly restores deuce count. Modified files: `webApp/server.js`, `webApp/public/index.html`, `webApp/public/app.js`, `webApp/public/styles.css`, `srs.md`.
- **2026-03-26** — Redesigned connect screen for landscape orientation. Card now has a left branding panel (icon, title, Connect button) and a right config form. Config fields arranged in a 2-column grid (Sport + Best Of, Mode + GP). Compact spacing for short viewports. Falls back to single-column stacked layout on portrait phones. Modified files: `webApp/public/index.html`, `webApp/public/styles.css`, `srs.md`.
- **2026-03-26** — Made connect/login screen full-screen with no margins, padding, or border-radius — card fills the entire viewport edge-to-edge. Modified files: `webApp/public/styles.css`, `srs.md`.

### 5.2 SRS Maintenance Policy
- For every user request or repository change made going forward, the SRS will be updated to include a short revision entry describing the change, date, and the files modified. The assistant will add these entries immediately after performing changes.
- Revision entries should be concise and reference changed files by path.
- Significant design decisions or deviations from this SRS will be recorded in this section with rationale and follow-up actions.

---
# Software Requirements Specification (SRS)
## Scoring Application for Padel and Tennis

---

## 1. Introduction

### 1.1 Purpose
The purpose of this document is to specify the software requirements for a mobile-first web application and a companion smartwatch application used for scoring Padel and Tennis matches.

### 1.2 Scope
The system consists of a mobile-friendly web interface and a smartwatch remote control app. It allows users to initialize a match, synchronize devices using a unique ID, track scores using a simplified UI, and share the final score sheet. The backend utilizes a NoSQL database with a strict 10-day data retention policy, all deployed on a DigitalOcean droplet via Docker.

---

## 2. Overall Description

### 2.1 Target Environment
* **Frontend:** Mobile web browsers (Chrome, Safari, Firefox).
* **Smartwatch App:** Garmin (Connect IQ). *Future support planned for WearOS (Android) and watchOS (Apple).*
* **Backend Server:** Node.js (serving static files and handling WebSocket/API connections).
* **Database:** NoSQL (e.g., MongoDB) with automated Time-To-Live (TTL) indexing.
* **Hosting:** DigitalOcean Droplet running Docker.

### 2.2 Tech Stack
* **Web Application:** Vanilla JavaScript, HTML5, CSS3.
* **Smartwatch Application:** Monkey C (Garmin).
* **Deployment:** Docker, Docker Compose, Bash script.

---

## 3. System Features

### 3.1 Match Initialization & Device Synchronization
* **Phone-Initiated:** The user opens the web app and enters a unique ID (minimum 4 characters) to create a match session. The watch app connects by entering this same ID.
* **Watch-Initiated:** To bypass difficult typing on the watch, the smartwatch app will generate a list of available IDs formatted as `DD-HHMM-[Location/Random]` (e.g., `25-1430-CourtA`). The user selects one and types it into the mobile web app to synchronize.
* **Real-time Communication:** The web app and smartwatch must maintain a real-time connection (e.g., WebSockets) to ensure scores are instantly updated across both devices.

### 3.2 Scoring Interface (Mobile & Watch)
* **Large UI:** The mobile web app must feature a large, high-contrast, simple user interface. Buttons must be easily tappable without requiring precise focus during active gameplay.
* **Game Logic:** The system must strictly adhere to the rules of Tennis and Padel (15, 30, 40, Deuce, Advantage, Game, Set, Match, Tie-breaks).
* **Remote Control:** The smartwatch acts as a remote control, capable of adding points, undoing the last point, and navigating matches.

### 3.3 Score Sheet Sharing
* Upon match completion, the web application will generate a summary score sheet.
* The web app will utilize the native Web Share API to allow users to share the results directly from their phone (via WhatsApp, SMS, Email, etc.).

### 3.4 Data Retention (10-Day Rule)
* To minimize database size, all match data, score logs, and session IDs will be stored for a maximum of 10 days. 
* The NoSQL database will be configured to automatically drop documents older than 10 days.

---

## 4. Directory Structure

The project will be organized into three main directories to separate the web application, database configuration, and smartwatch application.

```text
/project-root
│
├── webApp/                  # Frontend and Node.js Server
│   ├── public/              # Vanilla HTML, CSS, JS
│   │   ├── index.html
│   │   ├── styles.css
│   │   └── app.js           # Vanilla JS for UI and WebSockets
│   ├── server.js            # Node backend for static files & WebSockets
│   └── package.json
│
├── DB/                      # Database Configuration
│   └── init-db.js           # Script to create the 10-day TTL index
│
├── GarminApp/               # Garmin Smartwatch Source Code
│   ├── source/              
│   ├── resources/           
│   └── manifest.xml
│
├── deploy.sh                # Deployment script
├── docker-compose.yml       # Docker orchestration
└── .env                     # Environment variables (Droplet info)