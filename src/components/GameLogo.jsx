// Roam mark: a compass, brass ring with a verdigris and brass needle.
// Same 48px drawing lives in the hub as RoamIcon.
export function GameLogo({ size = 26 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="24" cy="24" r="19" fill="none" stroke="#d4b26e" strokeWidth="4" />
      <path d="M24 9L29.5 24H18.5Z" fill="#4fae8f" />
      <path d="M24 39L18.5 24H29.5Z" fill="#d4b26e" />
      <circle cx="24" cy="24" r="2.6" fill="#0f1513" />
    </svg>
  );
}
