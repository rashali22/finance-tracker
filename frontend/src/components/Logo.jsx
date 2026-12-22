// The FinTrack mark (the same drawing as public/favicon.svg) and name.
export default function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#1f5fd6" />
        <path d="M8 24v-6M14 24v-9M20 24v-12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M7 13l7-5 4 3 7-5" fill="none" stroke="#5eead4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      FinTrack
    </span>
  );
}
