/**
 * Ad breaks between games.
 *
 * Wraps Google's H5 Games Ad Placement API (`adBreak`). Until the AdSense
 * script is added to index.html (see README), `window.adBreak` doesn't exist
 * and these calls resolve immediately, so the game works with no ads.
 */

interface AdBreakPlacement {
  type: 'start' | 'pause' | 'next' | 'browse' | 'reward' | 'preroll'
  name: string
  beforeAd?: () => void
  afterAd?: () => void
  adBreakDone?: (info: { breakStatus: string }) => void
  beforeReward?: (showAdFn: () => void) => void
  adDismissed?: () => void
  adViewed?: () => void
}

declare global {
  interface Window {
    adBreak?: (placement: AdBreakPlacement) => void
  }
}

/** Shows an interstitial if one is available; resolves when the game may continue. */
export function showAdBreak(name: string, hooks: { beforeAd?: () => void; afterAd?: () => void } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.adBreak !== 'function') {
      resolve()
      return
    }
    // Never let a misbehaving ad block the game for long.
    const fallback = setTimeout(resolve, 15000)
    window.adBreak({
      type: 'next',
      name,
      beforeAd: hooks.beforeAd,
      afterAd: hooks.afterAd,
      adBreakDone: () => {
        clearTimeout(fallback)
        resolve()
      },
    })
  })
}
