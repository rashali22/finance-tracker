import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading />;
  if (user) return <Outlet />;

  // A token but no user means the server could not be asked. Keep the token.
  if (getToken()) {
    return (
      <main className="card">
        <p>Could not check your session.</p>
        <button type="button" onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }

  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
