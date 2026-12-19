'use strict';
(() => {
  const select = selector => document.querySelector(selector);
  const theme = select('.theme');
  const root = document.documentElement;
  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('header a[href^="./"]')) link.href='index.html'+link.hash;
  }
  const themeKey = root.dataset.themeScope === 'lagar' ? 'fmr:v1:lagar:theme' : 'fmr:v1:theme';
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.title = dark ? 'Använd ljust läge' : 'Använd mörkt läge';
    theme.setAttribute('aria-label', theme.title);
  }
  function restoreTheme() {
    let saved;
    try { saved = localStorage.getItem(themeKey); } catch {}
    setTheme(saved === 'dark');
  }
  restoreTheme();
  theme.hidden = false;
  theme.onclick = () => {
    setTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem(themeKey, root.dataset.theme); } catch {}
  };
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreTheme();
  });
})();
