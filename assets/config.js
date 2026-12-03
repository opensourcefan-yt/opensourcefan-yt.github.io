/*
 * OpenSource Fan - variable site data (loaded before site.js, same file on every page).
 * Change values here only: no HTML needs to be rebuilt or re-uploaded.
 *
 * YouTube subscribers counter (home hero). Paste the YouTube Data API v3 key in `apiKey` (read-only).
 * While `apiKey` is empty the counter makes no request and keeps the static 0.
 * The key is public by nature: in Google Cloud Console restrict it to "YouTube Data API v3" and to the HTTP referrers of the site,
 * e.g. https://opensourcefan.pages.dev/* and https://opensourcefan-yt.github.io/*
 */
window.OSFO_CONFIG = {
  youtube: {
    apiKey: '',
    channelId: 'UCxK8Ca6vmpu4eeHNpEUepfg',
    /* Minutes of sessionStorage cache between two API calls. */
    cacheMinutes: 10,
    /* Count-up animation (ms). */
    countUpMs: 900,
  },
};
