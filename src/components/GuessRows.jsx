import { MAX_GUESSES, DIRECTIONS } from '../utils/game';
import { DirectionArrow, HeatMark } from './Marks';
import styles from './GuessRows.module.css';

// Six rows: filled with each guess's distance, direction and heat.
export default function GuessRows({ geo, rows, freshIndex }) {
  return (
    <ol className={styles.rows} aria-label="Your guesses">
      {Array.from({ length: MAX_GUESSES }, (_, k) => {
        const r = rows[k];
        if (!r) return <li key={k} className={`${styles.row} ${styles.empty}`} aria-hidden="true" />;
        const name = geo.countries[r.i].n;
        const label = r.correct
          ? `${name}: correct`
          : `${name}: ${r.miles.toLocaleString()} miles, head ${DIRECTIONS[r.dir]}, ${r.band.label.toLowerCase()}${r.border ? ', shares a border' : ''}`;
        return (
          <li key={k} className={`${styles.row} ${k === freshIndex ? styles.fresh : ''} ${r.correct ? styles.hit : ''}`} aria-label={label}
            style={{ '--heat': r.band.color }}>
            <span className={styles.name}>
              {name}
              {r.border && <small>Shares a border</small>}
            </span>
            <span className={styles.miles}>{r.correct ? 'Found it' : `${r.miles.toLocaleString()} mi`}</span>
            <span className={styles.arrow}>{r.correct ? null : <DirectionArrow dir={r.dir} />}</span>
            <span className={styles.heat} title={r.band.label}><HeatMark band={r.band} /></span>
          </li>
        );
      })}
    </ol>
  );
}
