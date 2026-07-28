const { getPool } = require('../../_lib/db');
const { requireAdmin } = require('../../_lib/auth');

module.exports = async (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;

    const pool = getPool();

    if (req.method === 'GET') {
        try {
            const result = await pool.query(
                `SELECT u.id, u.username, u.role, u.name, u.age, u.gender, u.height, u.weight, u.goal, u.created_at,
                        COALESCE(l.log_count, 0)::int AS log_count,
                        COALESCE(w.workout_count, 0)::int AS workout_count
                 FROM users u
                 LEFT JOIN (SELECT user_id, COUNT(*) AS log_count FROM log_entries GROUP BY user_id) l
                        ON l.user_id = u.id
                 LEFT JOIN (SELECT user_id, COUNT(*) AS workout_count FROM workout_days GROUP BY user_id) w
                        ON w.user_id = u.id
                 ORDER BY u.id ASC`
            );
            return res.status(200).json({ users: result.rows });
        } catch (err) {
            console.error('admin users GET error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
};
