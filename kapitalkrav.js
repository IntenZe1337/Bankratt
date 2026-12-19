'use strict';
window.capitalOverview = function () {
  const table = document.createElement('table');
  table.className = 'capital-overview';
  table.innerHTML = `
    <caption>Två beräkningar av samma kapital</caption>
    <thead><tr><th scope="col">Jämför</th><th scope="col">Riskbaserat</th><th scope="col">Bruttosoliditet</th></tr></thead>
    <tbody>
      <tr><th scope="row">Underlag</th><td>Riskvägt belopp (TREA)</td><td>Exponeringsmått utan riskvikter</td></tr>
      <tr><th scope="row">Minimikrav</th><td>4,5 % kärnprimärkapital<br>6 % primärkapital<br>8 % total kapitalbas</td><td>3 % primärkapital</td></tr>
      <tr><th scope="row">Särskilt krav</th><td><b>P2R</b> för övriga risker</td><td><b>P2R-LR</b> för risken för alltför låg bruttosoliditet</td></tr>
      <tr><th scope="row">Buffert</th><td>Kombinerat buffertkrav</td><td>Enbart för globalt systemviktiga institut</td></tr>
      <tr><th scope="row">Vägledning</th><td><b>P2G</b> för riskvägt kapital</td><td><b>P2G-LR</b> för bruttosoliditet</td></tr>
    </tbody>`;
  return table;
};

// Åbankens förenklade fall. Samtliga värden som jämförs är i miljarder kronor.
window.capitalLab = function () {
  const box = document.createElement('section');
  box.className = 'lab levels';
  box.innerHTML = `
    <div class="eyebrow">Experiment · Åbanken</div>
    <h2>Bygg upp kraven, ett lager i taget</h2>
    <p>Välj minimikravet först. Lägg sedan till ett lager i taget. Förutse när 14 miljarder slutar räcka. Alla staplar har samma skala i miljarder kronor.</p>
    <div class="level-controls" role="group" aria-label="Visa till och med">
      <button>1. Minimikrav</button><button>2. Särskilt krav</button>
      <button>3. Buffert</button><button>4. Vägledning</button>
    </div>
    <p class="level-hint"></p>
    <div class="fields">
      <label>Tillgängligt kapital <strong></strong><input type="range" min="6" max="17" step="0.5" value="14" aria-label="Tillgängligt kapital i miljarder kronor"></label>
      <label class="check"><input type="checkbox">Pröva även ett fiktivt krav och en vägledning för bruttosoliditet</label>
    </div>
    <div class="level-controls" role="group" aria-label="Vilket mått vill du se?">
      <button>Jämför båda</button><button>Riskbaserat</button><button>Bruttosoliditet</button>
    </div>
    <div class="level-key">Lodstrecket visar bankens kapital. Streckad ram visar vägledning.</div>
    <div class="level-results" aria-live="polite" aria-atomic="true"></div>
    <details><summary>Varifrån kommer siffrorna?</summary>
      <p>Vi antar att hela kapitalet är kärnprimärkapital. Då täcker 8 % också de två lägre riskvägda minimikraven på 4,5 % kärnprimärkapital och 6 % primärkapital. I kapitel 6 ser du vad som händer med en annan sammansättning.</p>
      <p>Åbanken är inte globalt systemviktig och har därför ingen bruttosoliditetsbuffert. Den bufferten är ett separat krav för globalt systemviktiga institut.</p>
      <p>Påslagen är valda för att visa gränserna. Exempelvis är 1,5 % inget standardsteg för riskbaserad vägledning i tabell 1 i FI:s metod från 2023. Övningen bedömer inte vilket påslag en verklig bank ska få.</p>
    </details>
    <button class="under" type="button">Återställ exemplet</button>`;
  const [layers,views] = box.querySelectorAll('.level-controls');
  const [capital,extra] = box.querySelectorAll('input');
  const money = n => n.toLocaleString('sv-SE',{maximumFractionDigits:3}) + ' mdkr';
  const percent = n => n.toLocaleString('sv-SE',{maximumFractionDigits:3}) + ' %';
  const stages = [
    'Börja med gemensamma miniminivåer. Det riskvägda måttet tar hänsyn till vilka risker banken har. Bruttosoliditeten fångar även storleken.',
    'Lägg till FI:s bindande krav. Åbankens koncentration av fastighetslån motiverar här ett antaget tillägg. Det ökar inte automatiskt kravet för bruttosoliditet.',
    'Här tillkommer det kombinerade buffertkravet. Ett underskott i bufferten kan begränsa utdelningar även när minimikrav och särskilda krav är uppfyllda.',
    'Sista lagret är FI:s förväntan på ytterligare kapital. Kontrollera om ett underskott gäller enbart vägledning eller även ett bindande krav.'
  ];
  let step = 3, view = 0;
  function show(lr, funds) {
    const base = lr ? 400 : 100;
    const values = lr ? [12,extra.checked ? 1 : 0,0,extra.checked ? 2 : 0] : [8,2,3.5,1.5];
    const names = lr ? ['Minimum','P2R-LR','Buffert','P2G-LR'] : ['Minimum','P2R','Buffert','P2G'];
    const total = depth => values.slice(0,depth+1).reduce((a,b) => a+b,0);
    const need = total(step);
    const ratio = n => percent(n / base * 100);
    const segments = values.map((n,i) => {
      if (!n || i > step) return '';
      return `<rect x="${total(i-1)*20}" y="7" width="${n*20-1}" height="22" rx="2" fill="${i===3?'none':'currentColor'}" fill-opacity="${[1,.76,.42,0][i]}" ${i===3?'stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"':''}/>`;
    }).join('');
    const list = names.slice(0,step+1).map((name,i) => `<li ${i===step?'class="highlight"':''}>${name}
      <b>${values[i] ? ratio(values[i]) : '–'}</b>
      <span>${values[i] ? money(values[i]) : 'Inget'}</span></li>`).join('');
    const result = funds < values[0] ? 'Minimikravet underskrids.' :
      funds < total(1) ? 'Det särskilda kravet täcks inte fullt ut.' :
      funds < total(2) ? 'Det saknas kapital i bufferten.' :
      funds < total(3) ? 'Kraven klaras. Enbart vägledningsnivån underskrids.' :
      values[3] ? 'Banken når även vägledningen.' : 'Alla krav i det här måttet är täckta.';
    const gap = need - funds;
    return `<section class="level-result">
      <h3>${lr?'Bruttosoliditet':'Riskbaserat'} · ${ratio(funds)}</h3>
      <p>${lr?'Exponeringsmått':'Riskvägt belopp'} ${money(base)}</p>
      <svg viewBox="-3 0 348 36" aria-hidden="true">
        <rect x="0" y="7" width="340" height="22" rx="2" fill="var(--line)"/>
        ${segments}
        <path d="M${funds*20} 1v34" stroke="var(--panel)" stroke-width="6"/>
        <path d="M${funds*20} 1v34" stroke="var(--ink)" stroke-width="3"/>
      </svg>
      <ul>${list}</ul>
      <p><b>${step===3 && values[3]?'Med vägledning':'Krav genom valt steg'} · ${ratio(need)} = ${money(need)}</b></p>
      <p>${gap === 0 ? 'Precis på nivån.' : (gap > 0 ? 'Saknas ' : 'Marginal ') + money(Math.abs(gap)) + '.'}</p>
      ${step===3?'<p class="level-conclusion">'+result+'</p>':''}
    </section>`;
  }
  function update() {
    const n = Number(capital.value);
    box.querySelector('label strong').textContent = money(n);
    capital.setAttribute('aria-valuetext',money(n));
    box.querySelector('.level-hint').textContent = stages[step];
    for (const [group,selected] of [[layers,step],[views,view]]) {
      [...group.children].forEach((b,i) => b.setAttribute('aria-pressed',String(i===selected)));
    }
    const panels = box.querySelector('.level-results');
    panels.innerHTML = (view!==2?show(false,n):'') + (view!==1?show(true,n):'');
  }
  [...layers.children].forEach((button,i) => button.onclick = () => {step=i; update();});
  [...views.children].forEach((button,i) => button.onclick = () => {view=i; update();});
  capital.oninput = update;
  extra.onchange = update;
  box.querySelector('.under').onclick = () => {
    step=3; view=0; capital.value='14'; extra.checked=false; update();
  };
  update();
  return box;
};
