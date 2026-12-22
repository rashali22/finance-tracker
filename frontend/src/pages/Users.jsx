import { useState } from 'react';
import { api } from '../api.js';
import Loading from '../components/Loading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApiData } from '../hooks/useApiData.js';

const ROLES = ['admin', 'user', 'read-only'];

export default function Users() {
  const { user: me } = useAuth();
  const [version, setVersion] = useState(0); // goes up after a change, to reload
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const { data, loading } = useApiData('/users', version);

  // Sends one change, then reloads the list.
  async function change(path, options, message) {
    setBusy(true);
    setNotice('');
    try {
      await api(path, options);
      setNotice(message);
    } catch {
      // api() already shows the error.
    }
    setVersion((v) => v + 1);
    setBusy(false);
  }

  function changeRole(user, role) {
    if (!window.confirm(`Change the role of ${user.email} to ${role}?`)) return;
    change(
      `/users/${user.id}/role`,
      { method: 'PATCH', body: { role } },
      `${user.email} is now ${role}. It applies at their next login.`
    );
  }

  function remove(user) {
    if (!window.confirm(`Delete ${user.email} and all their transactions? This cannot be undone.`)) return;
    change(`/users/${user.id}`, { method: 'DELETE' }, `${user.email} was deleted.`);
  }

  return (
    <>
      <h1>Users</h1>
      <p>A new role applies at the user's next login. You cannot change or delete your own account.</p>
      <p role="status">{notice}</p>

      {!data && loading && <Loading />}
      {data && (
        <div className="panel table-scroll">
          <table className="users">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}{u.id === me.id && ' (you)'}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      aria-label={`Role of ${u.email}`}
                      value={u.role}
                      disabled={busy || u.id === me.id}
                      onChange={(e) => changeRole(u, e.target.value)}
                    >
                      {ROLES.map((role) => <option key={role}>{role}</option>)}
                    </select>
                  </td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <button type="button" className="danger" disabled={busy || u.id === me.id} onClick={() => remove(u)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
