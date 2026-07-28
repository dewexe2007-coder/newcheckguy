# CheckGuy — Database Login & Admin Panel

This update replaces the old "type your name to enter" fake login with a real
**username + password login backed by a PostgreSQL database**, plus an
**admin panel** (`admin.html`) where an admin can view and edit every user's
data (profile, weight/BMI logs, workout days, role, even reset a password).

## What changed

- `api/` — new serverless backend (Vercel Node.js functions)
  - `api/auth/register.js`, `login.js`, `logout.js`, `me.js` — real auth with
    hashed passwords (bcrypt) and an httpOnly session cookie (JWT)
  - `api/profile.js`, `api/logs/`, `api/workouts.js` — each user's own data,
    now stored in Postgres instead of `localStorage`
  - `api/admin/users/` — admin-only endpoints to list/edit/delete **any** user
- `admin.html` + `admin.js` — the admin backend UI
- `index.html` / `script.js` / `styles.css` — updated to a real login/register
  form, session check on load, and an "Admin" nav link that appears only for
  admin accounts
- `schema.sql` — the database tables to create
- `package.json` — new dependencies: `pg`, `bcryptjs`, `jsonwebtoken`, `cookie`

Your existing BMI/TDEE calculators, workout plans, log list, and charts all
work exactly as before — they just read/write from the database now instead
of the browser's local storage, so data follows the user across devices.

## 1. Create a Postgres database

Pick any of these (all have a free tier):

- **Vercel Postgres** (Storage tab in your Vercel project)
- **Neon** (neon.tech)
- **Supabase** (supabase.com)
- **Railway** (railway.app)

Copy the connection string it gives you (looks like
`postgres://user:password@host:5432/dbname`).

## 2. Run the schema

Run the contents of `schema.sql` against that database once. Any Postgres
client works — the web dashboard's SQL editor (Neon/Supabase both have one),
`psql`, or a GUI tool like TablePlus/DBeaver.

## 3. Set environment variables

In your Vercel project → **Settings → Environment Variables**, add:

| Name | Value |
|---|---|
| `DATABASE_URL` | the connection string from step 1 |
| `JWT_SECRET` | any long random string, e.g. output of `openssl rand -base64 48` |

(`.env.example` shows the format if you want to test locally with
`vercel dev`.)

## 4. Deploy

Push/redeploy as usual (`vercel --prod` or through your Git integration).
Vercel automatically installs `package.json` dependencies and turns
everything under `api/` into serverless functions — no extra config needed
beyond the existing `vercel.json`.

## 5. Create your first account

Open the site and register a username + password. **The very first account
ever created automatically becomes an admin.** Every account after that is a
normal user. You can promote/demote anyone later from the admin panel itself
(`admin.html`), or manually with:

```sql
UPDATE users SET role = 'admin' WHERE username = 'your_username';
```

## Admin panel

Once logged in as an admin, an **🛠️ Admin** link appears in the navbar
(or go straight to `/admin.html`). From there you can:

- See every registered user, their profile fields, log count, and workout
  count
- Edit any field for any user — username, display name, age, gender, height,
  weight, goal, and role (promote/demote admin)
- Reset a user's password
- Delete a user (this cascades and removes their logs/workouts too)

A couple of safety rails are built in: an admin can't delete their own
account, and the system won't let you demote the last remaining admin (so you
can't accidentally lock everyone out).

## Notes / things worth knowing

- Passwords are hashed with bcrypt before they ever touch the database —
  nothing is stored in plain text.
- Sessions are stored in an httpOnly cookie, so they aren't readable from
  client-side JavaScript (helps against XSS token theft).
- This is a straightforward, functional implementation. If this app will hold
  real user data in production, consider adding: rate limiting on
  login/register, password reset via email, and stricter username/password
  validation.
