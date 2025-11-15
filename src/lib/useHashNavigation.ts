import { useEffect } from 'react';

interface HashNavigationOptions {
  offset?: number; // Offset for sticky headers (in pixels)
  behavior?: ScrollBehavior; // 'smooth' | 'instant' | 'auto'
  delay?: number; // Delay before scrolling (in ms) - for SPA rendering
}

/**
 * Custom hook to handle hash navigation with support for:
 * - Sticky header offset
 * - Smooth scrolling
 * - SPA rendering delays
 * - Initial page load with hash
 */
export function useHashNavigation(options: HashNavigationOptions = {}) {
  const { offset = 80, behavior = 'smooth', delay = 100 } = options;

  useEffect(() => {
    const handleHashNavigation = () => {
      const hash = window.location.hash;

      if (!hash) return;

      // Remove the # to get the ID
      const id = hash.replace('#', '');

      // Delay to ensure SPA has rendered
      const timeoutId = setTimeout(() => {
        const element = document.getElementById(id);

        if (element) {
          // Get element position
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - offset;

          // Scroll to element with offset
          window.scrollTo({
            top: offsetPosition,
            behavior,
          });

          // Add focus for accessibility (keyboard navigation)
          element.focus({ preventScroll: true });
        }
      }, delay);

      return () => clearTimeout(timeoutId);
    };

    // Run on mount in case the page loads with a hash
    let currentCleanup = handleHashNavigation();

    // Listen for hash changes (e.g., navigation within the page)
    const listener = () => {
      currentCleanup?.();
      currentCleanup = handleHashNavigation();
    };
    window.addEventListener('hashchange', listener);

    return () => {
      currentCleanup?.();
      window.removeEventListener('hashchange', listener);
    };
  }, [offset, behavior, delay]);
}

/**
 * Scroll to element by ID with offset support
 * Use this for programmatic scrolling (e.g., in click handlers)
 */
export function scrollToHash(hash: string, options: HashNavigationOptions = {}) {
  const { offset = 80, behavior = 'smooth', delay = 0 } = options;
  
  setTimeout(() => {
    const id = hash.replace('#', '');
    const element = document.getElementById(id);
    
    if (element) {
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: behavior,
      });

      element.focus({ preventScroll: true });
    }
  }, delay);
}
