/** True on iPhone, iPod and iPad (iPads report themselves as a Mac with a touch screen). */
export function isIos(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator): boolean {
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
}

/** True when opened from the home-screen icon instead of in a browser tab. */
export function isInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * iPhone browsers delete everything a website has saved after about 7 days
 * without a visit. Apps on the home screen are exempt.
 * See https://webkit.org/tracking-prevention/
 */
export function dataAtRisk(): boolean {
  return isIos() && !isInstalled();
}

/** Ask the browser not to clear our data when the phone runs low on space. */
export function requestPersistence(): void {
  void navigator.storage?.persist?.().catch(() => undefined);
}
