import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExpenseAPI } from '../api/api';
import ReceiptUpload from '../components/ReceiptUpload';
import { CATEGORIES } from '../utils/format';

const emptyForm = {
  amount: '',
  merchant: '',
  description: '',
  category: '',
  date: new Date().toISOString().slice(0, 10),
  source: 'manual',
  receiptImagePath: null
};

export default function AddExpense() {
  const [mode, setMode] = useState('manual'); 
  const [form, setForm] = useState(emptyForm);
  const [suggestion, setSuggestion] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

 
  useEffect(() => {
    if (mode !== 'manual') return;
    if (!form.merchant && !form.description) {
      setSuggestion(null);
      return;
    }
    const handle = setTimeout(() => {
      ExpenseAPI.suggestCategory({ merchant: form.merchant, description: form.description })
        .then(({ data }) => setSuggestion(data))
        .catch(() => {});
    }, 400);
    return () => clearTimeout(handle);
  }, [form.merchant, form.description, mode]);

  function handleExtracted(data) {
    setMode('receipt');
    setForm((f) => ({
      ...f,
      amount: data.extracted.amount ?? f.amount,
      merchant: data.extracted.merchant ?? f.merchant,
      date: data.extracted.date ? data.extracted.date.slice(0, 10) : f.date,
      category: data.suggestedCategory,
      source: 'receipt_ocr',
      receiptImagePath: data.receiptImagePath
    }));
    setSuggestion({ category: data.suggestedCategory, confidence: data.categoryConfidence });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.amount || Number(form.amount) <= 0) {
      setError('Enter a valid amount greater than 0');
      return;
    }

    setSaving(true);
    try {
      await ExpenseAPI.create({
        ...form,
        category: form.category || undefined 
      });
      setSuccess('Expense saved');
      setTimeout(() => navigate('/transactions'), 700);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <span className="eyebrow">New entry</span>
        <h1>Add an expense</h1>
        <p>Log manually, or scan a receipt and let OCR + ML fill in the details.</p>
      </div>

      <div className="toggle-group" style={{ marginBottom: 20, display: 'inline-flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
        <button type="button" className={`toggle-btn ${mode === 'manual' ? 'active' : ''}`} onClick={() => setMode('manual')} style={toggleStyle(mode === 'manual')}>
          Manual entry
        </button>
        <button type="button" className={`toggle-btn ${mode === 'receipt' ? 'active' : ''}`} onClick={() => setMode('receipt')} style={toggleStyle(mode === 'receipt')}>
          Scan receipt
        </button>
      </div>

      {mode === 'receipt' && (
        <div className="card" style={{ marginBottom: 20 }}>
          <ReceiptUpload onExtracted={handleExtracted} />
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <form className="card" style={{ maxWidth: 520 }} onSubmit={handleSubmit}>
        <div className="form-field">
          <label>Amount</label>
          <input
            type="number" step="0.01" min="0" required
            value={form.amount}
            onChange={(e) => update('amount', e.target.value)}
            placeholder="0.00"
          />
        </div>
        <div className="form-field">
          <label>Merchant</label>
          <input value={form.merchant} onChange={(e) => update('merchant', e.target.value)} placeholder="e.g. Starbucks" />
        </div>
        <div className="form-field">
          <label>Description (optional)</label>
          <input value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="e.g. coffee with team" />
        </div>
        <div className="form-field">
          <label>Date</label>
          <input type="date" value={form.date} onChange={(e) => update('date', e.target.value)} />
        </div>
        <div className="form-field">
          <label>
            Category
            {suggestion && !form.category && (
              <span style={{ color: 'var(--accent)', marginLeft: 6 }}>
                — ML suggests {suggestion.category} ({Math.round((suggestion.confidence || 0) * 100)}% confident)
              </span>
            )}
          </label>
          <select value={form.category} onChange={(e) => update('category', e.target.value)}>
            <option value="">
              {suggestion ? `Auto: ${suggestion.category}` : 'Auto-detect with ML'}
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
          {saving ? 'Saving…' : 'Save expense'}
        </button>
      </form>
    </div>
  );
}

function toggleStyle(active) {
  return {
    background: active ? 'var(--accent)' : 'transparent',
    color: active ? '#17130a' : 'var(--text-muted)',
    border: 'none',
    padding: '9px 16px',
    fontSize: 13.5,
    fontWeight: 600
  };
}
