import { useEffect, useState } from 'react';
import { ForecastAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney, CATEGORY_COLORS } from '../utils/format';

const TREND_LABEL = {
  rising: { text: 'Rising', color: 'var(--negative)' },
  falling: { text: 'Falling', color: 'var(--positive)' },
  stable: { text: 'Stable', color: 'var(--text-muted)' }
};

export default function Forecast() {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const currency = user?.currency || 'USD';

  useEffect(() => {
    ForecastAPI.get().then(({ data }) => setReport(data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Building forecast…</p>;

  if (!report?.hasEnoughData) {
    return (
      <div>
        <PageHeader />
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
          {report?.message || 'Log at least two months of expenses to unlock AI forecasts.'}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader monthsAnalyzed={report.monthsAnalyzed} />

      <div className="card-grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card stat-card">
          <span className="label">Last month's total</span>
          <span className="value">{formatMoney(report.lastMonthTotal, currency)}</span>
        </div>
        <div className="card stat-card">
          <span className="label">Predicted next month</span>
          <span className={`value ${report.predictedNextMonthTotal > report.lastMonthTotal ? 'negative' : 'positive'}`}>
            {formatMoney(report.predictedNextMonthTotal, currency)}
          </span>
        </div>
      </div>

      {report.budgetAlerts.length > 0 && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'var(--negative)' }}>
          <h3 style={{ marginBottom: 12, color: 'var(--negative)' }}>⚠ Budget overrun alerts</h3>
          {report.budgetAlerts.map((a) => (
            <p key={a.category} style={{ fontSize: 14, margin: '6px 0', color: 'var(--text)' }}>
              <strong>{a.category}</strong> is projected to hit {formatMoney(a.predictedSpend, currency)} next month —
              {' '}{formatMoney(a.overBy, currency)} over your {formatMoney(a.monthlyLimit, currency)} budget.
            </p>
          ))}
        </div>
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 14 }}>Category forecast for next month</h3>
        {report.categoryForecasts.map((c) => (
          <div key={c.category} className="forecast-row">
            <div className="forecast-cat">
              <span className="dot" style={{ background: CATEGORY_COLORS[c.category] || '#8b9a9d' }} />
              {c.category}
            </div>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              last {formatMoney(c.lastMonthSpend, currency)}
            </span>
            <span className="mono" style={{ fontWeight: 600 }}>
              → {formatMoney(c.predictedNextMonth, currency)}
            </span>
            <span className="pill" style={{ color: TREND_LABEL[c.trend].color, borderColor: TREND_LABEL[c.trend].color }}>
              {TREND_LABEL[c.trend].text}
            </span>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 14 }}>💡 Savings recommendations</h3>
        {report.savingsRecommendations.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Your spending looks stable — no big changes detected.</p>
        ) : (
          report.savingsRecommendations.map((r, i) => (
            <p key={i} style={{ fontSize: 14, margin: '8px 0', lineHeight: 1.5 }}>{r.message}</p>
          ))
        )}
      </div>

      <style>{`
        .forecast-row {
          display: grid;
          grid-template-columns: 1.4fr 1fr 1fr auto;
          align-items: center;
          gap: 12px;
          padding: 10px 4px;
          border-bottom: 1px solid var(--border);
          font-size: 14px;
        }
        .forecast-row:last-child { border-bottom: none; }
        .forecast-cat { display: flex; align-items: center; gap: 8px; font-weight: 600; }
        .dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
        @media (max-width: 700px) {
          .forecast-row { grid-template-columns: 1fr; gap: 4px; }
        }
      `}</style>
    </div>
  );
}

function PageHeader({ monthsAnalyzed }) {
  return (
    <div className="page-header">
      <span className="eyebrow">AI insights</span>
      <h1>Forecast & recommendations</h1>
      <p>
        {monthsAnalyzed
          ? `Based on a linear trend across ${monthsAnalyzed} months of your spending history.`
          : 'Predicted spend and savings tips based on your history.'}
      </p>
    </div>
  );
}
