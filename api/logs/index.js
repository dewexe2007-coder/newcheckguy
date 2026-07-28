const { getPool } = require('../_lib/db');
const { requireAuth } = require('../_lib/auth');

module.exports = async (req, res) => {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    const pool = getPool();

    if (req.method === 'GET') {
        try {
            const result = await pool.query(
                `SELECT id, entry_date AS date, weight, bmi
                 FROM log_entries WHERE user_id = $1
                 ORDER BY entry_date ASC, id ASC`,
                [authUser.id]
            );
            return res.status(200).json({ entries: result.rows });
        } catch (err) {
            console.error('logs GET error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    if (req.method === 'POST') {
        const { weight, bmi, date } = req.body || {};
        if (!weight || weight <= 0) {
            return res.status(400).json({ error: 'กรุณากรอกน้ำหนักให้ถูกต้อง' });
        }
        const entryDate = date || new Date().toISOString().split('T')[0];
        try {
            const result = await pool.query(
                `INSERT INTO log_entries (user_id, entry_date, weight, bmi)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id, entry_date AS date, weight, bmi`,
                [authUser.id, entryDate, weight, bmi || 0]
            );
            return res.status(201).json({ entry: result.rows[0] });
        } catch (err) {
            console.error('logs POST error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
};
