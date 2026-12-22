import { Link, useLocation } from 'react-router-dom';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FIELDS = [
  { label: 'Email', name: 'email', type: 'email', autoComplete: 'email' },
  { label: 'Password', name: 'password', type: 'password', autoComplete: 'current-password' },
];

export default function Login() {
  const { login, expired } = useAuth();
  const { state } = useLocation();

  return (
    <AuthForm
      title="Log in"
      fields={FIELDS}
      submitLabel="Log in"
      onSubmit={({ email, password }) => login(email, password)}
    >
      {expired && <p role="status">Your session expired. Please log in again.</p>}
      <p>No account? <Link to="/register" state={state}>Register</Link></p>
    </AuthForm>
  );
}
