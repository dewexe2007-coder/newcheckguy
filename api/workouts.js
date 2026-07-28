const { getPool } = require('./_lib/db');
const { requireAuth } = require('./_lib/auth');

module.exports = async (req, res) => {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    const pool = getPool();

    if (req.method === 'GET') {
        try {
            const result = await pool.query(
                `SELECT workout_date AS date FROM workout_days
                 WHERE user_id = $1 ORDER BY workout_date ASC`,
                [authUser.id]
            );
            return res.status(200).json({ days: result.rows.map(r => r.date) });
        } catch (err) {
            console.error('workouts GET error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    if (req.method === 'POST') {
        const today = new Date().toISOString().split('T')[0];
        try {
            await pool.query(
                `INSERT INTO workout_days (user_id, workout_date)
                 VALUES ($1, $2)
                 ON CONFLICT (user_id, workout_date) DO NOTHING`,
                [authUser.id, today]
            );
            return res.status(201).json({ ok: true, date: today });
        } catch (err) {
            console.error('workouts POST error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
};
