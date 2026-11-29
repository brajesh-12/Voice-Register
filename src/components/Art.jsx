// Flat illustrations and small visual helpers, drawn in code.

// Neutral circle with the first letter, as in the design.
export function Avatar({ name }) {
  return <span className="avatar" style={{ background: '#e6e8eb', color: '#4a5059', borderRadius: '50%' }}>{name[0]}</span>;
}

export function RegisterIllustration() {
  return (
    <svg viewBox="0 0 260 200" width="260" height="200" aria-hidden="true">
      <ellipse cx="130" cy="182" rx="104" ry="10" fill="#e4e6ea" />
      <rect x="56" y="44" width="124" height="128" rx="12" fill="#fff" stroke="#16181d" strokeWidth="3" />
      <rect x="56" y="44" width="22" height="128" rx="8" fill="#2356ad" stroke="#16181d" strokeWidth="3" />
      {[70, 92, 114, 136, 156].map((y, i) => (
        <g key={y}>
          <line x1="90" y1={y} x2="140" y2={y} stroke="#e4e6ea" strokeWidth="5" strokeLinecap="round" />
          <circle cx="160" cy={y} r="6" fill={i === 2 ? '#c0392b' : i === 4 ? '#f2b33d' : '#23784a'} />
        </g>
      ))}
      <path d="M160 14h74a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12h-44l-16 13V68h-14a12 12 0 0 1-12-12V26a12 12 0 0 1 12-12z" fill="#e8eef9" stroke="#16181d" strokeWidth="3" />
      {[178, 191, 204, 217, 230].map((x, i) => (
        <line key={x} x1={x} y1={41 - [6, 12, 16, 10, 5][i]} x2={x} y2={41 + [6, 12, 16, 10, 5][i]} stroke="#2356ad" strokeWidth="4.5" strokeLinecap="round" />
      ))}
      <path d="M18 160a28 28 0 0 1 56 0z" fill="#f2b33d" stroke="#16181d" strokeWidth="3" />
      <rect x="12" y="158" width="68" height="10" rx="5" fill="#f2b33d" stroke="#16181d" strokeWidth="3" />
      <line x1="46" y1="133" x2="46" y2="158" stroke="#16181d" strokeWidth="3" />
    </svg>
  );
}
