const SYMBOLS = { USD: '$', INR: '₹', EUR: '€', GBP: '£' };

export function formatMoney(amount, currency = 'USD') {
  const symbol = SYMBOLS[currency] || '$';
  const value = Number(amount || 0);
  return `${symbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const CATEGORY_COLORS = {
  Food: '#e8b14f',
  Transport: '#5b9bd5',
  Utilities: '#9b8ac4',
  Entertainment: '#d97066',
  Shopping: '#6fbf8b',
  Health: '#4fc3c7',
  Education: '#e69fd1',
  Other: '#8b9a9d'
};

export const CATEGORIES = [
  'Food', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Health', 'Education', 'Other'
];
