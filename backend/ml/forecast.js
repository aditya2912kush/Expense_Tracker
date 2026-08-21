

function monthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}


function linearRegression(points) {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: points[0][1] };

  const sumX = points.reduce((s, p) => s + p[0], 0);
  const sumY = points.reduce((s, p) => s + p[1], 0);
  const sumXY = points.reduce((s, p) => s + p[0] * p[1], 0);
  const sumXX = points.reduce((s, p) => s + p[0] * p[0], 0);

  const denominator = n * sumXX - sumX * sumX;
  if (denominator === 0) {
    return { slope: 0, intercept: sumY / n };
  }

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

/**
 * @param {Array} expenses 
 * @param {Array} budgets 
 * @returns 
 */
function buildForecast(expenses, budgets = []) {
  
  const monthlyTotals = new Map(); 
  const monthlyCategoryTotals = new Map(); 

  for (const exp of expenses) {
    const mk = monthKey(exp.date);
    monthlyTotals.set(mk, (monthlyTotals.get(mk) || 0) + exp.amount);

    if (!monthlyCategoryTotals.has(exp.category)) {
      monthlyCategoryTotals.set(exp.category, new Map());
    }
    const catMap = monthlyCategoryTotals.get(exp.category);
    catMap.set(mk, (catMap.get(mk) || 0) + exp.amount);
  }

  const sortedMonths = Array.from(monthlyTotals.keys()).sort();

  if (sortedMonths.length === 0) {
    return {
      hasEnoughData: false,
      message: 'No expense history yet. Log a few expenses to unlock forecasts.',
      predictedNextMonthTotal: 0,
      categoryForecasts: [],
      budgetAlerts: [],
      savingsRecommendations: []
    };
  }


  const monthIndex = new Map(sortedMonths.map((m, i) => [m, i]));
  const nextX = sortedMonths.length;

  const overallPoints = sortedMonths.map((m) => [monthIndex.get(m), monthlyTotals.get(m)]);
  const { slope: overallSlope, intercept: overallIntercept } = linearRegression(overallPoints);
  let predictedNextMonthTotal = overallSlope * nextX + overallIntercept;
  predictedNextMonthTotal = Math.max(0, predictedNextMonthTotal);

  const lastMonthTotal = monthlyTotals.get(sortedMonths[sortedMonths.length - 1]);

  // Per-category forecasts
  const categoryForecasts = [];
  for (const [category, catMonthMap] of monthlyCategoryTotals.entries()) {
    const points = sortedMonths
      .filter((m) => catMonthMap.has(m))
      .map((m) => [monthIndex.get(m), catMonthMap.get(m)]);

    const { slope, intercept } = linearRegression(points);
    let predicted = slope * nextX + intercept;
    predicted = Math.max(0, predicted);

    const lastValue = catMonthMap.get(sortedMonths[sortedMonths.length - 1]) || 0;
    const trend = slope > 0.5 ? 'rising' : slope < -0.5 ? 'falling' : 'stable';

    categoryForecasts.push({
      category,
      lastMonthSpend: Number(lastValue.toFixed(2)),
      predictedNextMonth: Number(predicted.toFixed(2)),
      trend
    });
  }
  categoryForecasts.sort((a, b) => b.predictedNextMonth - a.predictedNextMonth);

  // Budget overrun flags: compare predicted next-month spend per category vs user budgets
  const budgetAlerts = [];
  for (const budget of budgets) {
    const forecast = categoryForecasts.find((c) => c.category === budget.category);
    const predicted = forecast ? forecast.predictedNextMonth : 0;
    if (predicted > budget.monthlyLimit) {
      budgetAlerts.push({
        category: budget.category,
        monthlyLimit: budget.monthlyLimit,
        predictedSpend: predicted,
        overBy: Number((predicted - budget.monthlyLimit).toFixed(2))
      });
    }
  }

  // Savings recommendations: flag the fastest-rising categories as
  // opportunities to cut back, and suggest a target based on the
  // overall predicted increase.
  const savingsRecommendations = categoryForecasts
    .filter((c) => c.trend === 'rising')
    .slice(0, 3)
    .map((c) => ({
      category: c.category,
      message: `${c.category} spending is trending upward (projected ${c.predictedNextMonth} next month). Consider capping it near ${Math.round(c.lastMonthSpend * 0.9)} to save roughly ${Math.round(c.predictedNextMonth * 0.1)} next month.`
    }));

  const overallTrendDelta = predictedNextMonthTotal - lastMonthTotal;
  if (overallTrendDelta > 0) {
    savingsRecommendations.push({
      category: 'Overall',
      message: `Total spending is projected to rise by about ${Math.round(overallTrendDelta)} next month compared to last month. Review the rising categories above to stay on budget.`
    });
  }

  return {
    hasEnoughData: sortedMonths.length >= 2,
    monthsAnalyzed: sortedMonths.length,
    lastMonthTotal: Number(lastMonthTotal.toFixed(2)),
    predictedNextMonthTotal: Number(predictedNextMonthTotal.toFixed(2)),
    categoryForecasts,
    budgetAlerts,
    savingsRecommendations
  };
}

module.exports = { buildForecast, monthKey, linearRegression };
