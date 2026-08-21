const express = require('express');
const Expense = require('../models/Expense');
const { CATEGORIES } = require('../models/Expense');
const requireAuth = require('../middleware/auth');
const { predictCategory, trainClassifier } = require('../ml/classifierService');

const router = express.Router();
router.use(requireAuth);

// List expenses (optionally filtered by month/year/category)
router.get('/', async (req, res) => {
  const { month, year, category } = req.query;
  const filter = { user: req.userId };

  if (month && year) {
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 1);
    filter.date = { $gte: start, $lt: end };
  } else if (year) {
    const start = new Date(Number(year), 0, 1);
    const end = new Date(Number(year) + 1, 0, 1);
    filter.date = { $gte: start, $lt: end };
  }
  if (category) filter.category = category;

  const expenses = await Expense.find(filter).sort({ date: -1 });
  res.json({ expenses });
});

// Get ML category suggestion for a merchant/description without saving
router.post('/suggest-category', (req, res) => {
  const { merchant, description } = req.body;
  const prediction = predictCategory(merchant, description);
  res.json(prediction);
});

// Create a manual expense. If no category is supplied, the classifier
// predicts one automatically.
router.post('/', async (req, res) => {
  try {
    const { amount, merchant, description, category, date, source, receiptImagePath } = req.body;

    if (amount === undefined || amount === null || isNaN(Number(amount))) {
      return res.status(400).json({ error: 'A numeric amount is required' });
    }

    let finalCategory = category;
    let categorySource = 'manual';

    if (!finalCategory) {
      const prediction = predictCategory(merchant, description);
      finalCategory = prediction.category;
      categorySource = 'predicted';
    } else if (!CATEGORIES.includes(finalCategory)) {
      return res.status(400).json({ error: `category must be one of ${CATEGORIES.join(', ')}` });
    }

    const expense = await Expense.create({
      user: req.userId,
      amount: Number(amount),
      merchant: merchant || '',
      description: description || '',
      category: finalCategory,
      categorySource,
      date: date ? new Date(date) : new Date(),
      source: source || 'manual',
      receiptImagePath: receiptImagePath || null
    });

    res.status(201).json({ expense });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create expense', details: err.message });
  }
});

// Update an expense. If the category is changed by the user, this is
// treated as a labeled training example and the classifier is retrained
// so future predictions improve ("learning from spending patterns").
router.put('/:id', async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, user: req.userId });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });

    const { amount, merchant, description, category, date } = req.body;
    const categoryChanged = category && category !== expense.category;

    if (amount !== undefined) expense.amount = Number(amount);
    if (merchant !== undefined) expense.merchant = merchant;
    if (description !== undefined) expense.description = description;
    if (date !== undefined) expense.date = new Date(date);
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `category must be one of ${CATEGORIES.join(', ')}` });
      }
      expense.category = category;
      expense.categorySource = 'manual'; // user-confirmed label
    }

    await expense.save();

    if (categoryChanged) {
      // Retrain in the background using this correction + all manual data.
      trainClassifier().catch((e) => console.error('Retrain failed:', e.message));
    }

    res.json({ expense });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update expense', details: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  const result = await Expense.deleteOne({ _id: req.params.id, user: req.userId });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Expense not found' });
  }
  res.json({ success: true });
});

module.exports = router;
