const express = require('express');
const Expense = require('../models/Expense');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const { buildForecast } = require('../ml/forecast');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const [expenses, user] = await Promise.all([
      Expense.find({ user: req.userId }).select('amount category date').lean(),
      User.findById(req.userId).select('budgets').lean()
    ]);

    const report = buildForecast(expenses, user?.budgets || []);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: 'Failed to build forecast', details: err.message });
  }
});

module.exports = router;
