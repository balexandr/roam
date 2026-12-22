import styles from './WorldMap.module.css';

// Every guess painted in its heat color; the answer lights up at the end.
export default function WorldMap({ geo, rows, answer, revealed }) {
  const fill = new Map(rows.map((r) => [r.i, r.band.color]));
  if (revealed) fill.set(answer, 'var(--brass)');
  return (
    <div className={styles.map}>
      <svg viewBox={`0 0 ${geo.w} ${geo.h}`} role="img" aria-label="World map of your guesses">
        {geo.map.map((m, k) => (
          <path key={k} d={m.d} style={fill.has(m.i) ? { fill: fill.get(m.i) } : undefined} className={fill.has(m.i) ? styles.lit : ''} />
        ))}
      </svg>
    </div>
  );
}
