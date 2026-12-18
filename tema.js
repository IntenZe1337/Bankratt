'use strict';
(() => {
  const select = selector => document.querySelector(selector);
  const theme = select('.theme');
  const root = document.documentElement;
  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('header a[href^="./"]')) link.href='index.html'+link.hash;
  }
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const themeKey = 'fmr:v1:theme';
  let saved;
  try { saved = localStorage.getItem(themeKey); } catch {}
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.title = dark ? 'Använd ljust läge' : 'Använd mörkt läge';
    theme.setAttribute('aria-label', theme.title);
  }
  setTheme(['light', 'dark'].includes(saved) ? saved === 'dark' : preference.matches);
  theme.hidden = false;
  theme.onclick = () => {
    setTheme(root.dataset.theme !== 'dark');
    saved = root.dataset.theme;
    try { localStorage.setItem(themeKey, saved); } catch {}
  };
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { saved = localStorage.getItem(themeKey); } catch {}
    setTheme(saved ? saved === 'dark' : preference.matches);
  });
  preference.addEventListener?.('change', e => { if (!saved) setTheme(e.matches); });

})();
