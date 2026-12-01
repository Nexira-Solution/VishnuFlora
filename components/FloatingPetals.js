// Decorative petals drifting down the hero. Pure CSS, no JS, aria-hidden.
// Positions are fixed (no Math.random) so server and client markup always match.
const PETALS = [
  { l: '6%', s: 18, d: 0, t: 15, c: '#F26D9A' },
  { l: '16%', s: 12, d: 4, t: 12, c: '#FFB627' },
  { l: '27%', s: 22, d: 8, t: 17, c: '#FAD1DE' },
  { l: '39%', s: 14, d: 2, t: 13, c: '#A78BFA' },
  { l: '52%', s: 20, d: 6, t: 16, c: '#FF8A65' },
  { l: '63%', s: 12, d: 10, t: 12, c: '#F26D9A' },
  { l: '74%', s: 24, d: 3, t: 18, c: '#FFD36B' },
  { l: '85%', s: 16, d: 7, t: 14, c: '#FAD1DE' },
  { l: '93%', s: 20, d: 1, t: 15, c: '#8FD3A9' },
];

export default function FloatingPetals({ className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="absolute -top-8 animate-drift petal"
          style={{
            left: p.l,
            width: p.s,
            height: p.s,
            background: p.c,
            opacity: 0,
            animationDelay: `${p.d}s`,
            animationDuration: `${p.t}s`,
          }}
        />
      ))}
    </div>
  );
}
