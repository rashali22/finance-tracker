import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <>
      <h1>Dashboard</h1>
      <p>Welcome, {user.name}. Charts are coming soon.</p>
    </>
  );
}
