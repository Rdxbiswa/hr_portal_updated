const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const router = express.Router();
const SECRET_KEY = process.env.SECRET_KEY || 'your-secret-key';

// helper: ensure data directory
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

async function ensureWorkbook(filePath, sheetName, headers) {
    const workbook = new ExcelJS.Workbook();
    if (fs.existsSync(filePath)) {
        await workbook.xlsx.readFile(filePath);
    }

    let sheet = workbook.getWorksheet(sheetName);
    if (!sheet) {
        sheet = workbook.addWorksheet(sheetName);
        sheet.addRow(headers);
        await workbook.xlsx.writeFile(filePath);
    }
    return { workbook, sheet };
}

async function appendRow(filePath, sheetName, rowObj, headers) {
    const workbook = new ExcelJS.Workbook();
    if (fs.existsSync(filePath)) {
        await workbook.xlsx.readFile(filePath);
    }

    let sheet = workbook.getWorksheet(sheetName);
    if (!sheet) {
        sheet = workbook.addWorksheet(sheetName);
        sheet.addRow(headers);
    }

    const row = headers.map(h => rowObj[h] ?? '');
    sheet.addRow(row);
    await workbook.xlsx.writeFile(filePath);
}

// Register
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password || !role) return res.status(400).json({ success: false, message: 'Missing fields' });

        const passwordHash = bcrypt.hashSync(password, 10);

        if (role === 'hr') {
            const filePath = path.join(dataDir, 'hr_users.xlsx');
            const headers = ['name', 'email', 'passwordHash', 'createdAt'];
            await ensureWorkbook(filePath, 'hr_users', headers);
            // check duplicate
            if (fs.existsSync(filePath)) {
                const wb = new ExcelJS.Workbook();
                await wb.xlsx.readFile(filePath);
                const sheet = wb.getWorksheet('hr_users');
                if (sheet) {
                    const rows = sheet.getSheetValues();
                    for (let i = 2; i <= sheet.rowCount; i++) {
                        const cell = sheet.getRow(i).getCell(2).value; // email in second column
                        if (cell && cell.toString().toLowerCase() === email.toLowerCase()) {
                            return res.status(409).json({ success: false, message: 'Email already registered as HR' });
                        }
                    }
                }
            }
            await appendRow(filePath, 'hr_users', { name, email, passwordHash, createdAt: new Date().toISOString() }, headers);
            return res.json({ success: true, message: 'HR registered' });
        }

        if (role === 'employee') {
            const filePath = path.join(dataDir, 'employees.xlsx');
            const headers = ['name', 'email', 'passwordHash', 'createdAt'];
            await ensureWorkbook(filePath, 'employees', headers);
            // check duplicate
            if (fs.existsSync(filePath)) {
                const wb = new ExcelJS.Workbook();
                await wb.xlsx.readFile(filePath);
                const sheet = wb.getWorksheet('employees');
                if (sheet) {
                    for (let i = 2; i <= sheet.rowCount; i++) {
                        const cell = sheet.getRow(i).getCell(2).value; // email
                        if (cell && cell.toString().toLowerCase() === email.toLowerCase()) {
                            return res.status(409).json({ success: false, message: 'Email already registered as Employee' });
                        }
                    }
                }
            }
            await appendRow(filePath, 'employees', { name, email, passwordHash, createdAt: new Date().toISOString() }, headers);
            return res.json({ success: true, message: 'Employee registered' });
        }

        return res.status(400).json({ success: false, message: 'Invalid role' });
    } catch (err) {
        console.error('Register error', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password, role } = req.body;
        if (!email || !password || !role) return res.status(400).json({ success: false, message: 'Missing fields' });

        let filePath, sheetName;
        if (role === 'hr') { filePath = path.join(dataDir, 'hr_users.xlsx'); sheetName = 'hr_users'; }
        else if (role === 'employee') { filePath = path.join(dataDir, 'employees.xlsx'); sheetName = 'employees'; }
        else return res.status(400).json({ success: false, message: 'Invalid role' });

        if (!fs.existsSync(filePath)) return res.status(401).json({ success: false, message: 'Invalid credentials' });

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(filePath);
        const sheet = workbook.getWorksheet(sheetName);
        if (!sheet) return res.status(401).json({ success: false, message: 'Invalid credentials' });

        const headerRow = sheet.getRow(1).values.map(v => v && v.toString());
        const emailIdx = headerRow.findIndex(h => h && h.toLowerCase() === 'email');
        const passIdx = headerRow.findIndex(h => h && (h.toLowerCase() === 'passwordhash' || h.toLowerCase() === 'password'));

        let found = null;
        // also find name column if present
        const nameIdx = headerRow.findIndex(h => h && h.toLowerCase() === 'name');
        sheet.eachRow((r, rowNumber) => {
                if (rowNumber === 1) return;
                const rowEmail = r.getCell(emailIdx).text || r.getCell(emailIdx).value;
                const rowPass = r.getCell(passIdx).text || r.getCell(passIdx).value;
                const rowName = (nameIdx >= 0) ? (r.getCell(nameIdx).text || r.getCell(nameIdx).value) : undefined;
                if (rowEmail && rowEmail.toString().toLowerCase() === email.toString().toLowerCase()) {
                    found = { email: rowEmail.toString(), passwordHash: rowPass, name: rowName ? rowName.toString() : undefined };
                }
            });

        if (!found) return res.status(401).json({ success: false, message: 'Invalid credentials' });

        const match = bcrypt.compareSync(password, found.passwordHash.toString());
        if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

        const token = jwt.sign({ email: found.email, role }, SECRET_KEY, { expiresIn: '8h' });
        res.json({ success: true, token, role, name: found.name });
    } catch (err) {
        console.error('Login error', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.post('/logout', (req, res) => res.json({ success: true, message: 'Logged out' }));

module.exports = router;
