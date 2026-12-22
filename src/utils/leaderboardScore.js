import { scoreOf, scoreDisplay } from './game'

// Roam's own definition of winning: fewest guesses (the first-letter hint
// counts as one more), then fastest time (matches 'asc' / 'asc' for 'roam'
// in leaderboard_games). Display text is parsed by the hub's profile
// (noodle_games bestResults.js).
export function toLeaderboardScore(guessCount, hintUsed, elapsedSeconds) {
  return { score: scoreOf(guessCount, hintUsed), tiebreak: elapsedSeconds, scoreDisplay: scoreDisplay(guessCount, hintUsed, elapsedSeconds) }
}
