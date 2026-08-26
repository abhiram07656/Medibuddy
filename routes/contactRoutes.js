const express = require('express');
const { runQuery, allQuery } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get All Emergency Contacts for User
router.get('/', authenticateToken, async (req, res) => {
    try {
        const contacts = await allQuery('SELECT id, name, relationship, phone FROM emergency_contacts WHERE user_id = ?', [req.user.id]);
        return res.json(contacts);
    } catch (error) {
        console.error('Fetch contacts error:', error);
        return res.status(500).json({ error: 'Failed to fetch emergency contacts.' });
    }
});

// Add New Emergency Contact
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { name, relationship, phone } = req.body;
        if (!name || !relationship || !phone) {
            return res.status(400).json({ error: 'Name, relationship, and phone are required.' });
        }

        const result = await runQuery(
            `INSERT INTO emergency_contacts (user_id, name, relationship, phone) VALUES (?, ?, ?, ?)`,
            [req.user.id, name, relationship, phone]
        );

        return res.status(201).json({
            message: 'Emergency contact added!',
            contact: { id: result.lastID, name, relationship, phone }
        });
    } catch (error) {
        console.error('Add contact error:', error);
        return res.status(500).json({ error: 'Failed to add emergency contact.' });
    }
});

// Edit Emergency Contact
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const contactId = req.params.id;
        const { name, relationship, phone } = req.body;

        await runQuery(
            `UPDATE emergency_contacts SET name = ?, relationship = ?, phone = ? WHERE id = ? AND user_id = ?`,
            [name, relationship, phone, contactId, req.user.id]
        );

        return res.json({ message: 'Emergency contact updated!' });
    } catch (error) {
        console.error('Edit contact error:', error);
        return res.status(500).json({ error: 'Failed to update emergency contact.' });
    }
});

// Delete Emergency Contact
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const contactId = req.params.id;
        await runQuery(`DELETE FROM emergency_contacts WHERE id = ? AND user_id = ?`, [contactId, req.user.id]);
        return res.json({ message: 'Emergency contact deleted!' });
    } catch (error) {
        console.error('Delete contact error:', error);
        return res.status(500).json({ error: 'Failed to delete emergency contact.' });
    }
});

module.exports = router;
