const mongoose = require('mongoose');

const tradeSchema = new mongoose.Schema({
  // --- 1. Basic Info ---
  mode: {
    type: String,
    required: true,
    enum: ['LIVE', 'BACKTEST'], // ✅ यह हमारे Dashboard Toggle के लिए सबसे जरूरी है
    default: 'LIVE'
  },
  date: { type: Date, required: true },
  pair: { type: String, required: true, uppercase: true }, // NIFTY, BANKNIFTY (Auto Uppercase)
  timeframe: { type: String },            // 5M, 15M
  quantity: { type: Number, required: true },

  // --- 2. Prices & Execution ---
  entryPrice: { type: Number, required: true },
  exitPrice: { type: Number, required: true },

  // --- 3. Smart Calculations (P&L and Risk) ---
  brokerage: { type: Number, default: 0 },  // Total Tax + Charges
  netPnL: { type: Number, default: 0 },     // Real Profit (Gross - Brokerage)
  appCharge: { type: Number, default: 0 },  // User defined app charge
  // ✅ NEW FIELD ADDED
  pointsCaptured: {
    type: Number,
    required: false,
    default: 0
  },
  
  // 🔥 NEW FIELDS FOR DASHBOARD (KPIs)
  rr: { type: Number, default: 0 },         // Risk Reward Ratio (e.g. 2.5) -> Dashboard Card ke liye
  roi: { type: Number, default: 0 },        // Return % -> Growth Graph ke liye

  // --- 4. Strategy Logic (SMC Specific) ---
  trend: { type: String },        // Bullish, Bearish, Sideways
  direction: { type: String },    // Call, Put, Fut Buy, Fut Sell (Long/Short logic)
  tradeType: { type: String },    // Exact Trade, Protected Trade
  setup: { type: String },        // IDM-SWEEP, D-OB etc.
  entryType: { type: String },    // DIRECT ENTRY, POI ENTRY
  exitReason: { type: String },   // CREATE BOS, LQD SWEEP
  
  // 🔥 NEW: Session Filter
  session: { type: String, enum: ['ASIAN', 'LONDON', 'NY', 'NO_SESSION'], default: 'NO_SESSION' },

  // --- 5. Result (Standardized for Win Rate Calc) ---
  result: { 
    type: String,
    enum: ['TARGET HIT', 'STOPLOSS HIT', 'COST 2 COST', 'BREAKEVEN', 'OPEN'], // ✅ Spelling mistakes bachane ke liye
    uppercase: true
  },      
  targetLevel: { type: String },  // 1st Target, 2nd Target

  // --- 6. Psychology & Notes (Only for Live Trades) ---
  // 🔥 NEW FIELDS FOR PSYCHOLOGY
    mistakes: {
        type: [String], // Array allow karega multiple mistakes select karna
        default: []
    },
    emotions: {
        type: String, // e.g., 'Confident', 'Anxious', 'FOMO'
        default: 'Neutral'
    },
    notes: { type: String }, // Agar pehle se nahi hai to

  // --- 7. Media ---
  imageUrl: { type: String },      // Backward compatibility (Old data ke liye)
  imageUrls: {                     // ✅ Multiple images support
    type: [String],
    default: []
  },

  entryTime: {
    type: Date, // Date aur Time dono store karega
    required: false
  },
  exitTime: {
    type: Date,
    required: false
  },
  durationMinutes: {
    type: Number, // Minutes me duration store karega (ex: 125.5)
    default: 0
  },

}, { timestamps: true }); // Automatically adds 'createdAt' and 'updatedAt'

module.exports = mongoose.model('Trade', tradeSchema);