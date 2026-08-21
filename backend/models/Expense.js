const mongoose = require('mongoose');

const CATEGORIES = [
  'Food',
  'Grocery',
  'Transport',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Health',
  'Education',
  'Other'
];

const expenseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    merchant: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    // Whether the category was picked by the user or predicted by the classifier.
    categorySource: { type: String, enum: ['manual', 'predicted'], default: 'manual' },
    date: { type: Date, required: true, default: Date.now },
    source: { type: String, enum: ['manual', 'receipt_ocr'], default: 'manual' },
    receiptImagePath: { type: String, default: null }
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.CATEGORIES = CATEGORIES;
