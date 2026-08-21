const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const requireAuth = require('../middleware/auth');
const { parseReceipt } = require('../ocr/receiptParser');
const { predictCategory } = require('../ml/classifierService');

const router = express.Router();
router.use(requireAuth);

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = `${req.userId}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (req, file, cb) => {
    if (/^image\/(png|jpe?g|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only PNG/JPEG/WEBP receipt images are supported'));
  }
});

// Upload a receipt image -> OCR extraction -> ML category suggestion.
// Does NOT save an expense yet; returns extracted fields so the frontend
// can show a prefilled, editable confirmation form before saving.
router.post('/upload', upload.single('receipt'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No receipt image uploaded' });

  try {
    const extracted = await parseReceipt(req.file.path);
    const prediction = predictCategory(extracted.merchant, '');

    res.json({
      extracted: {
        merchant: extracted.merchant,
        amount: extracted.amount,
        date: extracted.date,
        ocrConfidence: extracted.confidence
      },
      suggestedCategory: prediction.category,
      categoryConfidence: prediction.confidence,
      receiptImagePath: `/uploads/${req.file.filename}`
    });
  } catch (err) {
    res.status(500).json({ error: 'OCR processing failed', details: err.message });
  }
});

module.exports = router;
