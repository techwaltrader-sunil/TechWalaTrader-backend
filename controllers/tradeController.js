const Trade = require('../models/Trade');
const cloudinary = require('../config/cloudinary');
const fs = require('fs');

// =========================================================
// 1. GET ALL TRADES (With Filters & Pagination)
// =========================================================
const getTrades = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 12, 
      startDate, 
      endDate, 
      pair, 
      setup, 
      result, 
      mode 
    } = req.query;

    const query = {};

    // --- Filter Logic ---
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    if (pair && pair !== 'All') query.pair = pair;
    if (setup && setup !== 'All') query.setup = setup;
    if (mode && mode !== 'All') query.mode = mode;

    if (result && result !== 'All') {
      if (result === 'Win') {
        query.result = 'TARGET HIT';
      } else if (result === 'Loss') {
        query.result = 'STOPLOSS HIT';
      }
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const trades = await Trade.find(query)
      .sort({ date: -1 })
      .skip(skip)
      .limit(limitNum);

    const totalTrades = await Trade.countDocuments(query);
    const hasMore = (pageNum * limitNum) < totalTrades;

    res.status(200).json({
      trades, 
      hasMore, 
      total: totalTrades
    });

  } catch (error) {
    console.error("Error fetching trades:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// =========================================================
// 2. CREATE NEW TRADE (✅ Updated for PointsCaptured)
// =========================================================
const createTrade = async (req, res) => {
  try {
    let imageUrls = [];

    // Image Upload Logic
    if (req.files && req.files.length > 0) {
      try {
        for (const file of req.files) {
          const result = await cloudinary.uploader.upload(file.path);
          imageUrls.push(result.secure_url);
          fs.unlinkSync(file.path);
        }
      } catch (uploadError) {
        console.error("Cloudinary Upload Error:", uploadError);
        return res.status(500).json({ message: "Image Upload Failed" });
      }
    } else if (req.file) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path);
        imageUrls.push(result.secure_url);
        fs.unlinkSync(req.file.path);
      } catch (uploadError) {
        console.error("Single Upload Error:", uploadError);
      }
    }

    // ✅ Extract fields including 'pointsCaptured'
    const {
      mode, date, pair, timeframe, quantity,
      entryPrice, exitPrice,
      trend, direction, tradeType, setup, entryType, exitReason,
      result: tradeResult, targetLevel,
      emotions, mistake,
      brokerage, netPnL, appCharge, notes,
      rr, roi, session,
      pointsCaptured, // <--- ✅ Added Here

      // 👇 YE 3 FIELDS ADD KAREIN 👇
      entryTime, 
      exitTime, 
      durationMinutes
    } = req.body;

    const newTrade = new Trade({
      // Agar Auth use kar rahe ho to userId: req.user.id yaha add kar lena
      mode, date, pair, timeframe, quantity,
      entryPrice, exitPrice,
      trend, direction, tradeType, setup, entryType, exitReason,
      result: tradeResult, targetLevel,
      emotions, mistake,
      imageUrls: imageUrls,
      imageUrl: imageUrls[0] || '',
      brokerage: brokerage || 0,
      netPnL: netPnL || 0,
      appCharge: appCharge || 0,
      pointsCaptured: pointsCaptured || 0, // <--- ✅ Saved to Database
      notes: notes || '',
      rr: rr || 0,
      roi: roi || 0,
      session: session || 'NO_SESSION',

      // 👇 YE 3 LINES ADD KAREIN 👇
      entryTime: entryTime || null,
      exitTime: exitTime || null,
      durationMinutes: durationMinutes || 0
    });

    const savedTrade = await newTrade.save();
    res.status(201).json(savedTrade);

  } catch (error) {
    console.error("Error creating trade:", error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: 'Server Error' });
  }
};

// =========================================================
// 3. UPDATE TRADE (✅ Will automatically handle PointsCaptured)
// =========================================================
const updateTrade = async (req, res) => {
  try {
    const { id } = req.params;
    
    // ...req.body contains all fields sent from frontend (including pointsCaptured)
    let updateData = { ...req.body };

    // Handle New Uploads
    let newUploadedUrls = [];
    if (req.files && req.files.length > 0) {
      try {
        for (const file of req.files) {
          const result = await cloudinary.uploader.upload(file.path);
          newUploadedUrls.push(result.secure_url);
          fs.unlinkSync(file.path);
        }
      } catch (uploadError) {
        console.error("Cloudinary Update Error:", uploadError);
        return res.status(500).json({ message: "Image Update Failed" });
      }
    }

    // Handle Existing Images
    let existingUrls = [];
    if (req.body.existingImageUrls) {
       existingUrls = Array.isArray(req.body.existingImageUrls)
         ? req.body.existingImageUrls
         : [req.body.existingImageUrls];
    }

    const finalImageUrls = [...existingUrls, ...newUploadedUrls];
    updateData.imageUrls = finalImageUrls;
    updateData.imageUrl = finalImageUrls.length > 0 ? finalImageUrls[0] : "";
    delete updateData.existingImageUrls;

    const updatedTrade = await Trade.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

    if (!updatedTrade) {
      return res.status(404).json({ message: "Trade not found" });
    }
    res.status(200).json(updatedTrade);

  } catch (error) {
    console.error("Error updating trade:", error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: 'Update Failed' });
  }
};

// =========================================================
// 4. DELETE TRADE
// =========================================================
const deleteTrade = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedTrade = await Trade.findByIdAndDelete(id);

    if (!deletedTrade) {
      return res.status(404).json({ message: "Trade not found" });
    }
    res.status(200).json({ message: "Trade deleted successfully" });
  } catch (error) {
    console.error("Error deleting trade:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// =========================================================
// 5. CLONE TRADE
// =========================================================
const cloneTrade = async (req, res) => {
  try {
    const { id } = req.params;
    const originalTrade = await Trade.findById(id);
    if (!originalTrade) {
      return res.status(404).json({ message: "Trade not found" });
    }

    const tradeObject = originalTrade.toObject();
    delete tradeObject._id;
    delete tradeObject.createdAt;
    delete tradeObject.updatedAt;
    delete tradeObject.__v;

    // Cloning will automatically copy pointsCaptured because it's in the DB now
    const newTrade = new Trade(tradeObject);
    const savedTrade = await newTrade.save();

    res.status(201).json(savedTrade);

  } catch (error) {
    console.error("Error cloning trade:", error);
    res.status(500).json({ message: "Cloning Failed" });
  }
};

// =========================================================
// 6. GET TRADE STATS (OVERVIEW PAGE & CALENDAR)
// =========================================================
const getTradeStats = async (req, res) => {
  try {
    const { year, mode, filter, pair } = req.query;

    const selectedYear = parseInt(year) || new Date().getFullYear();
    const prevYear = selectedYear - 1;
    const tradeMode = mode ? mode.toUpperCase() : 'LIVE'; 
    const filterType = filter || 'all_time';

    // Query Build
    let query = {
      mode: tradeMode,
      date: {
        $gte: new Date(`${prevYear}-01-01`), 
        $lte: new Date(`${selectedYear}-12-31`)
      }
    };

    if (pair && pair !== 'ALL') {
      query.pair = pair.toUpperCase();
    }

    const trades = await Trade.find(query).sort({ date: 1 });

    // Stats Containers
    const initStats = () => ({ 
      pnl: 0, winCount: 0, totalTrades: 0, rrSum: 0, 
      runningPnL: 0, maxPeak: -Infinity, maxDD: 0 
    });

    let currentStats = initStats();
    let prevStats = initStats();

    let monthlyData = Array(12).fill(0).map((_, i) => ({
      name: new Date(0, i).toLocaleString('default', { month: 'short' }),
      current: 0, previous: 0, growth: 0 
    }));

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let dayData = days.map(day => ({ 
      name: day, current: 0, previous: 0, growth: 0 
    }));

    // 🔥 NEW: Calendar Data Map
    let calendarMap = {}; 

    // Helpers
    const today = new Date();
    const currentMonthIdx = today.getMonth();
    const currentQuarter = Math.floor(currentMonthIdx / 3);

    const isMonthInFilter = (monthIndex) => {
      switch (filterType) {
        case 'this_month': return monthIndex === currentMonthIdx;
        case 'last_month': return monthIndex === (currentMonthIdx - 1);
        case 'this_quarter': return Math.floor(monthIndex / 3) === currentQuarter;
        case 'last_quarter': return Math.floor(monthIndex / 3) === (currentQuarter - 1);
        case 'ytd': return monthIndex <= currentMonthIdx;
        default: return true;
      }
    };

    trades.forEach(trade => {
      if (!trade.date) return;
      
      // 🚨 SUPER SIMPLE & ROBUST FIX
      // MongoDB stores date as: Previous Day 18:30 UTC.
      // We add 12 Hours (approx half day) to push it safely into the Correct Day.
      // 18:30 UTC + 12h = 06:30 UTC (Next Day). 
      // This guarantees the Date String is always correct regardless of server timezone.
      
      const utcDate = new Date(trade.date);
      const safeDate = new Date(utcDate.getTime() + (12 * 60 * 60 * 1000));
      const dateKey = safeDate.toISOString().split('T')[0]; // "YYYY-MM-DD"

      // Charting ke liye Standard UTC hi rakhte hain
      const tDate = new Date(trade.date); 
      const tYear = tDate.getFullYear();
      const tMonth = tDate.getMonth();
      const tDay = tDate.getDay();

      const pnl = trade.netPnL || 0;
      const isWin = trade.result === 'TARGET HIT';
      const rr = trade.rr || 0;

      // 1. Fill Calendar Data (Aggregated by Corrected Date Key)
      if (dateKey.startsWith(String(selectedYear))) {
          if (!calendarMap[dateKey]) {
              calendarMap[dateKey] = { date: dateKey, pnl: 0, trades: 0, wins: 0, losses: 0 };
          }
          calendarMap[dateKey].pnl += pnl;
          calendarMap[dateKey].trades += 1;
          if (pnl > 0) calendarMap[dateKey].wins += 1;
          else calendarMap[dateKey].losses += 1;
      }

      // 2. Fill Monthly & Day Charts
      if (tYear === selectedYear) {
        monthlyData[tMonth].current += pnl;
        dayData[tDay].current += pnl;
      } else if (tYear === prevYear) {
        monthlyData[tMonth].previous += pnl;
        dayData[tDay].previous += pnl;
      }

      // 3. Fill KPI Stats
      if (isMonthInFilter(tMonth)) {
        if (tYear === selectedYear) {
          currentStats.pnl += pnl;
          currentStats.totalTrades += 1;
          if (isWin) currentStats.winCount += 1;
          currentStats.rrSum += rr;
          
          currentStats.runningPnL += pnl;
          if (currentStats.runningPnL > currentStats.maxPeak) currentStats.maxPeak = currentStats.runningPnL;
          const dd = currentStats.maxPeak - currentStats.runningPnL;
          if (dd > currentStats.maxDD) currentStats.maxDD = dd;
        } 
        else if (tYear === prevYear) {
          prevStats.pnl += pnl;
          prevStats.totalTrades += 1;
          if (isWin) prevStats.winCount += 1;
          prevStats.rrSum += rr;

          prevStats.runningPnL += pnl;
          if (prevStats.runningPnL > prevStats.maxPeak) prevStats.maxPeak = prevStats.runningPnL;
          const dd = prevStats.maxPeak - prevStats.runningPnL;
          if (dd > prevStats.maxDD) prevStats.maxDD = dd;
        }
      }
    });

    const calculateGrowth = (arr) => arr.map(item => {
        let growth = 0;
        if (item.previous !== 0) {
          growth = ((item.current - item.previous) / Math.abs(item.previous)) * 100;
        } else if (item.current !== 0) {
          growth = 100;
        }
        return { ...item, growth: parseFloat(growth.toFixed(2)) };
    });

    const formatFinalStats = (stats) => ({
      pnl: stats.pnl,
      trades: stats.totalTrades,
      winRate: stats.totalTrades > 0 ? ((stats.winCount / stats.totalTrades) * 100).toFixed(2) : 0,
      rr: stats.totalTrades > 0 ? (stats.rrSum / stats.totalTrades).toFixed(2) : 0,
      drawdown: stats.maxDD 
    });

    res.status(200).json({
      kpi: {
        pnl: { curr: currentStats.pnl, prev: prevStats.pnl },
        trades: { curr: currentStats.totalTrades, prev: prevStats.totalTrades },
        winRate: { curr: formatFinalStats(currentStats).winRate, prev: formatFinalStats(prevStats).winRate },
        rr: { curr: formatFinalStats(currentStats).rr, prev: formatFinalStats(prevStats).rr },
        drawdown: { curr: formatFinalStats(currentStats).drawdown, prev: formatFinalStats(prevStats).drawdown }
      },
      chart: calculateGrowth(monthlyData),
      dayChart: calculateGrowth(dayData),
      calendar: Object.values(calendarMap) // ✅ 100% Fixed Calendar Data
    });

  } catch (error) {
    console.error("Error fetching trade stats:", error);
    res.status(500).json({ message: 'Server Error in Stats' });
  }
};

// =========================================================
// 7. BULK IMPORT TRADES (✅ NEW ADDITION)
// =========================================================
const bulkImportTrades = async (req, res) => {
  try {
    const trades = req.body; // Frontend se array aa raha hai

    // Validation: Check if data is array and not empty
    if (!Array.isArray(trades) || trades.length === 0) {
      return res.status(400).json({ message: "No trades provided for import" });
    }

    // Insert Many (Fastest way to insert bulk data in MongoDB)
    // Ye automatic validation check karega Schema ke hisab se
    const result = await Trade.insertMany(trades);

    res.status(201).json({ 
      success: true, 
      count: result.length, 
      message: `Successfully imported ${result.length} trades!` 
    });

  } catch (error) {
    console.error("Bulk Import Error:", error);
    // Agar validation fail hua to error detail bhejo
    res.status(500).json({ 
      message: "Server Error during Import", 
      error: error.message 
    });
  }
};

module.exports = {
  getTrades,
  createTrade,
  updateTrade,
  deleteTrade,
  cloneTrade,
  getTradeStats,
  bulkImportTrades // <--- ✅ YE LINE JODNA MAT BHULNA
};