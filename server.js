require('dotenv').config();
const express = require('express')
const mongoose = require('mongoose');
const cors = require('cors');

// --- 1. Route File Import Karein ---
const tradeRoutes = require('./routes/trades');

const app = express()

// 1. Middleware (Frontend se baat karne ke liye)
// app.use(express.json()); // JSON data padhne ke liye
app.use(express.json({ limit: '50mb' })); 
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use(cors());         // Frontend ko allow karne ke liye

// 2. Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected Successfully!"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

  // --- 2. Route ko use karein ---
// Iska matlab: Agar koi '/api/trades' par request karega, to tradeRoutes sambhalega
app.use('/api/trades', tradeRoutes);

// 3. Test Route (Check karne ke liye ki server chal raha hai)
app.get('/', (req, res) => {
  res.send('API is Running...');
});

// 4. Server Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

