'use strict';
// Delad tolkning för portalens sökfält och läsrutorna. Slå bara upp kända lagrum.
window.bankrattUppslag = function (value, within) {
  const input = value.trim().toLowerCase();
  const found = [];
  for (const law of Object.values(window.bankrattLagar)) {
    if (within && within !== law.slug) continue;
    const stripped = input.replace(new RegExp('^' + law.slug + '\\s*|\\s*(?:i\\s+)?' + law.slug + '$'), '').trim();
    const ref = stripped.match(/^(\d+\s*[a-z]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
    const chapter = stripped.match(/^(\d+\s*[a-z]?)\s*kap\.?$/);
    if (!ref && !chapter) continue;
    const prefix = 'K' + (ref || chapter)[1].replace(/\s/g, '') + 'P';
    const id = ref ? prefix + ref[2].replace(/\s/g, '') : law.ids.find(id => id.startsWith(prefix));
    if (!law.ids.includes(id)) continue;
    const display = text => text.replace(/(\d)([a-z])/, '$1 $2');
    const [ch, nr] = id.slice(1).split('P');
    const label = display(ch) + ' kap.' + (ref ? ' ' + display(nr) + ' §' : '') + ' ' + law.abbr;
    found.push([label, law.name, 'lagar.html#' + law.slug + '/' + id, id]);
  }
  return found;
};
