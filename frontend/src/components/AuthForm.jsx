import { useState } from 'react';
import ThemeButton from './ThemeButton.jsx';

// The card shared by the login and register pages.
export default function AuthForm({ title, fields, submitLabel, onSubmit, children }) {
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await onSubmit(Object.fromEntries(new FormData(event.target)));
    } catch {
      setBusy(false); // api() already shows the error
    }
  }

  return (
    <main className="card">
      <h1>{title}</h1>
      <form onSubmit={handleSubmit}>
        {fields.map(({ label, ...input }) => (
          <label key={input.name}>
            {label}
            <input required {...input} />
          </label>
        ))}
        <button type="submit" disabled={busy}>{busy ? 'Please wait...' : submitLabel}</button>
      </form>
      {children}
      <ThemeButton />
    </main>
  );
}
