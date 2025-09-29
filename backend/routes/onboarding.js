const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
// Increase file size limit to 5MB and handle multer errors explicitly
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

router.post('/', (req, res) => {
  // use multer middleware manually so we can capture multer errors
  upload.any()(req, res, (uploadErr) => {
    if (uploadErr) {
      // Multer-specific error
      console.error('Upload error:', uploadErr);
      if (uploadErr instanceof multer.MulterError) {
        // Return a clear 400 with the multer error code
        return res.status(400).json({ success: false, message: 'File upload error', code: uploadErr.code, error: uploadErr.message });
      }
      return res.status(400).json({ success: false, message: 'File upload failed', error: uploadErr.message });
    }

    try {
      console.log('Incoming file fields:', (req.files || []).map(f => f.fieldname));
      const data = { ...req.body };
      // ensure a clear status and name for HR workflows
      data.status = data.status || 'Pending';
      if (!data.name) {
        const fn = (data.firstName || '').toString();
        const ln = (data.lastName || '').toString();
        data.name = (fn + ' ' + ln).trim();
      }
      if (req.files) {
        req.files.forEach(f => {
          // f.fieldname must match your expected names (aadharCardFile, panCardFile)
          data[f.fieldname] = f.path;
        });
      }

      // Server-side required document validation
      const requiredDocumentFields = [
        'aadharCardFile', 'panCardFile', 'cancelledChequeFile', 'passportPhotoFile'
        // keep this list in sync with frontend requiredDocumentFields
      ];

      const presentFiles = new Set((req.files || []).map(f => f.fieldname));
      const missingDocs = requiredDocumentFields.filter(d => {
        // check either uploaded file present or a path/value in body (in case frontend sends file paths)
        return !presentFiles.has(d) && !data[d];
      });

      if (missingDocs.length > 0) {
        return res.status(400).json({ success: false, message: 'Missing required documents', missing: missingDocs });
      }

      // Save new submission to pendingExcel.xlsx (for HR action)
      const pendingPath = path.join(__dirname, '../../data/pendingExcel.xlsx');
      let pendingWb, pendingSheet;
      if (fs.existsSync(pendingPath)) {
        pendingWb = XLSX.readFile(pendingPath);
        pendingSheet = pendingWb.Sheets[pendingWb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(pendingSheet);
        // do not persist an 'id' column; append the data as-is
        rows.push(data);
        pendingSheet = XLSX.utils.json_to_sheet(rows);
        pendingWb.Sheets[pendingWb.SheetNames[0]] = pendingSheet;
      } else {
        // first row; write without id
        pendingSheet = XLSX.utils.json_to_sheet([data]);
        pendingWb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(pendingWb, pendingSheet, 'Pending');
      }
      XLSX.writeFile(pendingWb, pendingPath);

      res.json({ success: true, message: 'Data saved to pendingExcel.xlsx' });
    } catch (err) {
      console.error('Error saving onboarding data:', err);
      res.status(500).json({ success: false, message: 'Error saving data', error: err.message });
    }
  });
});

module.exports = router;