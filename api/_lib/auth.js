const jwt = require('jsonwebtoken');
const cookie = require('cookie');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me';
const COOKIE_NAME = 'checkguy_token';

function signToken(user) {
    return jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '30d' }
    );
}

function setAuthCookie(res, token) {
    res.setHeader('Set-Cookie', cookie.serialize(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30 // 30 days
    }));
}

function clearAuthCookie(res) {
    res.setHeader('Set-Cookie', cookie.serialize(COOKIE_NAME, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 0
    }));
}

function getUserFromReq(req) {
    const cookies = cookie.parse(req.headers.cookie || '');
    const token = cookies[COOKIE_NAME];
    if (!token) return null;
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return null;
    }
}

// Returns the decoded user or writes a 401 response and returns null.
function requireAuth(req, res) {
    const user = getUserFromReq(req);
    if (!user) {
        res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
        return null;
    }
    return user;
}

// Returns the decoded admin user or writes a 401/403 response and returns null.
function requireAdmin(req, res) {
    const user = requireAuth(req, res);
    if (!user) return null;
    if (user.role !== 'admin') {
        res.status(403).json({ error: 'ต้องมีสิทธิ์แอดมินเท่านั้น' });
        return null;
    }
    return user;
}

module.exports = {
    signToken,
    setAuthCookie,
    clearAuthCookie,
    getUserFromReq,
    requireAuth,
    requireAdmin,
    COOKIE_NAME
};
