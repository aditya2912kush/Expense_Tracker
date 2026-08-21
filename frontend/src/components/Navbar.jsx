import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard' },
  { to: '/add', label: 'Add expense' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/forecast', label: 'AI forecast' },
  { to: '/settings', label: 'Budgets' }
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="sidebar">
      <div className="brand">
        <span className="brand-mark">$</span>
        <span className="brand-name">Ledgerly</span>
      </div>

      <div className="nav-links">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
          <div>
            <div className="user-name">{user?.name}</div>
            <div className="user-email">{user?.email}</div>
          </div>
        </div>
        <button className="btn btn-secondary" style={{ width: '100%' }} onClick={logout}>
          Log out
        </button>
      </div>

      <style>{`
        .sidebar {
          width: 220px;
          flex-shrink: 0;
          background: var(--surface);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 22px 16px;
          position: sticky;
          top: 0;
          height: 100vh;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 32px;
          padding: 0 6px;
        }
        .brand-mark {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: var(--accent);
          color: #17130a;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-mono);
          font-weight: 700;
        }
        .brand-name {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 17px;
        }
        .nav-links {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
        }
        .nav-link {
          padding: 10px 12px;
          border-radius: 8px;
          color: var(--text-muted);
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
        }
        .nav-link:hover {
          color: var(--text);
          background: var(--surface-raised);
        }
        .nav-link.active {
          color: var(--text);
          background: var(--surface-raised);
          box-shadow: inset 3px 0 0 var(--accent);
        }
        .sidebar-footer {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding-top: 16px;
          border-top: 1px solid var(--border);
        }
        .user-chip {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 4px;
        }
        .user-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--violet);
          color: #17130a;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 13px;
          flex-shrink: 0;
        }
        .user-name {
          font-size: 13px;
          font-weight: 600;
        }
        .user-email {
          font-size: 11.5px;
          color: var(--text-muted);
        }
        @media (max-width: 900px) {
          .sidebar {
            width: 100%;
            height: auto;
            position: static;
            flex-direction: row;
            align-items: center;
            overflow-x: auto;
            padding: 12px;
          }
          .brand { margin-bottom: 0; margin-right: 12px; }
          .nav-links { flex-direction: row; }
          .sidebar-footer { display: none; }
        }
      `}</style>
    </nav>
  );
}
