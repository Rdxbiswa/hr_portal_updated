require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');


const onboardingRoutes = require('./routes/onboarding');
const authRoutes = require("./routes/auth");
const hrRoutes = require("./routes/HrRoutes");
const mailRoutes = require("./routes/mailRoutes");

const app = express();
const PORT = process.env.PORT || 4000;

// ensure uploads and data directories exist
const fs = require('fs');
const uploadsDir = path.join(__dirname, '../uploads');
const dataDir = path.join(__dirname, '../data');
[uploadsDir, dataDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

app.use(cors({
  origin: 'http://localhost:5173'
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use('/api/onboarding', onboardingRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api/hr', mailRoutes);

// serve uploads and data folders statically (optional)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/data', express.static(path.join(__dirname, '../data')));

app.get('/', (req, res) => {
  res.send('Backend is running!');
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
