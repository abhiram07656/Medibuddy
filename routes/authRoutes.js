const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { runQuery, getQuery, allQuery } = require('../db');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// --- Sign Up Route ---
router.post('/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required.' });
        }

        // Check if user exists
        const existingUser = await getQuery('SELECT id FROM users WHERE email = ?', [email]);
        if (existingUser) {
            return res.status(400).json({ error: 'Email is already registered. Please login.' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const joinDate = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const defaultAvatar = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80';

        // Insert user
        const result = await runQuery(
            `INSERT INTO users (name, email, password_hash, profile_img, join_date, phone, dob, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, email, passwordHash, defaultAvatar, joinDate, '', '', '']
        );

        const userId = result.lastID;

        // Initialize default health info
        await runQuery(
            `INSERT INTO health_info (user_id, blood_type, height, weight, allergies, conditions, medications) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, 'AB+', 175, 72, '', '', '']
        );

        // Generate JWT token
        const token = jwt.sign({ id: userId, email, name }, JWT_SECRET, { expiresIn: '7d' });

        return res.status(201).json({
            message: 'User registered successfully!',
            token,
            user: {
                id: userId,
                name,
                email,
                profileImg: defaultAvatar,
                joinDate
            }
        });
    } catch (error) {
        console.error('Signup error:', error);
        return res.status(500).json({ error: 'Internal server error during signup.' });
    }
});

// --- Login Route ---
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const user = await getQuery('SELECT * FROM users WHERE email = ?', [email]);
        if (!user) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });

        return res.json({
            message: 'Login successful!',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                profileImg: user.profile_img,
                joinDate: user.join_date
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Internal server error during login.' });
    }
});

// --- Get Authenticated Profile Route ---
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await getQuery('SELECT id, name, email, profile_img, join_date, phone, dob, address FROM users WHERE id = ?', [userId]);
        if (!user) return res.status(404).json({ error: 'User not found.' });

        const health = await getQuery('SELECT blood_type, height, weight, allergies, conditions, medications FROM health_info WHERE user_id = ?', [userId]);
        const contacts = await allQuery('SELECT id, name, relationship, phone FROM emergency_contacts WHERE user_id = ?', [userId]);
        const appointments = await allQuery('SELECT id, type, specialist, doctor_name as doctorName, doctor_img as doctorImg, fee, date, time, reason, status FROM appointments WHERE user_id = ? ORDER BY created_at DESC', [userId]);
        const medicineOrders = await allQuery('SELECT id, medicine_name as medicine, quantity, total_price as totalPrice, delivery_address as address, payment_method as payment, status, created_at as date FROM medicine_orders WHERE user_id = ? ORDER BY created_at DESC', [userId]);
        const certificates = await allQuery('SELECT id, file_name as name, original_name as originalName, mime_type as mimeType, file_path as filePath, created_at as date, category, type FROM medical_documents WHERE user_id = ? ORDER BY created_at DESC', [userId]);

        return res.json({
            id: user.id,
            name: user.name,
            email: user.email,
            profileImg: user.profile_img,
            joinDate: user.join_date,
            personalInfo: {
                fullName: user.name,
                email: user.email,
                phone: user.phone || '',
                dob: user.dob || '',
                address: user.address || ''
            },
            healthInfo: health || { bloodType: 'AB+', height: 175, weight: 72, allergies: '', conditions: '', medications: '' },
            emergencyContacts: contacts || [],
            appointments: appointments || [],
            medicineOrders: medicineOrders || [],
            certificates: certificates || []
        });
    } catch (error) {
        console.error('Get profile error:', error);
        return res.status(500).json({ error: 'Failed to retrieve profile data.' });
    }
});

module.exports = router;
