const bcrypt = require('bcryptjs');
const { getPool } = require('../_lib/db');
const { signToken, setAuthCookie } = require('../_lib/auth');

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { username, password } = req.body || {};

    if (!username || !password) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
    }

    const pool = getPool();

    try {
        const result = await pool.query(
            'SELECT id, username, password_hash, role, name FROM users WHERE username = $1',
            [username.trim()]
        );
        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
        }

        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) {
            return res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
        }

        const token = signToken(user);
        setAuthCookie(res, token);

        return res.status(200).json({
            user: { id: user.id, username: user.username, role: user.role, name: user.name }
        });
    } catch (err) {
        console.error('login error:', err);
        return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่' });
    }
};
