import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { CURRENCIES, useTheme } from '../context/ThemeContext.jsx';
import Loading from './Loading.jsx';
import Logo from './Logo.jsx';
import LogoutButton from './LogoutButton.jsx';
import ThemeButton from './ThemeButton.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const { currency, setCurrency } = useTheme();

  return (
    <>
      <header className="nav">
        <Logo />
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/transactions">Transactions</NavLink>
          {user.role === 'admin' && <NavLink to="/users">Users</NavLink>}
        </nav>
        <div className="nav-actions">
          <label>
            Currency
            <select aria-label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
            </select>
          </label>
          <ThemeButton />
          <span className="who">
            <span>Hello, User</span>
            <span className={`badge ${user.role}`}>{user.role}</span>
          </span>
          <LogoutButton onConfirm={logout} />
        </div>
      </header>
      <main className="content">
        {/* Keeps the navigation on screen while a page loads. */}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}
