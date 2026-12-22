import { DirectionArrow, HeatMark } from './Marks';
import { BANDS } from '../utils/game';
import Tutorial from './Tutorial';
import styles from './HowToPlay.module.css';

// A made-up island for the first card (never a real answer, so it can't
// spoil a day).
const BOOT = 'M58 40C76 26 104 30 118 44C130 34 152 36 160 54C172 74 158 92 164 110C172 132 156 154 132 156C118 170 92 172 80 158C62 162 42 150 44 130C30 116 32 94 46 84C38 68 44 50 58 40Z';

// Card 1: an outline draws itself in.
function OutlineDemo() {
  return (
    <svg viewBox="0 0 200 200" className={styles.outline} aria-hidden="true">
      <path d={BOOT} pathLength="1" />
    </svg>
  );
}

// Card 2: a guess row, its arrow swinging round to point the way.
function RowDemo() {
  return (
    <div className={styles.row} aria-hidden="true">
      <span className={styles.rowName}>Spain</span>
      <span className={styles.rowMiles}>860 mi</span>
      <span className={styles.rowArrow}><DirectionArrow dir={2} size={28} /></span>
      <span><HeatMark band={BANDS[2]} size={28} /></span>
    </div>
  );
}

// Card 3: the heat scale, cold to on fire.
function HeatDemo() {
  const scale = [...BANDS.slice(1)].reverse();
  return (
    <div className={styles.scale} aria-hidden="true">
      <div className={styles.marks}>
        {scale.map((b, k) => <span key={b.id} style={{ animationDelay: `${k * 0.25}s` }}><HeatMark band={b} size={30} /></span>)}
      </div>
      <div className={styles.scaleLabels}><span>Cold</span><span>On fire</span></div>
    </div>
  );
}

export default function HowToPlay({ onClose }) {
  const cards = [
    { demo: <OutlineDemo />, title: 'Name the country', text: "Every day there's a mystery country, and you see its outline. Type a guess. You get six." },
    { demo: <RowDemo />, title: 'Follow the arrow', text: 'Each guess shows how many miles off you are and which way to go. Countries that share a border count as on fire.' },
    { demo: <HeatDemo />, title: 'Get warmer', text: 'The mark heats up as you close in. Stuck? The first-letter hint costs one point.' },
  ];
  return <Tutorial cards={cards} onClose={onClose} />;
}
