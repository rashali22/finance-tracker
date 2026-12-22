import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { onApi } from '../api.js';

// Shows the latest API error on any page.
export default function ApiError() {
  const [message, setMessage] = useState('');
  const { pathname } = useLocation();

  useEffect(() => onApi('error', setMessage), []);
  useEffect(() => setMessage(''), [pathname]);

  if (!message) return null;
  return (
    <div className="alert" role="alert">
      <span>{message}</span>
      <button type="button" onClick={() => setMessage('')}>Dismiss</button>
    </div>
  );
}
