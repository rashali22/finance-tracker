import { useRef } from 'react';

// Asks before logging out. A <dialog> keeps focus inside and closes on Escape.
export default function LogoutButton({ onConfirm }) {
  const dialog = useRef(null);

  return (
    <>
      <button type="button" onClick={() => dialog.current.showModal()}>Log out</button>
      <dialog ref={dialog} className="confirm" aria-labelledby="logout-question">
        <p id="logout-question">Are you sure you want to logout?</p>
        <div className="confirm-actions">
          <button type="button" autoFocus onClick={() => dialog.current.close()}>Cancel</button>
          <button type="button" className="primary" onClick={onConfirm}>Logout</button>
        </div>
      </dialog>
    </>
  );
}
