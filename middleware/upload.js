const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 1. Ensure 'uploads' directory exists
// Agar 'uploads' folder nahi hai to create kar dega (Error se bachne ke liye)
const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// 2. Storage Engine Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Files kahan save hongi (Temporary)
    cb(null, 'uploads/'); 
  },
  filename: function (req, file, cb) {
    // File ka naam unique banane ke liye: Timestamp + Original Name
    // Ex: 17154234234-screenshot.png
    cb(null, Date.now() + '-' + file.originalname);
  }
});

// 3. File Filter (Optional: Sirf Images allow karne ke liye)
const fileFilter = (req, file, cb) => {
  const allowedFileTypes = /jpeg|jpg|png|webp/;
  const extname = allowedFileTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedFileTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Error: Images Only! (jpeg, jpg, png, webp)'));
  }
};

// 4. Initialize Multer
const upload = multer({
  storage: storage,
  limits: { fileSize: 1024 * 1024 * 5 }, // Limit: 5MB
  fileFilter: fileFilter
});

module.exports = upload;