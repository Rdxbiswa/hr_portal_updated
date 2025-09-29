const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { generateAppointmentPdfBuffer, sendAppointmentEmail, buildAppointmentPayloadFromOnboarding } = require('../mailer');

// re-use verifyToken from HrRoutes if available
const hrRoutes = require('./HrRoutes');
const verifyToken = hrRoutes && hrRoutes.verifyToken ? hrRoutes.verifyToken : (req, res, next) => next();

// Preview PDF for accepted row
router.get('/accepted/:index/preview', verifyToken, (req, res) => {
  try {
    const acceptedPath = path.join(__dirname, '../../data/accepted.xlsx');
    if (!fs.existsSync(acceptedPath)) return res.status(404).json({ message: 'No accepted data' });
    const wb = XLSX.readFile(acceptedPath);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);
    const idx = parseInt(req.params.index, 10);
    if (isNaN(idx) || idx < 0 || idx >= rows.length) return res.status(404).json({ message: 'Record not found' });
    const row = rows[idx];
    // normalize the row into the PDF payload shape
    const payload = buildAppointmentPayloadFromOnboarding(row);
    generateAppointmentPdfBuffer(payload).then(buffer => {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename=Appointment_${idx}.pdf`);
      res.send(buffer);
    }).catch(err => {
      console.error('Error generating PDF:', err);
      res.status(500).json({ message: 'Could not generate PDF', error: err.message });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Send appointment PDF to email
router.post('/accepted/:index/send', verifyToken, async (req, res) => {
  try {
    const acceptedPath = path.join(__dirname, '../../data/accepted.xlsx');
    if (!fs.existsSync(acceptedPath)) return res.status(404).json({ message: 'No accepted data' });
    const wb = XLSX.readFile(acceptedPath);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);
    const idx = parseInt(req.params.index, 10);
    if (isNaN(idx) || idx < 0 || idx >= rows.length) return res.status(404).json({ message: 'Record not found' });
    const row = rows[idx];
    // normalize the row into the PDF payload shape
    const payload = buildAppointmentPayloadFromOnboarding(row);
    const buffer = await generateAppointmentPdfBuffer(payload);

    // prefer payload.email, then fall back to several possible row keys or request body
    const possibleEmailFields = ['email', 'Email', 'candidateEmail', 'candidate_email', 'to', 'personalMailId', 'personalMailID', 'personalMail', 'personal_mail', 'personalMailId'];
    let toAddress = payload.email || null;
    if (!toAddress) {
      for (const f of possibleEmailFields) {
        if (row[f]) { toAddress = row[f]; break; }
      }
    }
    // fallback to request body
    if (!toAddress && req.body && req.body.to) toAddress = req.body.to;

    if (!toAddress) {
      console.error('No recipient found for row. Row keys:', Object.keys(row || {}));
      return res.status(400).json({ message: 'No recipient email found for this record. Update the accepted record to include the candidate email (e.g. `personalMailId`) or provide `to` in the request body.' });
    }

    const opts = {
      filename: `Appointment_${(row.name || idx).toString().replace(/\s+/g,'_')}.pdf`,
      subject: req.body.subject || `Appointment Letter - ${row.companyName || ''}`,
      text: req.body.text || `Dear ${row.name || ''},\n\nPlease find attached your appointment letter.`,
      html: req.body.html || undefined,
      cc: req.body.cc || undefined,
      bcc: req.body.bcc || undefined,
      from: req.body.from || process.env.FROM_EMAIL || undefined,
      to: toAddress
    };

    // Normalize and validate emails
    if (Array.isArray(opts.cc)) opts.cc = opts.cc.join(',');
    if (Array.isArray(opts.bcc)) opts.bcc = opts.bcc.join(',');

    console.log('Sending appointment email with options:', { to: opts.to, from: opts.from, cc: opts.cc, bcc: opts.bcc, subject: opts.subject });

    const resSend = await sendAppointmentEmail(opts.to, buffer, opts);
    res.json({ success: true, info: resSend });
  } catch (err) {
    console.error('Error sending appointment:', err);
    res.status(500).json({ message: 'Failed to send', error: err.message });
  }
});

module.exports = router;
    