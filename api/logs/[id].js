const { getPool } = require('../_lib/db');
const { requireAuth } = require('../_lib/auth');

module.exports = async (req, res) => {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    const { id } = req.query;
    const pool = getPool();

    if (req.method === 'DELETE') {
        try {
            await pool.query(
                `DELETE FROM log_entries WHERE id = $1 AND user_id = $2`,
                [id, authUser.id]
            );
            return res.status(200).json({ ok: true });
        } catch (err) {
            console.error('log delete error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
};
