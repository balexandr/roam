import { useState, useEffect } from 'react';
import { IconClose, IconCheckmark, IconShare, IconLeaderboard } from './Icons';
import styles from './ResultScreen.module.css';
import { formatTime, msUntilNextEtMidnight, TITLES, MAX_GUESSES } from '../utils/game';
import { shareOrCopy } from '../utils/share';
import { GameLogo } from './GameLogo';
import PlayNext from './PlayNext';

// Next puzzle drops at midnight New York time, wherever the player is.
function getTimeToMidnight() {
  const diff = msUntilNextEtMidnight();
  return {
    hours: Math.floor(diff / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

function pad(n) { return String(n).padStart(2, '0'); }

export default function ResultScreen({ won, answerName, outline, puzzleNumber, guessCount, hintUsed, elapsedSeconds, generateShareText, stats, winPct, onDismiss, onViewLeaderboard }) {
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(getTimeToMidnight());
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowContent(true), 120);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setCountdown(getTimeToMidnight()), 1000);
    return () => clearInterval(interval);
  }, []);

  const shareText = generateShareText();

  const handleShare = async () => {
    if (!(await shareOrCopy(shareText))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={`${styles.overlay} ${showContent ? styles.visible : ''}`}>
      <div className={styles.modal}>
        <div className={styles.resultHeader}>
          <button className={styles.dismissBtn} onClick={onDismiss} aria-label="Close"><IconClose /></button>
          <span className={styles.badge}>
            {outline
              ? <svg viewBox="0 0 200 200" width="64" height="64" aria-hidden="true"><path d={outline} className={won ? styles.badgeWon : styles.badgeLost} /></svg>
              : <GameLogo size={48} />}
          </span>
          <h2 className={styles.title}>{won ? TITLES[guessCount] : 'The trail went cold'}</h2>
          <p className={styles.subtitle}>Roam #{puzzleNumber}</p>
          <p className={styles.answer}>{won ? 'It was' : 'The answer was'} <strong>{answerName}</strong></p>
        </div>

        <div className={styles.metricsRow}>
          <div className={styles.metric}>
            <span className={styles.metricValue}>{won ? `${guessCount}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`}</span>
            <span className={styles.metricLabel}>Guesses</span>
          </div>
          <div className={styles.metricDivider} />
          <div className={styles.metric}>
            <span className={styles.metricValue}>{hintUsed ? 'Used' : 'None'}</span>
            <span className={styles.metricLabel}>Hint</span>
          </div>
          <div className={styles.metricDivider} />
          <div className={styles.metric}>
            <span className={styles.metricValue}>{formatTime(elapsedSeconds)}</span>
            <span className={styles.metricLabel}>Time</span>
          </div>
        </div>

        <div className={styles.statsRow}>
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

        <div className={styles.sharePreview}>
          <p className={styles.sharePreviewLabel}>Share text</p>
          <div className={styles.sharePreviewBox}>
            {shareText.split('\n').map((line, i) => (
              <span key={i} className={styles.sharePreviewLine}>{line}</span>
            ))}
          </div>
        </div>

        <button
          className={`${styles.shareButton} ${copied ? styles.copied : ''}`}
          onClick={handleShare}
        >
          {copied ? <><IconCheckmark /> Copied to clipboard</> : <><IconShare /> Share your result</>}
        </button>

        {won && (
          <button className={styles.leaderboardButton} onClick={onViewLeaderboard}>
            <IconLeaderboard size={16} /> View today's leaderboard
          </button>
        )}

        <PlayNext current="roam" />
        <div className={styles.countdown}>
          <span className={styles.countdownLabel}>Next puzzle in</span>
          <span className={styles.countdownTime}>
            {pad(countdown.hours)}:{pad(countdown.minutes)}:{pad(countdown.seconds)}
          </span>
        </div>
      </div>
    </div>
  );
}
