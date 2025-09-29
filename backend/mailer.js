const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

function getField(obj = {}, candidates = [], fallback = '') {
  for (const k of candidates) {
    if (!k) continue;
    if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
    // also try case-insensitive key match
    const lower = k.toString().toLowerCase();
    for (const key of Object.keys(obj)) {
      if (key.toString().toLowerCase() === lower && obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return obj[key];
    }
  }
  return fallback;
}

function resolveLogoPath(logoValue) {
  if (!logoValue) return null;
  // If it's already an absolute fs path and exists, return it
  if (path.isAbsolute(logoValue) && fs.existsSync(logoValue)) return logoValue;
  // If it's a relative path under uploads (e.g. /uploads/logo.png or uploads/logo.png)
  const maybe = logoValue.startsWith('/') ? logoValue.slice(1) : logoValue;
  const uploadsPath = path.join(__dirname, '..', '..', maybe);
  if (fs.existsSync(uploadsPath)) return uploadsPath;
  // try interpreting as filename in uploads
  const uploads2 = path.join(__dirname, '../..', 'uploads', path.basename(logoValue));
  if (fs.existsSync(uploads2)) return uploads2;
  return null;
}

function addWrappedText(doc, text, options = {}) {
  const { fontSize = 11, lineGap = 4 } = options;
  doc.fontSize(fontSize).text(text, { lineGap });
}

function generateAppointmentPdfBuffer(data = {}) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const bufs = [];
      doc.on('data', d => bufs.push(d));
      doc.on('end', () => resolve(Buffer.concat(bufs)));

      // Header: logo left, company right
      const companyName = getField(data, ['company', 'companyName', 'company_name', 'Company'], 'Company');
      const logoVal = getField(data, ['logo', 'companyLogo', 'company_logo', 'logoPath'], null);
      const logoPath = resolveLogoPath(logoVal);

      if (logoPath) {
        try {
          doc.image(logoPath, doc.x, doc.y, { width: 80 });
        } catch (e) {
          // ignore image errors
          console.warn('Could not draw logo:', e && e.message);
        }
      }

      doc.fontSize(16).text(companyName, logoPath ? 120 : { align: 'right' });
      doc.moveDown(0.5);

      const issued = getField(data, ['issued', 'issuedDate', 'date', 'issued_date'], new Date().toLocaleDateString());
      doc.fontSize(11).text(`Date: ${issued}`, { align: 'right' });
      doc.moveDown(1);

      // Recipient block
      const candidateName = getField(data, ['name', 'candidateName', 'candidate_name', 'fullName'], 'Candidate');
      const candidateEmail = getField(data, ['email', 'Email', 'candidateEmail', 'personalMailId', 'personalMailID'], null);
      doc.fontSize(11).text('To,');
      doc.text(candidateName);
      if (candidateEmail) doc.text(candidateEmail);
      doc.moveDown(0.8);

      doc.fontSize(12).text('Subject: Appointment Letter', { underline: true });
      doc.moveDown(0.8);

      // Key details box
      const details = {
        Designation: getField(data, ['designation', 'role', 'jobTitle', 'position'], '-'),
        'Joining Date': getField(data, ['startDate', 'joiningDate', 'start_date'], '-'),
        Salary: getField(data, ['salary', 'ctc', 'annualSalary'], '-', 'ASAP'),
        Location: getField(data, ['location', 'workLocation', 'office'], '-')
      };

      const boxX = doc.x;
      const boxY = doc.y;
      const boxWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      let detailText = '';
      for (const [k, v] of Object.entries(details)) {
        detailText += `${k}: ${v}\n`;
      }
      doc.rect(boxX - 2, boxY - 2, boxWidth + 4, 18 + Object.keys(details).length * 14).stroke();
      doc.moveDown(0.2);
      addWrappedText(doc, detailText, { fontSize: 10, lineGap: 6 });
      doc.moveDown(1);

      // Body
      const greeting = `Dear ${candidateName},`;
      const company = companyName;
      const designationText = details.Designation || '';
      const joinText = details['Joining Date'] || '';
      const salaryText = details.Salary !== '-' ? `Your salary will be ${details.Salary}.` : '';

      const paragraphs = [];
      paragraphs.push(greeting);
      paragraphs.push(`We are pleased to offer you the position of ${designationText} at ${company}.`);
      if (joinText) paragraphs.push(`Your joining date will be ${joinText}.`);
      if (salaryText) paragraphs.push(salaryText);
      const customMsg = getField(data, ['message', 'summary', 'body', 'note'], null);
      if (customMsg) paragraphs.push(customMsg);
      paragraphs.push('Please report to the HR department on or before your joining date with the necessary documents.');
      paragraphs.push('We look forward to having you on our team.');

      for (const p of paragraphs) {
        addWrappedText(doc, p, { fontSize: 11, lineGap: 6 });
        doc.moveDown(0.5);
      }

      // Signature
      doc.moveDown(1);
      const hrName = getField(data, ['hrName', 'hr', 'hr_contact', 'issuedBy'], 'HR Team');
      addWrappedText(doc, 'Sincerely,', { fontSize: 11 });
      addWrappedText(doc, hrName, { fontSize: 11 });
      addWrappedText(doc, company, { fontSize: 11 });

      // Footer small text
      doc.moveDown(1);
      doc.fontSize(9).fillColor('gray').text(getField(data, ['footer', 'companyAddress', 'address'], ''), { align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

async function sendAppointmentEmail(to, pdfBuffer, opts = {}) {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.FROM_EMAIL || user;

  if (!host || !port || !user || !pass) throw new Error('SMTP not configured; please set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS in your environment');

  const secure = port === 465;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    auth: { user, pass },
    tls: { rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== 'false' }
  });

  const mailOptions = {
    from: opts.from || from,
    to: opts.to || to,
    subject: opts.subject || 'Appointment Letter',
    text: opts.text || '',
    html: opts.html || undefined,
    attachments: [{ filename: opts.filename || 'AppointmentLetter.pdf', content: pdfBuffer }]
  };

  if (opts.cc) mailOptions.cc = opts.cc;
  if (opts.bcc) mailOptions.bcc = opts.bcc;

  await transporter.verify();
  const res = await transporter.sendMail(mailOptions);
  return res;
}

module.exports = { generateAppointmentPdfBuffer, sendAppointmentEmail };

/**
 * Normalize onboarding/form row into the PDF payload shape.
 */
function buildAppointmentPayloadFromOnboarding(form = {}) {
  const name = form.name || `${form.firstName || ''} ${form.lastName || ''}`.trim() || 'Candidate';
  const email = form.personalMailId || form.personalEmail || form.email || null;
  const company = form.company || 'Company';
  const companyAddress = form.companyAddress || form.address || '';
  const designation = form.designation || form.jobTitle || '';
  const department = form.department || '';
  const reportingManager = form.reportingManager || form.reportTo || '';
  const startDate = form.doj || form.startDate || form.joiningDate || '';
  const salary = form.salary || form.ctc || form.expectedSalary || '';
  const employmentType = form.employmentType || 'Full-Time';
  const probationPeriod = form.probationPeriod || form.probation || form.probation_period || '';
  const noticePeriod = form.noticePeriod || form.notice_period || '';
  const location = form.workLocation || form.location || '';
  const phone = form.personalContactNo || form.contact || '';
  const logo = form.logo || form.companyLogo || form.company_logo || null;
  const intro = form.intro || form.opening || null;
  const message = form.message || form.summary || null;

  return {
    name,
    email,
    company,
    companyAddress,
    designation,
    department,
    reportingManager,
    startDate,
    salary,
    employmentType,
    probationPeriod,
    noticePeriod,
    location,
    phone,
    logo,
    intro,
    message,
    probation: probationPeriod,
    footer: companyAddress
  };
}

module.exports = { generateAppointmentPdfBuffer, sendAppointmentEmail, buildAppointmentPayloadFromOnboarding };
