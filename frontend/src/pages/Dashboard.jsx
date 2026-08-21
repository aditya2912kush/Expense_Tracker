import { useEffect, useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { DashboardAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney, MONTH_NAMES, CATEGORY_COLORS } from '../utils/format';

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [view, setView] = useState('monthly');
  const [monthlyData, setMonthlyData] = useState(null);
  const [yearlyData, setYearlyData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (view === 'monthly') {
      DashboardAPI.monthly(month, year).then(({ data }) => setMonthlyData(data)).finally(() => setLoading(false));
    } else {
      DashboardAPI.yearly(year).then(({ data }) => setYearlyData(data)).finally(() => setLoading(false));
    }
  }, [view, month, year]);

  const currency = user?.currency || 'USD';

  return (
    <div>
      <div className="page-header">
        <span className="eyebrow">Overview</span>
        <h1>Spending dashboard</h1>
        <p>Category breakdowns and trends across your synced expense history.</p>
      </div>

      <div className="dash-controls">
        <div className="toggle-group">
          <button className={`toggle-btn ${view === 'monthly' ? 'active' : ''}`} onClick={() => setView('monthly')}>Monthly</button>
          <button className={`toggle-btn ${view === 'yearly' ? 'active' : ''}`} onClick={() => setView('yearly')}>Yearly</button>
        </div>

        {view === 'monthly' && (
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        )}
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading…</p>}

      {!loading && view === 'monthly' && monthlyData && (
        <MonthlyView data={monthlyData} currency={currency} />
      )}
      {!loading && view === 'yearly' && yearlyData && (
        <YearlyView data={yearlyData} currency={currency} />
      )}

      <style>{`
        .dash-controls {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }
        .toggle-group {
          display: flex;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          overflow: hidden;
        }
        .toggle-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          padding: 9px 16px;
          font-size: 13.5px;
          font-weight: 600;
        }
        .toggle-btn.active {
          background: var(--accent);
          color: #17130a;
        }
        .dash-controls select {
          background: var(--surface);
          border: 1px solid var(--border);
          color: var(--text);
          border-radius: var(--radius-sm);
          padding: 9px 12px;
          font-size: 13.5px;
        }
      `}</style>
    </div>
  );
}

function MonthlyView({ data, currency }) {
  const pieData = data.byCategory;
  return (
    <>
      <div className="card-grid grid-3" style={{ marginBottom: 20 }}>
        <div className="card stat-card">
          <span className="label">Total spent</span>
          <span className="value">{formatMoney(data.total, currency)}</span>
        </div>
        <div className="card stat-card">
          <span className="label">Transactions</span>
          <span className="value">{data.transactionCount}</span>
        </div>
        <div className="card stat-card">
          <span className="label">Top category</span>
          <span className="value" style={{ fontSize: 20 }}>
            {pieData.length ? [...pieData].sort((a, b) => b.amount - a.amount)[0].category : '—'}
          </span>
        </div>
      </div>

      <div className="card-grid grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Category breakdown</h3>
          {pieData.length === 0 ? (
            <EmptyState text="No expenses logged for this month yet." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} dataKey="amount" nameKey="category" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {pieData.map((entry) => (
                    <Cell key={entry.category} fill={CATEGORY_COLORS[entry.category] || '#8b9a9d'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1d2428', border: '1px solid #262f34', borderRadius: 8 }}
                  formatter={(value) => formatMoney(value, currency)}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Daily spending trend</h3>
          {data.byDay.length === 0 ? (
            <EmptyState text="No daily data yet." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.byDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262f34" />
                <XAxis dataKey="day" stroke="#8b9a9d" fontSize={12} />
                <YAxis stroke="#8b9a9d" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#1d2428', border: '1px solid #262f34', borderRadius: 8 }}
                  formatter={(value) => formatMoney(value, currency)}
                />
                <Bar dataKey="amount" fill="#e8b14f" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </>
  );
}

function YearlyView({ data, currency }) {
  return (
    <>
      <div className="card-grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card stat-card">
          <span className="label">Total spent in {data.year}</span>
          <span className="value">{formatMoney(data.total, currency)}</span>
        </div>
        <div className="card stat-card">
          <span className="label">Monthly average</span>
          <span className="value">{formatMoney(data.total / 12, currency)}</span>
        </div>
      </div>

      <div className="card-grid grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Month-by-month spend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.byMonth.map((m) => ({ ...m, label: ['J','F','M','A','M','J','J','A','S','O','N','D'][m.month - 1] }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#262f34" />
              <XAxis dataKey="label" stroke="#8b9a9d" fontSize={12} />
              <YAxis stroke="#8b9a9d" fontSize={12} />
              <Tooltip
                contentStyle={{ background: '#1d2428', border: '1px solid #262f34', borderRadius: 8 }}
                formatter={(value) => formatMoney(value, currency)}
              />
              <Bar dataKey="amount" fill="#5b9bd5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Category breakdown</h3>
          {data.byCategory.length === 0 ? (
            <EmptyState text="No expenses logged for this year yet." />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={data.byCategory} dataKey="amount" nameKey="category" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {data.byCategory.map((entry) => (
                    <Cell key={entry.category} fill={CATEGORY_COLORS[entry.category] || '#8b9a9d'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1d2428', border: '1px solid #262f34', borderRadius: 8 }}
                  formatter={(value) => formatMoney(value, currency)}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </>
  );
}

function EmptyState({ text }) {
  return (
    <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
      {text}
    </div>
  );
}
