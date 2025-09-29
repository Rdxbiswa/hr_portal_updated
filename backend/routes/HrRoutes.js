const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

const SECRET_KEY = 'your-secret-key';

// Middleware for verifying JWT token
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(403).json({ message: 'No token provided' });
    const parts = authHeader.split(' ');
    if (parts.length !== 2) return res.status(403).json({ message: 'Invalid token format' });
    const token = parts[1];

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) return res.status(401).json({ message: 'Unauthorized' });
        req.user = decoded;
        next();
    });
}

// HR Dashboard (Protected)
router.get('/dashboard', verifyToken, (req, res) => {
    res.json({
        message: `Welcome HR: ${req.user.email}`,
        data: ['Candidate1', 'Candidate2']
    });
});

// Pending approvals
router.get('/approvals/pending', verifyToken, (req, res) => {
    const XLSX = require('xlsx');
    const path = require('path');
    const fs = require('fs');
    try {
        const pendingPath = path.join(__dirname, '../../data/pendingExcel.xlsx');
        if (!fs.existsSync(pendingPath)) return res.json([]);
        const workbook = XLSX.readFile(pendingPath);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(worksheet);
        res.json(rows);
    } catch (err) {
        console.error('Error reading pending approvals:', err);
        res.status(500).json({ message: 'Error reading approvals' });
    }
});

// Accepted approvals
router.get('/approvals/accepted', verifyToken, (req, res) => {
    const XLSX = require('xlsx');
    const path = require('path');
    const fs = require('fs');
    try {
        const acceptedPath = path.join(__dirname, '../../data/accepted.xlsx');
        if (!fs.existsSync(acceptedPath)) return res.json([]);
        const workbook = XLSX.readFile(acceptedPath);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(worksheet);
        res.json(rows);
    } catch (err) {
        console.error('Error reading accepted approvals:', err);
        res.status(500).json({ message: 'Error reading accepted approvals' });
    }
});

// Accept by row index (0-based)
router.post('/approvals/:index/accept', verifyToken, (req, res) => {
    const XLSX = require('xlsx');
    const path = require('path');
    const fs = require('fs');
    try {
        const pendingPath = path.join(__dirname, '../../data/pendingExcel.xlsx');
        const acceptedPath = path.join(__dirname, '../../data/accepted.xlsx');
        if (!fs.existsSync(pendingPath)) return res.status(404).json({ message: 'No pending data' });
        const pendingWb = XLSX.readFile(pendingPath);
        const pendingSheet = pendingWb.Sheets[pendingWb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(pendingSheet);
        const idx = parseInt(req.params.index, 10);
        if (isNaN(idx) || idx < 0 || idx >= rows.length) return res.status(404).json({ message: 'Record not found' });
        const row = rows.splice(idx, 1)[0];
        row.status = 'Accepted';

        // write back pending without the moved row
        const newPendingSheet = XLSX.utils.json_to_sheet(rows);
        pendingWb.Sheets[pendingWb.SheetNames[0]] = newPendingSheet;
        XLSX.writeFile(pendingWb, pendingPath);

        // append to accepted workbook (ensure a proper sheet name)
        let acceptedRows = [];
        if (fs.existsSync(acceptedPath)) {
            try {
                const existing = XLSX.readFile(acceptedPath);
                const acceptedSheet = existing.Sheets[existing.SheetNames[0]];
                acceptedRows = XLSX.utils.sheet_to_json(acceptedSheet);
            } catch (e) {
                console.warn('Could not read existing accepted file, creating new one:', e.message);
                acceptedRows = [];
            }
        }
        acceptedRows.push(row);
        const newAcceptedSheet = XLSX.utils.json_to_sheet(acceptedRows);
        // create a fresh workbook and append the sheet with an explicit name
        const newAcceptedWb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(newAcceptedWb, newAcceptedSheet, 'Accepted');
        XLSX.writeFile(newAcceptedWb, acceptedPath);

        res.json({ success: true, message: 'Accepted and moved to accepted.xlsx' });
    } catch (err) {
        console.error('Error accepting approval:', err);
        res.status(500).json({ message: 'Error updating approval' });
    }
});

// Ignore by row index (0-based)
router.post('/approvals/:index/ignore', verifyToken, (req, res) => {
    const XLSX = require('xlsx');
    const path = require('path');
    const fs = require('fs');
    try {
        const pendingPath = path.join(__dirname, '../../data/pendingExcel.xlsx');
        if (!fs.existsSync(pendingPath)) return res.status(404).json({ message: 'No pending data' });
        const pendingWb = XLSX.readFile(pendingPath);
        const pendingSheet = pendingWb.Sheets[pendingWb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(pendingSheet);
        const idx = parseInt(req.params.index, 10);
        if (isNaN(idx) || idx < 0 || idx >= rows.length) {
            console.error('Ignore action: invalid index', { indexParam: req.params.index, parsedIndex: idx, rowsLength: rows.length });
            return res.status(404).json({ message: 'Record not found' });
        }
        rows[idx].status = 'Ignored';
        const newSheet = XLSX.utils.json_to_sheet(rows);
        pendingWb.Sheets[pendingWb.SheetNames[0]] = newSheet;
        XLSX.writeFile(pendingWb, pendingPath);
        res.json({ success: true, message: 'Ignored' });
    } catch (err) {
        console.error('Error ignoring approval:', err);
        // return error details for debugging (still generic message)
        res.status(500).json({ message: 'Error updating approval', error: err.message });
    }
});

module.exports = router;
