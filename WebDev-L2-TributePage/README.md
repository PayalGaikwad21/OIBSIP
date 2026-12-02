# Tribute Page — Chhatrapati Shivaji Maharaj (OIBSIP Level 2, Task 2)

A responsive, historically grounded tribute website dedicated to **Chhatrapati Shivaji Maharaj (1630 – 1680)**, founder of *Hindavi Swarajya*, built for the **Oasis Infobyte Web Development & Designing Internship (Level 2, Task 2)**.

---

## Project Overview

Designed with a royal Maratha-inspired visual system—pairing **deep royal navy**, **saffron**, **antique gold**, and **warm parchment ivory**—this project honors the life, administrative vision, and enduring legacy of Chhatrapati Shivaji Maharaj while adhering to modern semantic HTML5, responsive CSS3, accessibility, and historical verification standards.

---

## Key Features

- **Royal Hero Section:** Clear title, tagline, key historical highlights, primary calls to action, and a framed 17th-century public-domain portrait from the British Museum (with automatic Rijksmuseum portrait fallback).
- **4-Paragraph Original Biography & Sovereign Dossier:** Covers early life at Shivneri and Pune, Sahyadri campaigns and *Ganimi Kava*, the 1674 Raigad coronation and Maratha Navy, and ethical, inclusive statecraft alongside a quick-facts sidebar.
- **Authentic Sanskrit Rajmudra Quote Block:** Features the verified Devanagari inscription, IAST transliteration, faithful English translation, and archival explanation inside an octagonal (*Ashtakoni*) royal seal motif.
- **Interactive Historical Timeline (1630 – 1680):** 11 verified milestones with era filter controls (*All Milestones*, *Early Foundations*, *Imperial Resistance*, and *Sovereignty & Legacy*) and screen-reader live status updates.
- **Governance & Ashta Pradhan Mandal:** Highlights merit-based civil administration, maritime defence, civilian protections, and all eight ministerial portfolios established in 1674.
- **Historical Sources & Attribution:** Cites primary chronicles (*Shivabharata*, *Sabhasad Bakhar*, *Ajnapatra*), standard historiography, official records, and Wikimedia Commons public-domain artwork.
- **Accessibility & Performance:** Skip-to-content link, ARIA navigation drawer, keyboard `Escape` handling, progressive scroll-reveal respecting `prefers-reduced-motion`, reading progress bar, and back-to-top control.

---

## Technologies Used

- **HTML5:** Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<figure>`, `<footer>`), `<time>`, and ARIA attributes.
- **CSS3:** Custom properties, CSS Grid & Flexbox, fluid `clamp()` typography, responsive breakpoints (`1024px`, `860px`, `600px`), and `Cinzel`, `Cormorant Garamond`, `Plus Jakarta Sans`, and `Noto Sans Devanagari` via Google Fonts.
- **Vanilla JavaScript (ES5+):** Mobile drawer toggle, scroll progress indicator, `IntersectionObserver` section tracking and scroll-reveal animations, timeline era filtering, and image fallback handling.

---

## Folder Structure

```text
WebDev-L2-TributePage/
├── index.html   # Semantic HTML structure, content, timeline, and source citations
├── style.css    # Royal Maratha colour palette, typography, layout, and responsive rules
├── script.js    # Interactive navigation, timeline filters, scroll effects, and reveal observer
└── README.md    # Project documentation and run/test instructions
```

---

## How to Run & Test in Google Chrome

### Option 1: Open Directly
1. Navigate to the project folder: `c:\Users\Payal\OIBSIP\WebDev-L2-TributePage`.
2. Double-click `index.html` or right-click and choose **Open with → Google Chrome**.

### Option 2: Run via a Local Server (Recommended for QA)
1. Open PowerShell or Command Prompt in the project directory:
   ```powershell
   cd c:\Users\Payal\OIBSIP\WebDev-L2-TributePage
   python -m http.server 8080
   ```
   *(Alternatively, using Node.js: `npx serve -l 8080 .`)*
2. Open Google Chrome and visit `http://localhost:8080`.
3. Press `F12` (Chrome DevTools) to check:
   - **Console tab:** Confirm zero JavaScript or asset errors.
   - **Device Toolbar (`Ctrl + Shift + M`):** Test responsive layouts across Mobile (`375px`), Tablet (`768px`), and Desktop (`1280px+`).
   - **Interactive checks:** Test the timeline era filter buttons, sticky navigation links, mobile menu toggle, and back-to-top button.

---

## Historical Accuracy & Image Attribution

- **Primary Portrait:** *Shivaji British Museum.jpg* (c. 1680–1687, Golconda/Deccan miniature, British Museum, Public Domain via Wikimedia Commons).
- **Fallback Portrait:** *Shivaji Rijksmuseum.jpg* (c. 1680, Rijksmuseum `RP-T-1972-25`, Public Domain via Wikimedia Commons).
- **Historical References:** *Shivabharata* (Paramananda), *Sabhasad Bakhar* (1697), *Ajnapatra* (1715), Sir Jadunath Sarkar (*Shivaji and His Times*), Maharashtra State Gazetteers, and Encyclopaedia Britannica.
