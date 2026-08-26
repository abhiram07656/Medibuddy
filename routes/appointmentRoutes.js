const express = require('express');
const { runQuery, allQuery } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get All Board Doctors
router.get('/doctors', async (req, res) => {
    try {
        const specialty = req.query.specialty;
        let query = 'SELECT * FROM doctors';
        let params = [];
        if (specialty) {
            query += ' WHERE specialty = ?';
            params.push(specialty);
        }
        const doctors = await allQuery(query, params);
        return res.json(doctors);
    } catch (error) {
        console.error('Fetch doctors error:', error);
        return res.status(500).json({ error: 'Failed to fetch doctors list.' });
    }
});

// Book Consultation Appointment
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { type, specialist, docId, date, time, reason } = req.body;
        if (!type || !specialist || !date || !time) {
            return res.status(400).json({ error: 'Missing appointment details.' });
        }

        // Fetch doctor info
        const doctors = await allQuery('SELECT * FROM doctors WHERE id = ? OR specialty = ?', [docId, specialist]);
        const doctor = doctors.length > 0 ? doctors[0] : { name: 'Dr. Sarah Jenkins', image: '', fee: 30 };

        const aptId = 'APT-' + Date.now().toString().slice(-6);
        const createdAt = new Date().toISOString();

        await runQuery(
            `INSERT INTO appointments (id, user_id, type, specialist, doctor_name, doctor_img, fee, date, time, reason, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [aptId, req.user.id, type.toUpperCase(), specialist, doctor.name, doctor.image, doctor.fee, date, time, reason || '', 'Scheduled', createdAt]
        );

        return res.status(201).json({
            message: 'Appointment booked successfully!',
            appointment: {
                id: aptId,
                type: type.toUpperCase(),
                specialist,
                doctorName: doctor.name,
                doctorImg: doctor.image,
                fee: doctor.fee,
                date,
                time,
                reason,
                status: 'Scheduled'
            }
        });
    } catch (error) {
        console.error('Book appointment error:', error);
        return res.status(500).json({ error: 'Failed to book appointment.' });
    }
});

// List Scheduled Appointments for User
router.get('/', authenticateToken, async (req, res) => {
    try {
        const appointments = await allQuery(
            `SELECT id, type, specialist, doctor_name as doctorName, doctor_img as doctorImg, fee, date, time, reason, status FROM appointments WHERE user_id = ? ORDER BY created_at DESC`,
            [req.user.id]
        );
        return res.json(appointments);
    } catch (error) {
        console.error('Fetch appointments error:', error);
        return res.status(500).json({ error: 'Failed to fetch appointments.' });
    }
});

module.exports = router;
