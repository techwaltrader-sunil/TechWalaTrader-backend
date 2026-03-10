// routes/trades.js
const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');

// Import Controller Functions
const { 
  getTrades, 
  createTrade, 
  updateTrade, 
  deleteTrade,
  cloneTrade,
  getTradeStats,
  bulkImportTrades // ✅ NEW: Controller Import kiya
} = require('../controllers/tradeController');

// --- ROUTES DEFINITION ---

// 🔥 1. Get Overview Stats (Must be BEFORE /:id routes)
// Call: GET /api/trades/overview?year=2025&mode=LIVE
router.get('/overview', getTradeStats); 

// 🔥 2. BULK IMPORT ROUTE (New)
// Call: POST /api/trades/bulk-import
// Note: Isme 'upload' middleware nahi chahiye kyuki images frontend se hi Cloudinary par ja chuki hain
router.post('/bulk-import', bulkImportTrades);

// 3. Get All Trades
router.get('/', getTrades);

// 4. Create New Trade (Handling up to 5 images)
router.post('/', upload.array('images', 5), createTrade);

// 5. Update Trade
router.put('/:id', upload.array('images', 5), updateTrade);

// 6. Clone Trade
router.post('/:id/clone', cloneTrade);

// 7. Delete Trade
router.delete('/:id', deleteTrade);

module.exports = router;