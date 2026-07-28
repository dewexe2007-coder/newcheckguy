const { getPool } = require('./_lib/db');
const { requireAuth } = require('./_lib/auth');

module.exports = async (req, res) => {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    const pool = getPool();

    if (req.method === 'GET') {
        try {
            const result = await pool.query(
                `SELECT name, age, gender, height, weight, goal FROM users WHERE id = $1`,
                [authUser.id]
            );
            return res.status(200).json({ profile: result.rows[0] || {} });
        } catch (err) {
            console.error('profile GET error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    if (req.method === 'PUT') {
        const { name, age, gender, height, weight, goal } = req.body || {};
        try {
            await pool.query(
                `UPDATE users
                 SET name = $1, age = $2, gender = $3, height = $4, weight = $5, goal = $6
                 WHERE id = $7`,
                [
                    name || '',
                    age === '' || age === undefined ? null : age,
                    gender || 'male',
                    height === '' || height === undefined ? null : height,
                    weight === '' || weight === undefined ? null : weight,
                    goal || 'general',
                    authUser.id
                ]
            );
            return res.status(200).json({ ok: true });
        } catch (err) {
            console.error('profile PUT error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
};
