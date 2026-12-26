import { TOUR_LENGTH } from './project-timeline'

const storageKey = 'castle-tour-position'

function readSavedPosition(key, length) {
  try {
    const navigation = performance.getEntriesByType('navigation')[0]
    if (navigation?.type !== 'reload') return null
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
  return readSavedPosition(storageKey, TOUR_LENGTH)
}

export function saveTourPosition(tour, top, maximum) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({path:location.pathname,tour,top,maximum}))
  } catch {
    // Some browsers or privacy settings disable session storage.
  }
}

// Run before the entrance can paint on a reload inside the tour.
export const prepareTourRefresh = `
(() => {
  const position = (${readSavedPosition.toString()})(${JSON.stringify(storageKey)}, ${TOUR_LENGTH});
  if (!position || position.tour < .015) return;
  const root = document.documentElement;
  root.dataset.tourRestoring = '';
  const previous = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  addEventListener('pageshow', () => setTimeout(() => {
    history.scrollRestoration = previous;
  }, 0), { once: true });
  setTimeout(() => delete root.dataset.tourRestoring, 12000);
})();
`
