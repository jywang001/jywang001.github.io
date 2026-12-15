// Start the app exactly once per tab. After a redeploy, navigating from an already open page
// pulls in the new bundle next to the old one; a second instance would think nothing is
// playing (clearing the realm) and double every click handler. First one wins.
const w = window as typeof window & { __jyBooted?: boolean; __jyPageLoaded?: boolean };
if (!w.__jyBooted) {
  w.__jyBooted = true;
  document.addEventListener('astro:page-load', () => { w.__jyPageLoaded = true; }, { once: true });
  import('./app');
}
