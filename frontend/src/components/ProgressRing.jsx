const SIZE = 76;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ProgressRing({ segments, centerValue, centerLabel }) {
  const total = segments.reduce((sum, s) => sum + (s.value || 0), 0);
  let cumulative = 0;

  return (
    <div className="progress-ring">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--border)" strokeWidth={STROKE} />
        {total > 0 && segments.map((s, i) => {
          if (!s.value) return null;
          const arcLength = (s.value / total) * CIRCUMFERENCE;
          const offset = -cumulative;
          cumulative += arcLength;
          return (
            <circle key={i} cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={s.color} strokeWidth={STROKE}
              strokeLinecap="round" strokeDasharray={`${arcLength} ${CIRCUMFERENCE - arcLength}`} strokeDashoffset={offset}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} style={{ transition: 'stroke-dasharray 0.4s ease' }} />
          );
        })}
      </svg>
      <div className="progress-ring-center">
        <div className="value">{centerValue}</div>
        {centerLabel && <div className="label">{centerLabel}</div>}
      </div>
    </div>
  );
}
