import { Link, useLocation } from 'react-router-dom';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FIELDS = [
  { label: 'Name', name: 'name', maxLength: 100, autoComplete: 'name' },
  { label: 'Email', name: 'email', type: 'email', autoComplete: 'email' },
  { label: 'Password (at least 8 characters)', name: 'password', type: 'password', minLength: 8, autoComplete: 'new-password' },
];

export default function Register() {
  const { register } = useAuth();
  const { state } = useLocation();

  return (
    <AuthForm
      title="Create account"
      fields={FIELDS}
      submitLabel="Register"
      onSubmit={({ name, email, password }) => register(name, email, password)}
    >
      <p>Already registered? <Link to="/login" state={state}>Log in</Link></p>
    </AuthForm>
  );
}
