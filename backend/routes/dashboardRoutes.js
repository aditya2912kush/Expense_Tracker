const express = require('express');
const Expense = require('../models/Expense');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// Category breakdown + daily trend for a given month.
router.get('/monthly', async (req, res) => {
  const { month, year } = req.query;
  const now = new Date();
  const m = month ? Number(month) : now.getMonth() + 1;
  const y = year ? Number(year) : now.getFullYear();

  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);

  const expenses = await Expense.find({
    user: req.userId,
    date: { $gte: start, $lt: end }
  }).lean();

  const byCategory = {};
  const byDay = {};
  let total = 0;

  for (const e of expenses) {
    byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    const day = new Date(e.date).getDate();
    byDay[day] = (byDay[day] || 0) + e.amount;
    total += e.amount;
  }

  res.json({
    month: m,
    year: y,
    total: Number(total.toFixed(2)),
    transactionCount: expenses.length,
    byCategory: Object.entries(byCategory).map(([category, amount]) => ({
      category,
      amount: Number(amount.toFixed(2))
    })),
    byDay: Object.entries(byDay)
      .map(([day, amount]) => ({ day: Number(day), amount: Number(amount.toFixed(2)) }))
      .sort((a, b) => a.day - b.day)
  });
});

// Month-by-month totals across a year, for the yearly dashboard.
router.get('/yearly', async (req, res) => {
  const { year } = req.query;
  const y = year ? Number(year) : new Date().getFullYear();

  const start = new Date(y, 0, 1);
  const end = new Date(y + 1, 0, 1);

  const expenses = await Expense.find({
    user: req.userId,
    date: { $gte: start, $lt: end }
  }).lean();

  const byMonth = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, amount: 0 }));
  const byCategory = {};
  let total = 0;

  for (const e of expenses) {
    const monthIdx = new Date(e.date).getMonth();
    byMonth[monthIdx].amount += e.amount;
    byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    total += e.amount;
  }

  res.json({
    year: y,
    total: Number(total.toFixed(2)),
    byMonth: byMonth.map((m) => ({ month: m.month, amount: Number(m.amount.toFixed(2)) })),
    byCategory: Object.entries(byCategory).map(([category, amount]) => ({
      category,
      amount: Number(amount.toFixed(2))
    }))
  });
});

module.exports = router;
