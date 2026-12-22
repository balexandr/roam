import { useState, useEffect, useRef } from 'react';
import { useGameState } from './hooks/useGameState';
import { useStats } from './hooks/useStats';
import { useTodayKey } from './hooks/useTodayKey';
import { useGeo } from './hooks/useGeo';
import Outline from './components/Outline';
import GuessInput from './components/GuessInput';
import GuessRows from './components/GuessRows';
import WorldMap from './components/WorldMap';
import ResultScreen from './components/ResultScreen';
import HowToPlay from './components/HowToPlay';
import StatsScreen from './components/StatsScreen';
import LeaderboardPanel from './components/LeaderboardPanel';
import styles from './App.module.css';
import { GameLogo } from './components/GameLogo';
import { NoodleLogoIcon } from './components/NoodleLogo';
import { recordTodayShare, getCompletedTodayCount, buildShareAllText, TOTAL_GAMES } from './utils/shareAll';
import { toLeaderboardScore } from './utils/leaderboardScore';
import { fetchTodayBoard, findMyRow, wouldQualify } from './utils/leaderboard';
import { IconCheckmark, IconShare, IconLeaderboard, IconBulb } from './components/Icons';
import { recordHistory } from './lib/history';
import { formatTime, MAX_GUESSES, DIRECTIONS } from './utils/game';
import { shareOrCopy } from './utils/share';
import Presence from './components/Presence';
import { haptic } from './utils/haptics';
import BugReport from './components/BugReport';

const HOW_TO_PLAY_KEY = 'roam-how-to-play-seen';
const RESULT_DELAY = 1400; // let the last row and the map land before the card covers them

// Keyed by date: at midnight ET (tab left open) the whole game remounts on
// the new day's country instead of carrying over yesterday's.
export default function App() {
  const dateKey = useTodayKey();
  const { geo, failed } = useGeo();
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(HOW_TO_PLAY_KEY)) setShowHowToPlay(true);
    } catch {}
  }, []);

  const dismissHowToPlay = () => {
    setShowHowToPlay(false);
    try { localStorage.setItem(HOW_TO_PLAY_KEY, '1'); } catch {}
  };

  const howTo = <Presence show={showHowToPlay}>{() => <HowToPlay onClose={dismissHowToPlay} />}</Presence>;

  if (!geo) {
    return (
      <div className={styles.container}>
        <header className={styles.header}><div className={styles.headerLeft}><Logo /></div></header>
        <div className={styles.noPuzzle}>
          <span className={`${styles.noPuzzleEmoji} ${failed ? '' : styles.spin}`}><GameLogo size={44} /></span>
          <p className={styles.muted}>{failed ? "Couldn't load the map. Check your connection and reload." : 'Unfolding the map…'}</p>
        </div>
        <Footer dateKey={dateKey} />
        {howTo}
      </div>
    );
  }
  return (
    <>
      <Game key={dateKey} dateKey={dateKey} geo={geo} onHowToPlay={() => setShowHowToPlay(true)} howToOpen={showHowToPlay} />
      {howTo}
    </>
  );
}

function Game({ dateKey, geo, onHowToPlay, howToOpen }) {
  const {
    answer, answerName, puzzleNumber, guesses, rows, guess, hintUsed, takeHint, lastAction,
    gameStatus, winHandled, markWinHandled, elapsedSeconds, generateShareText,
  } = useGameState(dateKey, geo);

  const { stats, winPct, recordGame } = useStats(dateKey);

  const [showStats, setShowStats] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [resultReady, setResultReady] = useState(false);
  const [note, setNote] = useState(null);
  const over = gameStatus !== 'playing';
  const won = gameStatus === 'won';

  useEffect(() => {
    if (!over) return;
    const t = setTimeout(() => setResultReady(true), lastAction ? RESULT_DELAY : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  // Haptics: a tap per guess, a buzz on a repeat or unknown name.
  useEffect(() => {
    if (!lastAction) return;
    if (lastAction.kind === 'guess' && !over) haptic('light');
    if (lastAction.kind === 'repeat' || lastAction.kind === 'unknown') haptic('error');
    if (lastAction.kind === 'repeat') setNote({ bad: true, text: `You already guessed ${geo.countries[lastAction.i].n}.` });
    else if (lastAction.kind === 'guess') setNote(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAction?.n]);

  // End-of-game side effects run once per day: winHandled is persisted with
  // the game, so reloading a finished game doesn't re-record anything. The
  // ref covers StrictMode's double effect run.
  const [autoOpenLeaderboard, setAutoOpenLeaderboard] = useState(false);
  const endFired = useRef(false);
  useEffect(() => {
    if (!over || winHandled || endFired.current) return;
    endFired.current = true;
    markWinHandled();
    recordGame(dateKey, { won, guesses: guesses.length });
    recordTodayShare('roam', dateKey, generateShareText());
    recordHistory('roam', gameStatus, won ? toLeaderboardScore(guesses.length, hintUsed, elapsedSeconds).scoreDisplay : 'Out of guesses');
    haptic(won ? 'success' : 'error');
    if (won) setAutoOpenLeaderboard(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStatus, winHandled]);

  // Auto-opens the leaderboard (initials prompt included) a beat after a
  // qualifying win.
  useEffect(() => {
    if (!autoOpenLeaderboard) return;
    const t = setTimeout(() => {
      const pending = toLeaderboardScore(guesses.length, hintUsed, elapsedSeconds);
      fetchTodayBoard('roam', dateKey).then((board) => {
        if (!board.config) return;
        if (findMyRow('roam', board.rows)) return;
        if (wouldQualify(pending.score, board.rows, board.config)) setShowLeaderboard(true);
      });
    }, 3200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenLeaderboard]);

  if (answer < 0) {
    return (
      <div className={styles.container}>
        <Header onHowToPlay={onHowToPlay} />
        <div className={styles.noPuzzle}>
          <span className={styles.noPuzzleEmoji}><GameLogo size={44} /></span>
          <p>No puzzle for today yet.</p>
          <p className={styles.muted}>Check back tomorrow!</p>
        </div>
        <Footer dateKey={dateKey} />
      </div>
    );
  }

  const last = rows[rows.length - 1];
  let noteText;
  if (note) noteText = <span className={note.bad ? styles.noteBad : ''}>{note.text}</span>;
  else if (won) noteText = <strong className={styles.noteGood}>{answerName}!</strong>;
  else if (over) noteText = <>It was <strong className={styles.noteGood}>{answerName}</strong>.</>;
  else if (last) noteText = <>{last.border ? `${geo.countries[last.i].n} touches it. ` : ''}Head <strong>{DIRECTIONS[last.dir]}</strong>, {last.miles.toLocaleString()} miles.</>;
  else noteText = 'Which country is this? Six guesses.';

  const left = MAX_GUESSES - guesses.length;

  return (
    <div className={styles.container}>
      <Header puzzleNumber={puzzleNumber} onHowToPlay={onHowToPlay} onStats={() => setShowStats(true)} onLeaderboard={() => setShowLeaderboard(true)} />

      <main className={styles.main}>
        <div className={styles.statusBar}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Guesses left</span>
            <span className={`${styles.statValue} ${styles.leftValue}`} key={left}>{left}</span>
          </div>
          <div className={`${styles.stat} ${styles.statDivided}`}>
            <span className={styles.statLabel}>Time</span>
            <span className={`${styles.statValue} ${styles.timeValue}`}>{formatTime(elapsedSeconds)}</span>
          </div>
          <div className={styles.actions}>
            <button type="button" className={`${styles.hintButton} ${hintUsed ? styles.hintUsed : ''}`} onClick={takeHint} disabled={over || hintUsed}
              aria-label="Show the first letter (costs one point)" title="First letter (+1)">
              <IconBulb size={16} /> {hintUsed ? 'Hint used' : 'First letter'}
            </button>
          </div>
        </div>

        <Outline path={geo.countries[answer].s} revealed={over} letter={hintUsed || over ? answerName[0] : null} />

        {!over && (
          <GuessInput geo={geo} guessed={guesses} disabled={over || howToOpen}
            onGuess={guess}
            onUnknown={(t) => { setNote({ bad: true, text: `"${t}" isn't on the country list.` }); haptic('error'); }} />
        )}
        <p className={styles.note} aria-live="polite">{noteText}</p>

        <GuessRows geo={geo} rows={rows} freshIndex={lastAction?.kind === 'guess' ? rows.length - 1 : -1} />
        <WorldMap geo={geo} rows={rows} answer={answer} revealed={over} />

        {over && resultDismissed && (
          <button type="button" className={styles.reopenButton} onClick={() => setResultDismissed(false)}>
            See your result
          </button>
        )}
      </main>

      <Presence show={over && resultReady && !resultDismissed}>{() => (
        <ResultScreen
          won={won}
          answerName={answerName}
          outline={geo.countries[answer].s}
          puzzleNumber={puzzleNumber}
          guessCount={guesses.length}
          hintUsed={hintUsed}
          elapsedSeconds={elapsedSeconds}
          generateShareText={generateShareText}
          stats={stats}
          winPct={winPct}
          onDismiss={() => setResultDismissed(true)}
          onViewLeaderboard={() => setShowLeaderboard(true)}
        />
      )}</Presence>

      <Presence show={showStats}>{() => (
        <StatsScreen stats={stats} winPct={winPct} todayGuesses={won ? guesses.length : null} onClose={() => setShowStats(false)} />
      )}</Presence>
      <Presence show={showLeaderboard}>{() => (
        <LeaderboardPanel
          dateKey={dateKey}
          pendingScore={won ? toLeaderboardScore(guesses.length, hintUsed, elapsedSeconds) : null}
          onClose={() => setShowLeaderboard(false)}
        />
      )}</Presence>

      <Footer dateKey={dateKey} refresh={gameStatus} />
    </div>
  );
}

function Header({ puzzleNumber, onHowToPlay, onStats, onLeaderboard }) {
  return (
    <header className={styles.header}>
      <div className={styles.headerLeft}>
        <Logo />
        {puzzleNumber > 0 && <span className={styles.puzzleNumber}>#{puzzleNumber}</span>}
      </div>
      <div className={styles.headerRight}>
        {onLeaderboard && (
          <button className={styles.iconButton} onClick={onLeaderboard} aria-label="Leaderboard">
            <IconLeaderboard size={20} />
          </button>
        )}
        {onStats && (
          <button className={styles.iconButton} onClick={onStats} aria-label="Statistics">
            <svg className={styles.statsIcon} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M4 20H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="6" y="11" width="2.8" height="7" rx="1" fill="currentColor" />
              <rect x="10.6" y="7" width="2.8" height="11" rx="1" fill="currentColor" opacity="0.9" />
              <rect x="15.2" y="4" width="2.8" height="14" rx="1" fill="currentColor" opacity="0.8" />
            </svg>
          </button>
        )}
        <button className={styles.iconButton} onClick={onHowToPlay} aria-label="How to play">?</button>
      </div>
    </header>
  );
}

function Footer({ dateKey, refresh }) {
  const [count, setCount] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setCount(getCompletedTodayCount(dateKey)); }, [dateKey, refresh]);
  const handleShareAll = async () => {
    const text = buildShareAllText(dateKey);
    if (!text || !(await shareOrCopy(text))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <footer className={styles.footer}>
      <a href="https://noodlegames.co" target="_blank" rel="noopener noreferrer" className={styles.footerLogo}>
        <NoodleLogoIcon size={18} /> NoodleGames
      </a>
      {count > 0 && (
        <button className={`${styles.footerShareAll} ${copied ? styles.copied : ''}`} onClick={handleShareAll}>
          {copied
            ? <><IconCheckmark size={13} /> Copied</>
            : <><IconShare size={13} /> Share all completed ({count}/{TOTAL_GAMES})</>}
        </button>
      )}
      <BugReport game="Roam" />
      <a href="https://noodlegames.co/privacy" target="_blank" rel="noopener noreferrer" className={styles.footerPrivacy}>Privacy Policy</a>
      <span className={styles.footerCopy}>© {new Date().getFullYear()} NoodleGames.co</span>
    </footer>
  );
}

function Logo() {
  return (
    <h1 className={styles.logo}>
      <GameLogo />
      <span className={styles.logoText}>Roam</span>
    </h1>
  );
}
