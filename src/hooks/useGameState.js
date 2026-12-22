import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import puzzles from '../data/puzzles.json';
import { puzzleNumberFor, MAX_GUESSES, feedback, buildShareText, loadState, saveState } from '../utils/game';

// One day's game. App remounts this per dateKey (see useTodayKey), so all
// state below starts fresh for a new day: today's save if there is one,
// otherwise a blank board.
export function useGameState(dateKey, geo) {
  const answerName = puzzles[dateKey] || null;
  const answer = answerName ? geo.countries.findIndex((c) => c.n === answerName) : -1;
  const puzzleNumber = puzzleNumberFor(dateKey);
  const [saved] = useState(() => (answer >= 0 ? loadState(dateKey, answerName, geo) : null));

  const [guesses, setGuesses] = useState(() => saved?.guesses || []);
  const [hintUsed, setHintUsed] = useState(() => saved?.hintUsed || false);
  const [gameStatus, setGameStatus] = useState(() => saved?.gameStatus || 'playing');
  const [winHandled, setWinHandled] = useState(() => saved?.winHandled || false);
  const [elapsedSeconds, setElapsedSeconds] = useState(() => saved?.elapsedSeconds || 0);
  const started = !!saved && (saved.guesses.length > 0 || saved.hintUsed);
  const [timerRunning, setTimerRunning] = useState(() => started && saved.gameStatus === 'playing');
  // Drives animations and haptics: { kind: 'guess' | 'repeat' | 'unknown' | 'hint', n }
  const [lastAction, setLastAction] = useState(null);
  const nRef = useRef(0);
  const act = (a) => { nRef.current += 1; setLastAction({ ...a, n: nRef.current }); };

  const elapsedRef = useRef(elapsedSeconds);
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSeconds(elapsedRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (answer < 0) return;
    saveState({
      dateKey, answer: answerName, guesses: guesses.map((i) => geo.countries[i].n),
      hintUsed, gameStatus, winHandled, elapsedSeconds,
    });
  }, [guesses, hintUsed, gameStatus, winHandled, elapsedSeconds, dateKey, answer, answerName, geo]);

  const markWinHandled = useCallback(() => setWinHandled(true), []);

  // A guess by country index. Repeats and unknown names never cost a guess.
  const guess = useCallback((i) => {
    if (answer < 0 || gameStatus !== 'playing') return;
    if (!Number.isInteger(i) || i < 0 || i >= geo.countries.length) { act({ kind: 'unknown' }); return; }
    if (guesses.includes(i)) { act({ kind: 'repeat', i }); return; }
    setTimerRunning(true);
    const next = [...guesses, i];
    setGuesses(next);
    if (i === answer) { setGameStatus('won'); setTimerRunning(false); }
    else if (next.length >= MAX_GUESSES) { setGameStatus('lost'); setTimerRunning(false); }
    act({ kind: 'guess', i });
  }, [answer, gameStatus, guesses, geo]);

  const takeHint = useCallback(() => {
    if (answer < 0 || gameStatus !== 'playing' || hintUsed) return;
    setHintUsed(true);
    setTimerRunning(true);
    act({ kind: 'hint' });
  }, [answer, gameStatus, hintUsed]);

  const rows = useMemo(() => guesses.map((g) => ({ i: g, ...feedback(geo, g, answer) })), [guesses, geo, answer]);

  const generateShareText = useCallback(() => {
    if (gameStatus === 'playing') return '';
    return buildShareText({ puzzleNumber, rows, won: gameStatus === 'won', hintUsed });
  }, [gameStatus, puzzleNumber, rows, hintUsed]);

  return {
    answer, answerName, puzzleNumber, guesses, rows, guess, hintUsed, takeHint, lastAction,
    gameStatus, winHandled, markWinHandled, elapsedSeconds, generateShareText,
  };
}
