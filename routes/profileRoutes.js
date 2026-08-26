const express = require('express');
const { runQuery } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Update Demographics & Profile Avatar
router.put('/basic', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { fullName, email, phone, dob, address, profileImg } = req.body;

        await runQuery(
            `UPDATE users SET name = ?, phone = ?, dob = ?, address = ?, profile_img = ? WHERE id = ?`,
            [fullName, phone, dob, address, profileImg, userId]
        );

        return res.json({ message: 'Personal profile & avatar updated successfully!' });
    } catch (error) {
        console.error('Update basic profile error:', error);
        return res.status(500).json({ error: 'Failed to update personal profile.' });
    }
});

// Update Health Metrics
router.put('/health', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { bloodType, height, weight, allergies, conditions, medications } = req.body;

        await runQuery(
            `INSERT INTO health_info (user_id, blood_type, height, weight, allergies, conditions, medications)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(user_id) DO UPDATE SET
                blood_type = excluded.blood_type,
                height = excluded.height,
                weight = excluded.weight,
                allergies = excluded.allergies,
                conditions = excluded.conditions,
                medications = excluded.medications`,
            [userId, bloodType, height, weight, allergies, conditions, medications]
        );

        return res.json({ message: 'Health metrics updated successfully!' });
    } catch (error) {
        console.error('Update health metrics error:', error);
        return res.status(500).json({ error: 'Failed to update health metrics.' });
    }
});

module.exports = router;
