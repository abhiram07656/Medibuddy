const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { runQuery, allQuery, getQuery } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads/documents');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 } // 15 MB limit
});

// Upload Medical Document
router.post('/upload', authenticateToken, upload.array('documents', 5), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded.' });
        }

        const uploadedDocs = [];
        for (const file of req.files) {
            const docId = 'DOC-' + Date.now().toString().slice(-6) + '-' + Math.floor(Math.random() * 100);
            const originalName = file.originalname;
            const fileName = originalName.replace(/\.[^/.]+$/, "");
            const mimeType = file.mimetype;
            const filePath = file.filename;
            const docType = mimeType.includes('pdf') ? 'pdf' : (mimeType.includes('image') ? 'image' : 'medical');
            const createdAt = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            await runQuery(
                `INSERT INTO medical_documents (id, user_id, file_name, original_name, mime_type, file_path, category, type, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [docId, req.user.id, fileName, originalName, mimeType, filePath, 'Medical Document', docType, createdAt]
            );

            uploadedDocs.push({
                id: docId,
                name: fileName,
                originalName,
                mimeType,
                filePath,
                date: createdAt,
                category: 'Medical Document',
                type: docType
            });
        }

        return res.status(201).json({
            message: `Successfully uploaded ${uploadedDocs.length} document(s) to Health Vault!`,
            documents: uploadedDocs
        });
    } catch (error) {
        console.error('Vault upload error:', error);
        return res.status(500).json({ error: 'Failed to upload document.' });
    }
});

// List User Documents
router.get('/documents', authenticateToken, async (req, res) => {
    try {
        const docs = await allQuery(
            `SELECT id, file_name as name, original_name as originalName, mime_type as mimeType, file_path as filePath, created_at as date, category, type FROM medical_documents WHERE user_id = ? ORDER BY created_at DESC`,
            [req.user.id]
        );
        return res.json(docs);
    } catch (error) {
        console.error('Fetch vault documents error:', error);
        return res.status(500).json({ error: 'Failed to fetch medical documents.' });
    }
});

// Inline View Document Stream
router.get('/view/:id', async (req, res) => {
    try {
        const docId = req.params.id;
        const doc = await getQuery('SELECT file_path, mime_type FROM medical_documents WHERE id = ?', [docId]);
        if (!doc) {
            return res.status(404).json({ error: 'Document not found.' });
        }
        const fullPath = path.join(uploadDir, doc.file_path);
        if (!fs.existsSync(fullPath)) {
            return res.status(404).json({ error: 'File does not exist on server.' });
        }
        res.setHeader('Content-Type', doc.mime_type || 'application/pdf');
        res.sendFile(fullPath);
    } catch (error) {
        console.error('View document error:', error);
        return res.status(500).json({ error: 'Failed to preview document.' });
    }
});

// Download File Endpoint
router.get('/download/:id', async (req, res) => {
    try {
        const docId = req.params.id;
        const doc = await getQuery('SELECT original_name, file_path, mime_type FROM medical_documents WHERE id = ?', [docId]);
        if (!doc) {
            return res.status(404).json({ error: 'Document not found.' });
        }
        const fullPath = path.join(uploadDir, doc.file_path);
        if (!fs.existsSync(fullPath)) {
            return res.status(404).json({ error: 'File does not exist on server.' });
        }

        res.setHeader('Content-Type', doc.mime_type || 'application/octet-stream');
        res.download(fullPath, doc.original_name);
    } catch (error) {
        console.error('Download error:', error);
        return res.status(500).json({ error: 'Failed to download document.' });
    }
});

// Delete Document
router.delete('/documents/:id', authenticateToken, async (req, res) => {
    try {
        const docId = req.params.id;
        const doc = await getQuery('SELECT file_path FROM medical_documents WHERE id = ? AND user_id = ?', [docId, req.user.id]);
        if (doc) {
            const fullPath = path.join(uploadDir, doc.file_path);
            if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
            }
            await runQuery('DELETE FROM medical_documents WHERE id = ? AND user_id = ?', [docId, req.user.id]);
        }
        return res.json({ message: 'Document deleted successfully!' });
    } catch (error) {
        console.error('Delete vault document error:', error);
        return res.status(500).json({ error: 'Failed to delete medical document.' });
    }
});

module.exports = router;
