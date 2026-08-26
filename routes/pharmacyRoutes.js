const express = require('express');
const { runQuery, allQuery } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Search Pharmacy Inventory
router.get('/search', async (req, res) => {
    try {
        const queryStr = req.query.query ? req.query.query.toLowerCase() : '';
        const allItems = await allQuery('SELECT * FROM pharmacy_inventory');

        const filtered = allItems.filter(item => !queryStr || item.name.toLowerCase().includes(queryStr));
        return res.json(filtered);
    } catch (error) {
        console.error('Search pharmacy error:', error);
        return res.status(500).json({ error: 'Failed to search pharmacy inventory.' });
    }
});

// Place Delivery Order
router.post('/order', authenticateToken, async (req, res) => {
    try {
        const { medName, quantity, price, address, payment } = req.body;
        if (!medName || !quantity || !address) {
            return res.status(400).json({ error: 'Missing order details.' });
        }

        const qty = parseInt(quantity) || 1;
        const unitPrice = parseFloat(price) || 5.00;
        const totalPrice = (unitPrice * qty).toFixed(2);
        const orderId = 'ORD-' + Date.now().toString().slice(-6);
        const createdAt = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        await runQuery(
            `INSERT INTO medicine_orders (id, user_id, medicine_name, quantity, total_price, delivery_address, payment_method, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [orderId, req.user.id, `${medName} (Qty: ${qty})`, qty, totalPrice, address, payment || 'Cash on Delivery', 'En-Route', createdAt]
        );

        return res.status(201).json({
            message: 'Order placed successfully!',
            order: {
                id: orderId,
                medicine: `${medName} (Qty: ${qty})`,
                totalPrice,
                address,
                payment,
                status: 'En-Route',
                date: createdAt
            }
        });
    } catch (error) {
        console.error('Order error:', error);
        return res.status(500).json({ error: 'Failed to place delivery order.' });
    }
});

// Get User Orders
router.get('/orders', authenticateToken, async (req, res) => {
    try {
        const orders = await allQuery(
            `SELECT id, medicine_name as medicine, quantity, total_price as totalPrice, delivery_address as address, payment_method as payment, status, created_at as date FROM medicine_orders WHERE user_id = ? ORDER BY created_at DESC`,
            [req.user.id]
        );
        return res.json(orders);
    } catch (error) {
        console.error('Fetch orders error:', error);
        return res.status(500).json({ error: 'Failed to fetch order history.' });
    }
});

module.exports = router;
