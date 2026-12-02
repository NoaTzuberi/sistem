import { useEffect } from 'react';

/** Must match the inline splash in each app's index.html. */
const BOOT_SPLASH_ID = 'boot-splash';
const BOOTING_CLASS = 'is-booting';
const BOOT_THEME_COLOR_ID = 'boot-theme-color';
const FADE_MS = 200; // --duration-splash-fade

/**
 * The inline splash in index.html shows on the first paint, before any JS. Once React has drawn its first
 * screen (an effect runs after the commit) it fades out and is removed; the React SplashScreen, which looks
 * the same, takes over when the session check is still running. Safe to call twice (StrictMode).
 */
export function useBootSplashDismiss() {
  useEffect(() => {
    const splash = document.getElementById(BOOT_SPLASH_ID);
    document.documentElement.classList.remove(BOOTING_CLASS);
    // The screens set their own theme-color from here on (mobile: useDocumentSurface).
    document.getElementById(BOOT_THEME_COLOR_ID)?.remove();
    if (!splash || splash.dataset.leaving) return;
    splash.dataset.leaving = 'true';
    window.setTimeout(() => splash.remove(), FADE_MS);
  }, []);
}
