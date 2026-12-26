import { TOUR_LENGTH } from './project-timeline'

const storageKey = 'castle-tour-position'

function isReload() {
  return performance.getEntriesByType('navigation')[0]?.type === 'reload'
}

function readSavedPosition(key, length) {
  try {
    const position = JSON.parse(sessionStorage.getItem(key))
    if (position?.path === location.pathname && Number.isFinite(position.top) &&
        Number.isFinite(position.maximum) && Number.isFinite(position.tour) &&
        position.top >= 0 && position.tour >= 0 && position.tour <= length) {
      return position
    }
  } catch {
    // The tour remains usable when session storage is unavailable.
  }
  return null
}

export function readTourPosition() {
  return isReload() ? readSavedPosition(storageKey, TOUR_LENGTH) : null
}

export function saveTourPosition(tour, top, maximum) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({path:location.pathname,tour,top,maximum}))
  } catch {
    // Some browsers or privacy settings disable session storage.
  }
}

// Show the same loading screen before the castle can paint on any reload.
export const prepareTourRefresh = `
(() => {
  if (!(${isReload.toString()})()) return;
  const root = document.documentElement;
  root.dataset.tourRestoring = '';
  setTimeout(() => delete root.dataset.tourRestoring, 12000);
  const position = (${readSavedPosition.toString()})(${JSON.stringify(storageKey)}, ${TOUR_LENGTH});
  if (!position) return;
  const previous = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  addEventListener('pageshow', () => setTimeout(() => {
    history.scrollRestoration = previous;
  }, 0), { once: true });
})();
`
