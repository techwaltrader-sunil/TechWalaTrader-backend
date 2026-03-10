require('dotenv').config();
const mongoose = require('mongoose');
const Trade = require('./models/Trade'); // Model path same hona chahiye

// ✅ Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected for Cleaning'))
  .catch(err => console.log(err));

const cleanData = async () => {
  try {
    console.log('⏳ Deleting all data...');

    // ⚠️ DANGER: Ye command Trade collection ka SARA data delete kar degi
    const result = await Trade.deleteMany({});

    console.log(`🗑️  SUCCESS: Deleted ${result.deletedCount} trades from database.`);
    console.log('✨ Database is now clean and ready for fresh Notion data.');

    process.exit();
  } catch (error) {
    console.error('❌ Error Cleaning Data:', error);
    process.exit(1);
  }
};

cleanData();