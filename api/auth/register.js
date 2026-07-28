const bcrypt = require('bcryptjs');
const { getPool } = require('../_lib/db');
const { signToken, setAuthCookie } = require('../_lib/auth');

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { username, password, name } = req.body || {};

    if (!username || !password) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
    }
    if (username.trim().length < 3) {
        return res.status(400).json({ error: 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร' });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
    }

    const pool = getPool();

    try {
        const existing = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'ชื่อผู้ใช้นี้มีอยู่แล้ว' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        // The very first account created on a fresh database automatically
        // becomes an admin so there's always a way into the admin panel.
        const countResult = await pool.query('SELECT COUNT(*)::int AS count FROM users');
        const role = countResult.rows[0].count === 0 ? 'admin' : 'user';

        const result = await pool.query(
            `INSERT INTO users (username, password_hash, role, name)
             VALUES ($1, $2, $3, $4)
             RETURNING id, username, role, name`,
            [username.trim(), passwordHash, role, (name || username).trim()]
        );

        const user = result.rows[0];
        const token = signToken(user);
        setAuthCookie(res, token);

        return res.status(201).json({ user });
    } catch (err) {
        console.error('register error:', err);
        return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่' });
    }
};
