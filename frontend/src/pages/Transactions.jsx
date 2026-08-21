import { useEffect, useState } from 'react';
import { ExpenseAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney, CATEGORIES, CATEGORY_COLORS } from '../utils/format';

export default function Transactions() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);

  function load() {
    setLoading(true);
    ExpenseAPI.list(categoryFilter ? { category: categoryFilter } : {})
      .then(({ data }) => setExpenses(data.expenses))
      .finally(() => setLoading(false));
  }

  useEffect(load, [categoryFilter]);

  async function handleCategoryChange(expense, newCategory) {
    await ExpenseAPI.update(expense._id, { category: newCategory });
    setEditingId(null);
    load();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this expense?')) return;
    await ExpenseAPI.remove(id);
    load();
  }

  const currency = user?.currency || 'USD';

  return (
    <div>
      <div className="page-header">
        <span className="eyebrow">History</span>
        <h1>Transactions</h1>
        <p>Every expense, synced across your devices. Correct a category and the ML model retrains on it.</p>
      </div>

      <div style={{ marginBottom: 18 }}>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={selectStyle}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading…</p>}

      {!loading && expenses.length === 0 && (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>
          No transactions yet. Add your first expense to see it here.
        </div>
      )}

      {!loading && expenses.map((exp) => (
        <div key={exp._id} className="receipt-row">
          <div className="r-main">
            <span className="r-merchant">{exp.merchant || exp.description || 'Untitled expense'}</span>
            <span className="r-meta">
              {new Date(exp.date).toLocaleDateString()}
              {exp.description && exp.merchant ? ` · ${exp.description}` : ''}
              {exp.source === 'receipt_ocr' ? ' · via receipt scan' : ''}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {editingId === exp._id ? (
              <select
                autoFocus
                defaultValue={exp.category}
                onChange={(e) => handleCategoryChange(exp, e.target.value)}
                onBlur={() => setEditingId(null)}
                style={selectStyle}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            ) : (
              <span
                className="pill"
                style={{ borderColor: CATEGORY_COLORS[exp.category], color: CATEGORY_COLORS[exp.category], cursor: 'pointer' }}
                onClick={() => setEditingId(exp._id)}
                title="Click to correct category"
              >
                {exp.category}{exp.categorySource === 'predicted' ? ' · ML' : ''}
              </span>
            )}

            <span className="r-amount">{formatMoney(exp.amount, currency)}</span>

            <div className="r-actions">
              <button className="icon-btn" onClick={() => handleDelete(exp._id)}>Delete</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const selectStyle = {
  background: 'var(--surface-raised)',
  border: '1px solid var(--border)',
  color: 'var(--text)',
  borderRadius: 6,
  padding: '8px 10px',
  fontSize: 13.5
};
