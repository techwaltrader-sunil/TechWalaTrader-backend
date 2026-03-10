// backend/seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const Trade = require('./models/Trade'); // Apne Trade model ka path check kar lein

// ✅ Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected for Seeding'))
  .catch(err => console.log(err));

// --- HELPER FUNCTIONS ---

// 1. Random Number Generator
const getRandom = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// 2. Random Array Element Picker
const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 3. Random Date Generator (Year specific)
const getRandomDate = (year) => {
  const start = new Date(year, 0, 1); // Jan 1st
  const end = new Date(year, 11, 31); // Dec 31st
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

// --- MAIN SEEDING FUNCTION ---
const seedData = async () => {
  try {
    // ⚠️ WARNING: Purana data delete karega taaki duplicate na ho
    await Trade.deleteMany({});
    console.log('🗑️  Old Data Cleared...');

    const trades = [];
    const totalTrades = 800; // Total 800 trades banayenge

    console.log(`⏳ Generating ${totalTrades} Trades... Please wait.`);

    for (let i = 0; i < totalTrades; i++) {
      
      // 50-50 Chance for 2024 or 2025
      const year = Math.random() > 0.5 ? 2025 : 2024;
      
      // Random Outcome
      const isWin = Math.random() > 0.45; // 55% Win Rate approx
      
      // PnL Calculation
      const entryPrice = getRandom(100, 2000);
      let exitPrice, pnl, result;

      if (isWin) {
        // WIN SCENARIO
        const profitPercent = getRandom(2, 5); // 2% to 5% profit
        exitPrice = entryPrice * (1 + profitPercent / 100);
        pnl = (entryPrice * 0.05 * 50); // Dummy Lot size 50
        result = 'TARGET HIT';
      } else {
        // LOSS SCENARIO
        const lossPercent = getRandom(1, 2); // 1% to 2% loss
        exitPrice = entryPrice * (1 - lossPercent / 100);
        pnl = -(entryPrice * 0.02 * 50);
        result = 'STOPLOSS HIT';
      }

      trades.push({
        mode: Math.random() > 0.3 ? 'LIVE' : 'BACKTEST', // 70% Live, 30% Backtest
        date: getRandomDate(year),
        pair: getRandomItem(['NIFTY', 'BANKNIFTY', 'EURUSD', 'XAUUSD', 'BTCUSD']),
        timeframe: getRandomItem(['5M', '15M', '1H']),
        quantity: 50,
        entryPrice: parseFloat(entryPrice.toFixed(2)),
        exitPrice: parseFloat(exitPrice.toFixed(2)),
        netPnL: parseFloat(pnl.toFixed(2)), // Net PnL
        rr: isWin ? getRandom(2, 4) : -1,   // Win hai to 2-4 RR, Loss hai to -1
        roi: isWin ? getRandom(5, 15) : getRandom(-5, -2),
        
        // Strategy Logic
        trend: getRandomItem(['BULLISH', 'BEARISH']),
        direction: Math.random() > 0.5 ? 'LONG' : 'SHORT',
        setup: getRandomItem(['SMC Trap', 'CHoCH', 'Liquidity Sweep']),
        entryType: 'DIRECT',
        exitReason: result,
        result: result,
        
        // Session
        session: getRandomItem(['ASIAN', 'LONDON', 'NY']),
        
        notes: 'Auto generated dummy trade for testing overview dashboard.'
      });
    }

    // Database me insert karna
    await Trade.insertMany(trades);
    console.log(`🎉 SUCCESS: ${trades.length} Fake Trades Inserted!`);
    console.log('👉 Ab aapka Dashboard 2024 vs 2025 data dikhayega.');
    
    process.exit();
  } catch (error) {
    console.error('❌ Error Seeding Data:', error);
    process.exit(1);
  }
};

seedData();