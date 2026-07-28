-- CheckGuy database schema
-- Run this once against your PostgreSQL database
-- (works with Vercel Postgres, Neon, Supabase, Railway, or any Postgres instance)

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',   -- 'user' or 'admin'
    name VARCHAR(100) DEFAULT '',
    age INTEGER,
    gender VARCHAR(10) DEFAULT 'male',
    height NUMERIC(5,2),
    weight NUMERIC(5,2),
    goal VARCHAR(30) DEFAULT 'general',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS log_entries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_date DATE NOT NULL,
    weight NUMERIC(5,2) NOT NULL,
    bmi NUMERIC(5,2) DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workout_days (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workout_date DATE NOT NULL,
    UNIQUE (user_id, workout_date)
);

CREATE INDEX IF NOT EXISTS idx_log_entries_user ON log_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_days_user ON workout_days(user_id);

-- Notes:
-- * The first account ever registered through the app automatically becomes
--   an admin (see api/auth/register.js), so you don't need to hand-edit
--   the database to get started.
-- * To manually promote/demote a user later, you can run:
--   UPDATE users SET role = 'admin' WHERE username = 'some_username';
