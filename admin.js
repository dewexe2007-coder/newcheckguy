const API_BASE = '/api';

async function apiFetch(path, options = {}) {
    const res = await fetch(API_BASE + path, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        ...options
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
        throw new Error((data && data.error) || 'เกิดข้อผิดพลาด');
    }
    return data;
}

let usersCache = [];

async function init() {
    try {
        const me = await apiFetch('/auth/me');
        if (me.user.role !== 'admin') {
            document.getElementById('admin-guard').style.display = 'block';
            return;
        }
        document.getElementById('admin-content').style.display = 'block';
        await loadUsers();
    } catch (err) {
        window.location.href = 'index.html';
    }
}

async function loadUsers() {
    try {
        const data = await apiFetch('/admin/users');
        usersCache = data.users;
        renderUsers();
    } catch (err) {
        showAdminError(err.message);
    }
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
}

function renderUsers() {
    document.getElementById('admin-stat-users').textContent = usersCache.length;
    document.getElementById('admin-stat-admins').textContent = usersCache.filter(u => u.role === 'admin').length;

    const genderLabel = g => g === 'female' ? 'หญิง' : 'ชาย';
    const goalLabel = {
        general: 'ทั่วไป',
        'weight-loss': 'ลดน้ำหนัก',
        'muscle-gain': 'เพิ่มกล้าม',
        strength: 'แข็งแรง'
    };

    const rows = usersCache.map(u => `
        <tr>
            <td>${u.id}</td>
            <td>${escapeHtml(u.username)}</td>
            <td>${escapeHtml(u.name || '-')}</td>
            <td>${u.role === 'admin' ? '🛡️ Admin' : 'User'}</td>
            <td>${u.age || '-'}</td>
            <td>${genderLabel(u.gender)}</td>
            <td>${u.height || '-'}</td>
            <td>${u.weight || '-'}</td>
            <td>${goalLabel[u.goal] || u.goal || '-'}</td>
            <td>${u.log_count}</td>
            <td>${u.workout_count}</td>
            <td><button class="btn-small" style="background-color: var(--primary); color:white;" onclick="openEditModal(${u.id})">แก้ไข</button></td>
        </tr>
    `).join('');

    document.getElementById('admin-users-body').innerHTML =
        rows || '<tr><td colspan="12" style="text-align:center;">ไม่มีข้อมูลผู้ใช้</td></tr>';
}

function openEditModal(id) {
    const user = usersCache.find(u => u.id === id);
    if (!user) return;

    document.getElementById('edit-user-id').value = user.id;
    document.getElementById('edit-username').value = user.username;
    document.getElementById('edit-password').value = '';
    document.getElementById('edit-name').value = user.name || '';
    document.getElementById('edit-role').value = user.role;
    document.getElementById('edit-age').value = user.age || '';
    document.getElementById('edit-gender').value = user.gender || 'male';
    document.getElementById('edit-height').value = user.height || '';
    document.getElementById('edit-weight').value = user.weight || '';
    document.getElementById('edit-goal').value = user.goal || 'general';
    document.getElementById('edit-error').style.display = 'none';
    document.getElementById('edit-modal').style.display = 'flex';
}

function closeEditModal() {
    document.getElementById('edit-modal').style.display = 'none';
}

async function saveUserEdit() {
    const id = document.getElementById('edit-user-id').value;
    const payload = {
        username: document.getElementById('edit-username').value.trim(),
        name: document.getElementById('edit-name').value.trim(),
        role: document.getElementById('edit-role').value,
        age: document.getElementById('edit-age').value,
        gender: document.getElementById('edit-gender').value,
        height: document.getElementById('edit-height').value,
        weight: document.getElementById('edit-weight').value,
        goal: document.getElementById('edit-goal').value
    };
    const password = document.getElementById('edit-password').value;
    if (password) payload.password = password;

    try {
        await apiFetch(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        closeEditModal();
        await loadUsers();
    } catch (err) {
        const box = document.getElementById('edit-error');
        box.textContent = err.message;
        box.style.display = 'block';
    }
}

async function deleteUser() {
    const id = document.getElementById('edit-user-id').value;
    if (!confirm('ต้องการลบผู้ใช้นี้ใช่หรือไม่? ข้อมูลทั้งหมด (บันทึกน้ำหนัก, วันออกกำลังกาย) จะถูกลบถาวร')) return;

    try {
        await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
        closeEditModal();
        await loadUsers();
    } catch (err) {
        const box = document.getElementById('edit-error');
        box.textContent = err.message;
        box.style.display = 'block';
    }
}

function showAdminError(msg) {
    const box = document.getElementById('admin-error');
    box.textContent = msg;
    box.style.display = 'block';
}

async function handleAdminLogout() {
    try { await apiFetch('/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', init);
