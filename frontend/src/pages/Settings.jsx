import { useState } from 'react';
import { AuthAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES } from '../utils/format';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [budgets, setBudgets] = useState(() => {
    const map = {};
    (user?.budgets || []).forEach((b) => { map[b.category] = b.monthlyLimit; });
    return map;
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  function update(category, value) {
    setBudgets((b) => ({ ...b, [category]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    const payload = Object.entries(budgets)
      .filter(([, v]) => v !== '' && v !== undefined && v !== null)
      .map(([category, monthlyLimit]) => ({ category, monthlyLimit: Number(monthlyLimit) }));

    try {
      const { data } = await AuthAPI.updateBudgets(payload);
      updateUser(data.user);
      setSuccess('Budgets saved');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <span className="eyebrow">Preferences</span>
        <h1>Monthly budgets</h1>
        <p>Set a limit per category — the AI forecast will flag when you're projected to go over.</p>
      </div>

      {success && <div className="success-banner">{success}</div>}

      <form className="card" style={{ maxWidth: 480 }} onSubmit={handleSave}>
        {CATEGORIES.map((category) => (
          <div className="form-field" key={category}>
            <label>{category}</label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="No limit set"
              value={budgets[category] ?? ''}
              onChange={(e) => update(category, e.target.value)}
            />
          </div>
        ))}
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
          {saving ? 'Saving…' : 'Save budgets'}
        </button>
      </form>
    </div>
  );
}
