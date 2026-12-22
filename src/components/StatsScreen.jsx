import { IconClose } from './Icons';
import { MAX_GUESSES } from '../utils/game';
import styles from './StatsScreen.module.css';

export default function StatsScreen({ stats, winPct, todayGuesses, onClose }) {
  const counts = Array.from({ length: MAX_GUESSES }, (_, k) => stats.distribution[k + 1] || 0);
  const max = Math.max(1, ...counts);
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Statistics</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close"><IconClose /></button>
        </div>

        <div className={styles.statsGrid}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.gamesPlayed}</span>
            <span className={styles.statLabel}>Played</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{winPct}%</span>
            <span className={styles.statLabel}>Win %</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.currentStreak}</span>
            <span className={styles.statLabel}>Streak</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.maxStreak}</span>
            <span className={styles.statLabel}>Best streak</span>
          </div>
        </div>

        <div className={styles.dist}>
          <p className={styles.distTitle}>Guesses to find it</p>
          {counts.map((c, k) => (
            <div key={k} className={styles.distRow}>
              <span className={styles.distNum}>{k + 1}</span>
              <div className={styles.distTrack}>
                <div className={`${styles.distBar} ${todayGuesses === k + 1 ? styles.today : ''}`} style={{ width: `${Math.max(8, (c / max) * 100)}%` }}>
                  {c}
                </div>
              </div>
            </div>
          ))}
        </div>

        <button className={styles.doneButton} onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
