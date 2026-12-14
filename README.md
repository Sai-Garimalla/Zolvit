# DirectoryHub — Full-Stack Next.js + MySQL Dashboard

A production-ready full-stack React & Next.js (App Router) Student/Employee Management System backed by an external MySQL database (`mysql2/promise`) and styled with Tailwind CSS. Designed for zero-setup deployment on Vercel.

## Features

- **Zero-Setup Auto-Initialization (`initDb()`):** Automatically runs `CREATE TABLE IF NOT EXISTS` for `users` and `records` on the first API request and seeds:
  - Default admin account: `username: admin` / `password: admin123` (salted `scrypt` password hash)
  - 3 sample directory records if `records` is empty
- **External MySQL Pooling (`lib/db.js`):** Uses `mysql2/promise` connection pooling with TLS/SSL support (`DB_SSL=true`) for cloud MySQL providers such as Aiven and TiDB Cloud.
- **Stateless HTTP-Only Auth:** HMAC-SHA256 signed `auth_session` HTTP-only cookies compatible with Vercel serverless functions.
- **Full CRUD API:**
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/session`
  - `GET /api/records` (protected)
  - `POST /api/records` (protected)
  - `PUT /api/records/[id]` (protected)
  - `DELETE /api/records/[id]` (protected)
- **Modern Responsive UI:** Login view with "Fill Demo Credentials", search & department filtering, inline record creation, inline row editing, inline delete confirmation, loading spinners, error banners, and toast notifications.

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   └── session/route.ts
│   │   └── records/
│   │       ├── route.ts
│   │       └── [id]/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AppShell.tsx
│   ├── DashboardView.tsx
│   ├── LoginView.tsx
│   ├── RecordForm.tsx
│   ├── RecordsTable.tsx
│   └── ToastContainer.tsx
├── lib/
│   ├── auth.ts
│   ├── db.d.ts
│   ├── db.js
│   ├── types.ts
│   └── validation.ts
├── .env.example
└── README.md
```

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your external MySQL credentials:
   ```bash
   cp .env.example .env.local
   ```

   Required variables:
   - `DB_HOST` — MySQL server hostname
   - `DB_PORT` — MySQL port (usually `3306`, or provider-assigned port e.g. Aiven `25060` / TiDB `4000`)
   - `DB_USER` — Database username
   - `DB_PASSWORD` — Database password
   - `DB_NAME` — Target database/schema name (e.g. `defaultdb` or `test`)
   - `DB_SSL` — Set to `true` for cloud MySQL providers requiring TLS/SSL (Aiven, TiDB Cloud, etc.)
   - `AUTH_SECRET` — Optional (recommended in production) random secret string for signing session cookies

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000), click **Fill Demo Credentials**, and click **Sign In**. The tables and seed data are created automatically on first sign-in.

---

## Deploying to Vercel (Step-by-Step)

1. **Push your code to GitHub, GitLab, or Bitbucket.**
2. **Import the repository in Vercel:**
   - Go to [https://vercel.com/new](https://vercel.com/new) and select your repository.
   - Keep the Framework Preset as **Next.js** and root directory as `./`.
3. **Add Environment Variables in Vercel:**
   In the **Environment Variables** section of the Vercel project setup (or **Project Settings → Environment Variables**), add:

   | Name | Example Value | Notes |
   | --- | --- | --- |
   | `DB_HOST` | `mysql-xxxx.aivencloud.com` | Hostname from your MySQL provider |
   | `DB_PORT` | `3306` (or `4000` / provider port) | Port from your MySQL provider |
   | `DB_USER` | `avnadmin` | Database user |
   | `DB_PASSWORD` | `your-password` | Database password |
   | `DB_NAME` | `defaultdb` | Existing database name |
   | `DB_SSL` | `true` | Required for Aiven, TiDB Cloud, and most cloud MySQL hosts |
   | `AUTH_SECRET` | `a-long-random-32+-char-string` | Recommended for signing session cookies |

   > **Optional strict SSL:** If your provider supplies a CA certificate and you want strict certificate verification, also set `DB_SSL_REJECT_UNAUTHORIZED=true` and `DB_SSL_CA` with the PEM string.

4. **Click Deploy:**
   Vercel will run `npm run build` (`next build`) and deploy both the React frontend and all `/api/*` serverless routes together.
5. **Sign in immediately:**
   Once deployed, open your Vercel URL, click **Fill Demo Credentials** (`admin` / `admin123`), and sign in. `initDb()` will automatically create the `users` and `records` tables and seed the admin user and 3 sample records on the first request.
