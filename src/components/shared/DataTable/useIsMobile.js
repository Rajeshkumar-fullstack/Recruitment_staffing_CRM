import { useState, useEffect } from 'react';

/**
 * Tracks whether the viewport matches a mobile width (<= 767px).
 * Defaults to false (desktop) when window.matchMedia is unavailable or
 * when running in a standard desktop test viewport.
 */
export default function useIsMobile(maxWidth = 767) {
  const getInitialState = () => {
    if (typeof window === 'undefined') return false;
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia(`(max-width: ${maxWidth}px)`).matches;
    }
    return window.innerWidth <= maxWidth;
  };

  const [isMobile, setIsMobile] = useState(getInitialState);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(`(max-width: ${maxWidth}px)`)
        : null;

    const update = () => {
      if (mediaQuery) {
        setIsMobile(mediaQuery.matches);
      } else {
        setIsMobile(window.innerWidth <= maxWidth);
      }
    };

    update();

    if (mediaQuery?.addEventListener) {
      mediaQuery.addEventListener('change', update);
    } else if (mediaQuery?.addListener) {
      mediaQuery.addListener(update);
    }
    window.addEventListener('resize', update);

    return () => {
      if (mediaQuery?.removeEventListener) {
        mediaQuery.removeEventListener('change', update);
      } else if (mediaQuery?.removeListener) {
        mediaQuery.removeListener(update);
      }
      window.removeEventListener('resize', update);
    };
  }, [maxWidth]);

  return isMobile;
}
