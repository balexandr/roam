import { useEffect, useState } from 'react';

// Country data (outlines, centers, borders, world map) is the big part of
// Roam, so it loads as its own file after the page shell is up.
let cache = null;
export function loadGeo() {
  if (!cache) cache = import('../data/geo.json').then((m) => m.default || m);
  return cache;
}

export function useGeo() {
  const [geo, setGeo] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadGeo().then((g) => { if (live) setGeo(g); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);
  return { geo, failed };
}
