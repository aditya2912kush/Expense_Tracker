const { NaiveBayesClassifier } = require('./naiveBayesClassifier');
const seedData = require('./trainingData');
const Expense = require('../models/Expense');

const classifier = new NaiveBayesClassifier();

function textFor(expense) {
  return `${expense.merchant || ''} ${expense.description || ''}`.trim();
}

async function trainClassifier() {
  const manualExpenses = await Expense.find({
    categorySource: 'manual',
    $or: [{ merchant: { $ne: '' } }, { description: { $ne: '' } }]
  })
    .select('merchant description category')
    .lean();

  const realExamples = manualExpenses
    .map((e) => ({ text: textFor(e), category: e.category }))
    .filter((e) => e.text.trim().length > 0);

  classifier.train([...seedData, ...realExamples]);
  return { seedCount: seedData.length, realCount: realExamples.length };
}

function predictCategory(merchant, description) {
  const text = `${merchant || ''} ${description || ''}`.trim();
  return classifier.predict(text);
}

module.exports = { classifier, trainClassifier, predictCategory };
