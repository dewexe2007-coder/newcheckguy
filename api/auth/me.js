const { getPool } = require('../_lib/db');
const { requireAuth } = require('../_lib/auth');

module.exports = async (req, res) => {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    const pool = getPool();

    try {
        const result = await pool.query(
            `SELECT id, username, role, name, age, gender, height, weight, goal
             FROM users WHERE id = $1`,
            [authUser.id]
        );
        const user = result.rows[0];
        if (!user) {
            return res.status(404).json({ error: 'ไม่พบผู้ใช้งาน' });
        }
        return res.status(200).json({ user });
    } catch (err) {
        console.error('me error:', err);
        return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
    }
};
