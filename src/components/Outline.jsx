import styles from './Outline.module.css';

// The mystery country's shape: the built-in hint.
export default function Outline({ path, revealed, letter }) {
  return (
    <div className={`${styles.card} ${revealed ? styles.revealed : ''}`}>
      <svg viewBox="0 0 200 200" className={styles.shape} role="img" aria-label="Outline of the mystery country">
        <path d={path} />
      </svg>
      {letter && <span className={styles.letter}>Starts with <b>{letter}</b></span>}
    </div>
  );
}
