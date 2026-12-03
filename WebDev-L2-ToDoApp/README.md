# TaskFlow — Productivity To-Do Web Application

A clean, responsive, and accessible **To-Do Web Application** built for the **Oasis Infobyte Web Development & Designing Internship (Level 2, Task 3)**. Designed as a modern productivity dashboard using pure HTML5, CSS3, and Vanilla JavaScript with zero external dependencies.

---

## Features

- **Task Creation & Validation**: Add new tasks with instant validation preventing empty, whitespace-only, overly long, or duplicate task entries.
- **Pending & Completed Boards**: Separate, clearly distinguished sections for active pending tasks and completed tasks.
- **Status Toggling**: Mark pending tasks as completed or move completed tasks back to pending with a single click.
- **Inline Editing**: Edit any task inline with dedicated **Save** (`Enter`) and **Cancel** (`Escape`) controls.
- **Task Deletion & Bulk Cleanup**: Delete individual tasks or clear all completed tasks at once with the **Clear Completed** button.
- **Live Dashboard Statistics**: Real-time counters for **Total Tasks**, **Pending**, and **Completed** tasks, plus a dynamic completion progress bar.
- **Timestamps & Badges**: Displays task creation timestamps, completion timestamps, and an `Edited` badge when a task has been modified.
- **Persistent LocalStorage**: Automatically saves and restores tasks across page refreshes while safely handling missing or corrupted storage data.
- **Friendly Empty States**: Contextual empty-state messages for both Pending and Completed boards.
- **Responsive & Accessible UI**: Adapts smoothly across desktop, tablet, and mobile viewports with keyboard navigation, visible focus rings, and `aria-live` screen-reader announcements.
- **XSS-Safe Rendering**: Renders all user-entered text strictly with DOM APIs (`document.createElement` and `textContent`), without `innerHTML`, `eval()`, or `Function()`.

---

## Technologies Used

- **HTML5** — Semantic structure, accessible form controls, and ARIA landmarks
- **CSS3** — CSS custom properties, Flexbox, CSS Grid, responsive media queries, and subtle transitions
- **Vanilla JavaScript (ES6+)** — Modular state management, DOM manipulation, and `localStorage` persistence

---

## Project Folder Structure

```text
WebDev-L2-ToDoApp/
├── index.html      # Semantic dashboard markup and structure
├── style.css       # Modern responsive styling, cards, and transitions
├── script.js       # Task state management, validation, DOM rendering, and LocalStorage
└── README.md       # Project documentation and usage guide
```

---

## How to Run Locally

1. Clone or navigate to the `OIBSIP` repository folder:
   ```bash
   cd WebDev-L2-ToDoApp
   ```
2. Open `index.html` directly in Google Chrome (or any modern browser):
   - Double-click `index.html`, **or**
   - Serve locally with a simple static server (optional):
     ```bash
     npx serve .
     ```
     or using Python:
     ```bash
     python -m http.server 8000
     ```
     Then open `http://localhost:8000` in your browser.

---

## How LocalStorage Persistence Works

- Tasks are stored in the browser under the key `taskflow_oibsip_tasks_v1` as a JSON array of task objects (`id`, `text`, `completed`, `createdAt`, `completedAt`, `updatedAt`).
- Every add, edit, toggle, delete, or clear-completed action immediately writes the updated list to `window.localStorage`.
- On page load, `loadTasksFromStorage()` parses the stored JSON inside a `try/catch` block and validates each item's shape and fields. If the stored data is missing, malformed, or unavailable (e.g., restricted browser storage), the app recovers gracefully with an empty task list without crashing.

---

## Screenshots

> Add screenshots of your running application below after testing in Chrome.

- **Desktop Dashboard View:** `![Desktop Dashboard](./screenshots/desktop-dashboard.png)` *(placeholder)*
- **Inline Editing & Completed State:** `![Inline Edit & Completed](./screenshots/inline-edit.png)` *(placeholder)*
- **Mobile Responsive View:** `![Mobile View](./screenshots/mobile-view.png)` *(placeholder)*
