# SecureGate – Login Authentication System

A full-stack, security-focused **Login Authentication System** built for the **Oasis Infobyte Web Development & Designing Internship (Level 2, Task 4)**.

SecureGate provides user registration, login, and a protected user dashboard backed by Node.js, Express.js, MySQL, `bcrypt` password hashing, and server-side sessions via `express-session`.

---

## Features

- **User Registration**
  - Client-side and server-side validation for full name, email format, password policy, and password confirmation.
  - Real-time password complexity checklist in the UI.
  - Duplicate email prevention (`409 Conflict` response).
  - Password hashing with `bcrypt` before saving to MySQL (never stores plain-text passwords).
- **User Login**
  - Server-side credential verification using `bcrypt.compare`.
  - Generic error message (`Invalid email or password.`) to avoid leaking account existence.
  - Session regeneration upon login to prevent session fixation.
  - Automatic redirect to the protected dashboard on success.
- **Protected Dashboard**
  - Server-side authentication middleware protecting `/dashboard`, `/dashboard.html`, and `/api/auth/me`.
  - Displays the authenticated user's full name, email address, account creation date, and active session status.
  - Secure logout that destroys the server-side session and clears the session cookie.
  - Strict `Cache-Control: no-store` headers plus `pageshow` verification to block viewing protected pages via the browser Back button after logout.
- **Modern SaaS UI/UX**
  - Dark navy, crisp white, and purple accent theme.
  - Responsive layout for desktop, tablet, and mobile viewports.
  - Accessible labels, focus states, keyboard navigation, and password visibility toggles.

---

## Technologies Used

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MySQL (`mysql2/promise`)
- **Security & Auth:** `bcrypt`, `express-session`, `dotenv`

---

## Folder Structure

```text
WebDev-L2-LoginAuthentication/
├── config/
│   ├── db.js                  # MySQL connection pool & connectivity check
│   └── schema.sql             # Database & users table SQL schema
├── controllers/
│   └── authController.js      # Registration, login, current-user & logout handlers
├── middleware/
│   └── authMiddleware.js      # Session guards, redirects & no-cache headers
├── public/
│   ├── css/
│   │   └── style.css          # SaaS styling & responsive layout
│   ├── js/
│   │   ├── auth.js            # Login & registration form validation/submission
│   │   └── dashboard.js       # Session verification, user rendering & logout
│   ├── dashboard.html         # Protected user dashboard
│   ├── index.html             # Login page
│   └── register.html          # Registration page
├── routes/
│   └── authRoutes.js          # /api/auth/* Express routes
├── tests/
│   └── auth.test.js           # Automated route, validation & session tests
├── .env.example               # Environment variable template
├── .gitignore                 # Excludes node_modules, .env, logs & editor files
├── package.json               # Dependencies and npm scripts
├── README.md                  # Project documentation
└── server.js                  # Express app setup, session config & startup
```

---

## Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** (comes with Node.js)
- **MySQL Server** (v8.0 or higher recommended)

---

## Installation Instructions

1. Navigate into the project directory:
   ```bash
   cd WebDev-L2-LoginAuthentication
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

---

## MySQL Database Setup

1. Start your MySQL Server service.
2. Open MySQL CLI or MySQL Workbench and run the schema script in `config/schema.sql`:

```sql
CREATE DATABASE IF NOT EXISTS securegate_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE securegate_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

Or run directly from your terminal:
```bash
mysql -u root -p < config/schema.sql
```

---

## Environment Variable Setup

1. Create a `.env` file by copying `.env.example`:
   ```bash
   copy .env.example .env
   ```
   *(On macOS/Linux use `cp .env.example .env`)*

2. Update `.env` with your local MySQL credentials and a strong random `SESSION_SECRET`:
   ```env
   PORT=3000
   NODE_ENV=development

   SESSION_SECRET=your_long_random_64_char_secret_here

   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=securegate_db

   BCRYPT_SALT_ROUNDS=10
   SESSION_MAX_AGE_MS=86400000
   ```

> **Note:** Never commit `.env` or real credentials to GitHub. `.env` is already listed in `.gitignore`.

---

## How to Start the Server

Start the application:
```bash
npm start
```

Open your browser and visit:
- Login page: `http://localhost:3000/`
- Registration page: `http://localhost:3000/register`
- Protected dashboard: `http://localhost:3000/dashboard`

Run automated tests (uses a mock in-memory database pool to test validation, hashing, routes, cookies, and sessions):
```bash
npm test
```

---

## How to Test Registration, Login, Dashboard & Logout

1. **Registration (`/register`)**
   - Try submitting empty fields, an invalid email, or mismatched passwords to confirm validation errors appear.
   - Register a valid account (e.g., name, valid email, password meeting all 5 rules).
   - Try registering the same email again and verify the duplicate-email error appears.
2. **Login (`/`)**
   - Try signing in with a wrong password and confirm a generic `Invalid email or password.` message is shown.
   - Sign in with the registered credentials and confirm redirection to `/dashboard`.
3. **Protected Dashboard (`/dashboard`)**
   - Confirm your full name and email are displayed accurately.
   - Open an incognito window (without logging in) and visit `http://localhost:3000/dashboard` — verify you are redirected to `/`.
4. **Logout & Back Button**
   - Click **Log Out** on the dashboard.
   - Press the browser **Back** button — verify you cannot access the dashboard and remain on the login page.

---

## Security Features

- **Bcrypt Password Hashing:** Salted adaptive hashing (`bcrypt`) ensures passwords are never stored in plain text.
- **Parameterized SQL Queries:** Every MySQL statement uses `pool.execute(sql, params)` with `?` placeholders to prevent SQL injection.
- **Server-Side Input Validation:** Both registration and login inputs are validated on the server before touching the database.
- **HTTP-Only & SameSite Session Cookies:** Configured with `httpOnly: true`, `sameSite: 'lax'`, and `secure: true` when `NODE_ENV=production`.
- **Session Fixation Mitigation:** `req.session.regenerate()` creates a fresh session ID upon login.
- **No Sensitive Data Leakage:** `password_hash`, database errors, stack traces, and `SESSION_SECRET` are never returned in API responses.
- **Back-Button Cache Protection:** `Cache-Control: no-store, no-cache, must-revalidate, private` headers and `pageshow` checks prevent stale authenticated pages from loading after logout.

---

## Screenshots

> Add screenshots of your running application here after testing in Chrome.

- **Login Page:** `screenshots/login.png` *(placeholder)*
- **Registration Page:** `screenshots/register.png` *(placeholder)*
- **Protected Dashboard:** `screenshots/dashboard.png` *(placeholder)*
