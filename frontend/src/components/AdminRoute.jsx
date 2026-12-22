import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Use inside ProtectedRoute. Everyone but admins is sent to the dashboard.
export default function AdminRoute() {
  const { user } = useAuth();
  return user.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}
