const bcrypt = require('bcryptjs');
const { getPool } = require('../../_lib/db');
const { requireAdmin } = require('../../_lib/auth');

module.exports = async (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;

    const { id } = req.query;
    const pool = getPool();

    if (req.method === 'GET') {
        try {
            const userResult = await pool.query(
                `SELECT id, username, role, name, age, gender, height, weight, goal, created_at
                 FROM users WHERE id = $1`,
                [id]
            );
            const user = userResult.rows[0];
            if (!user) return res.status(404).json({ error: 'ไม่พบผู้ใช้งาน' });

            const logsResult = await pool.query(
                `SELECT id, entry_date AS date, weight, bmi FROM log_entries
                 WHERE user_id = $1 ORDER BY entry_date ASC`,
                [id]
            );
            const workoutsResult = await pool.query(
                `SELECT workout_date AS date FROM workout_days
                 WHERE user_id = $1 ORDER BY workout_date ASC`,
                [id]
            );

            return res.status(200).json({
                user,
                logs: logsResult.rows,
                workouts: workoutsResult.rows.map(r => r.date)
            });
        } catch (err) {
            console.error('admin user GET error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    if (req.method === 'PUT') {
        const { username, password, role, name, age, gender, height, weight, goal } = req.body || {};

        try {
            if (username) {
                const dup = await pool.query(
                    'SELECT id FROM users WHERE username = $1 AND id != $2',
                    [username, id]
                );
                if (dup.rows.length > 0) {
                    return res.status(409).json({ error: 'ชื่อผู้ใช้นี้มีอยู่แล้ว' });
                }
            }

            if (role && !['user', 'admin'].includes(role)) {
                return res.status(400).json({ error: 'สิทธิ์ผู้ใช้ไม่ถูกต้อง' });
            }

            // Prevent the last remaining admin from demoting themselves and
            // locking everyone out of the admin panel.
            if (String(admin.id) === String(id) && role === 'user') {
                const adminCount = await pool.query(
                    `SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin'`
                );
                if (adminCount.rows[0].count <= 1) {
                    return res.status(400).json({ error: 'ไม่สามารถลบสิทธิ์แอดมินคนสุดท้ายในระบบได้' });
                }
            }

            const fields = [];
            const values = [];
            let idx = 1;
            const set = (col, val) => { fields.push(`${col} = $${idx++}`); values.push(val); };

            if (username !== undefined) set('username', username.trim());
            if (name !== undefined) set('name', name);
            if (age !== undefined) set('age', age === '' ? null : age);
            if (gender !== undefined) set('gender', gender);
            if (height !== undefined) set('height', height === '' ? null : height);
            if (weight !== undefined) set('weight', weight === '' ? null : weight);
            if (goal !== undefined) set('goal', goal);
            if (role !== undefined) set('role', role);
            if (password) {
                if (password.length < 6) {
                    return res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
                }
                const hash = await bcrypt.hash(password, 10);
                set('password_hash', hash);
            }

            if (fields.length === 0) {
                return res.status(400).json({ error: 'ไม่มีข้อมูลให้แก้ไข' });
            }

            values.push(id);
            await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`, values);

            return res.status(200).json({ ok: true });
        } catch (err) {
            console.error('admin user PUT error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    if (req.method === 'DELETE') {
        try {
            if (String(admin.id) === String(id)) {
                return res.status(400).json({ error: 'ไม่สามารถลบบัญชีของตัวเองได้' });
            }
            await pool.query('DELETE FROM users WHERE id = $1', [id]);
            return res.status(200).json({ ok: true });
        } catch (err) {
            console.error('admin user DELETE error:', err);
            return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
};
