// Simple flat illustrations drawn in code (no image files needed).

export function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

export function RegisterIllustration() {
  return (
    <svg viewBox="0 0 240 190" width="240" height="190" aria-hidden="true">
      <ellipse cx="120" cy="172" rx="96" ry="10" fill="#e7e0d4" />
      {/* register book */}
      <rect x="46" y="40" width="120" height="124" rx="10" fill="#fff" stroke="#1f1b16" strokeWidth="3" />
      <rect x="46" y="40" width="20" height="124" rx="6" fill="#e2711d" stroke="#1f1b16" strokeWidth="3" />
      {[64, 84, 104, 124, 144].map((y) => (
        <g key={y}>
          <line x1="78" y1={y} x2="130" y2={y} stroke="#e7e0d4" strokeWidth="4" strokeLinecap="round" />
          <circle cx="148" cy={y} r="5" fill={y === 104 ? '#c0392b' : '#2e7d4f'} />
        </g>
      ))}
      {/* speech bubble */}
      <path d="M150 14h70a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10h-44l-14 12v-12h-12a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10z" fill="#fdebd9" stroke="#1f1b16" strokeWidth="3" />
      {[166, 178, 190, 202, 214].map((x, i) => (
        <line key={x} x1={x} y1={39 - [6, 12, 16, 10, 5][i]} x2={x} y2={39 + [6, 12, 16, 10, 5][i]} stroke="#e2711d" strokeWidth="4" strokeLinecap="round" />
      ))}
      {/* hard hat */}
      <path d="M14 150a26 26 0 0 1 52 0z" fill="#f2b33d" stroke="#1f1b16" strokeWidth="3" />
      <rect x="8" y="148" width="64" height="9" rx="4" fill="#f2b33d" stroke="#1f1b16" strokeWidth="3" />
    </svg>
  );
}
