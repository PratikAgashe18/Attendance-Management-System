const express = require('express');
const router = express.Router();
const { handleMessage, analyzeAttendance } = require('../controllers/chatbotController');
const { protect } = require('../middleware/authMiddleware');

// Simple helper to optionally attach user
const optionalProtect = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer')) {
        try {
            const token = authHeader.split(' ')[1];
            const jwt = require('jsonwebtoken');
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const db = require('../config/db');
            const [users] = await db.execute('SELECT * FROM users WHERE id = ?', [decoded.id]);
            if (users.length > 0) {
                req.user = users[0];
            }
        } catch (error) {
            console.error("Optional Auth Error:", error.message);
        }
    }
    next();
};

router.post('/message', optionalProtect, handleMessage);
router.post('/analyze-attendance', protect, analyzeAttendance);

module.exports = router;
