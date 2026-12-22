// Drawn marks for the guess rows (the share text keeps emoji).

// Arrow toward the answer. dir: 0 = north, clockwise in 45° steps.
export function DirectionArrow({ dir, size = 26 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.12" />
      <g transform={`rotate(${dir * 45} 12 12)`}>
        <path d="M12 4.5l5 6.5h-3.2v8h-3.6v-8H7z" fill="currentColor" />
      </g>
    </svg>
  );
}

// One heat mark per band, in the band's color.
export function HeatMark({ band, size = 26 }) {
  const c = band.color;
  const body = {
    hit: (
      <g fill="none" stroke={c} strokeWidth="2.4">
        <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill={c} />
      </g>
    ),
    fire: <path d="M12 2.5c1.6 3.6 6 5.6 6 11a6 6 0 0 1-12 0c0-3.2 1.7-5 2.9-6.6.4 2 1.4 3.1 2.6 3.4-.6-3 .1-5.6.5-7.8Z" fill={c} />,
    hot: (
      <g fill={c} stroke={c} strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4.6" stroke="none" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="12" y1="2.6" x2="12" y2="5.4" transform={`rotate(${a} 12 12)`} />)}
      </g>
    ),
    warm: (
      <g fill={c} stroke={c} strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="5" stroke="none" />
        {[0, 90, 180, 270].map((a) => <line key={a} x1="12" y1="2.8" x2="12" y2="5" transform={`rotate(${a} 12 12)`} />)}
      </g>
    ),
    mild: <circle cx="12" cy="12" r="6.5" fill={c} />,
    cool: <path d="M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.5-6 5.5-10Z" fill={c} />,
    cold: (
      <g stroke={c} strokeWidth="2" strokeLinecap="round" fill="none">
        {[0, 60, 120].map((a) => (
          <g key={a} transform={`rotate(${a} 12 12)`}>
            <line x1="12" y1="3" x2="12" y2="21" />
            <path d="M9.5 5.5L12 8l2.5-2.5M9.5 18.5L12 16l2.5 2.5" />
          </g>
        ))}
      </g>
    ),
  }[band.id];
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{body}</svg>;
}
