'use strict';
// Varje experiment har egna uttryckliga antaganden. Gränsvärden jämförs före avrundning.
window.bankLab = (() => {
  const num = n => n.toLocaleString('sv-SE', {maximumFractionDigits:2});
  const pct = n => num(n) + ' %';
  const billion = n => num(n) + ' mdkr';
  const million = n => num(n) + ' mnkr';
  // Kapitalgolvets faktor ändras varje årsskifte 2025–2030. Utgå från innevarande år.
  const thisYear = Number(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'}).slice(0,4));
  const floorYear = Math.min(2030,Math.max(2025,thisYear));
  const labs = {
    'styrning/ansvar': {
      title: 'Tre kontor, hur många risker?',
      task: 'Kontoren har lånat ut 20, 30 och 50 miljoner till tre olika fastighetsbolag. För varje hus markerar du om den största hyresgästen är Matboden. Hur mycket utlåning berörs om Matboden flyttar?',
      fields: [
        ['Kontor Norr · 20 mnkr'],
        ['Kontor Mitt · 30 mnkr'],
        ['Kontor Syd · 50 mnkr']
      ],
      solve(n,m,s) {
        const amount = 20*n + 30*m + 50*s;
        return [
          ['Lån med samma hyresgäst',million(amount),amount,null,100],
          amount === 0 ? 'Inget hus har markerats. Välj ett och lägg sedan till ett till.' :
            'Berörda lån uppgår till ' + pct(amount) + ' av portföljen. ' +
            (amount === 100 ? 'Alla tre låntagare är känsliga för samma händelse.' :
              'Pröva att markera alla kontor. Hur ser bilden ut från styrelserummet?'),
          'Beloppet visar vilka lån som behöver granskas. För att uppskatta förlusten behöver du också veta hur företagen kan ersätta hyran och betala sina lån.'
        ];
      }
    },
    'kapital/forlust': {
      title: 'Följ båda sidor av balansräkningen',
      task: 'Banken har tillgångar på 100 mdkr och skulder på 86 mdkr. Pröva först enbart uttag, sedan enbart nedskrivningar. Banken har pengar till uttagen. Bortse från ränta, avgifter och skatt.',
      fields: [
        ['Uttag från kundkonton',0,10,0,billion],
        ['Nedskrivning av lån',0,10,0,billion]
      ],
      solve(withdrawal,loss) {
        const assets = 100-withdrawal-loss, debts = 86-withdrawal;
        return [
          ['Tillgångar',billion(assets),assets,null,100],
          ['Skulder',billion(debts),debts,null,100],
          ['Eget kapital',billion(assets-debts),assets-debts,null,100],
          num(assets) + ' − ' + num(debts) + ' = ' + billion(assets-debts) +
          '. Uttaget minskar båda leden lika mycket. Nedskrivningen minskar bara det första ledet.'
        ];
      }
    },
    'tillstand/rorelse': {
      title: 'Var går gränsen för bankrörelse?',
      task: 'Bolaget tar emot medel. Variera uttagstiden efter uppsägning och hur betalningar förmedlas. Pröva särskilt 30 och 31 dagar. Här prövar vi bara definitionen i 1 kap. 3 § LBF.',
      fields: [
        ['Tid tills pengarna är tillgängliga',0,45,30,n => n === 1 ? '1 dag' : n + ' dagar'],
        ['Bolaget förmedlar betalningar via generella betalsystem']
      ],
      solve(days,system) {
        return [
          system ? 'Betalningsförmedlingen uppfyller det första villkoret.' : 'Villkoret om betalningsförmedling är inte uppfyllt.',
          days <= 30 ? 'Uttagstiden ryms inom 30 dagar.' : 'Pengarna blir tillgängliga för sent för det andra villkoret.',
          system && days <= 30 ? 'Båda villkoren är uppfyllda. Utgå från tillståndsplikt och undersök om något undantag gäller.' :
            'Definitionen av bankrörelse är inte uppfylld. Kontrollera bland annat finansieringsrörelse och reglerna om att ta emot återbetalningspliktiga medel.'
        ];
      }
    },
    'styrning/riskaptit': {
      title: 'När passeras Åbankens gräns?',
      task: 'Av 100 miljarder är 28 fastighetslån. Banken har själv satt taket till 30 %. Försök nå precis dit med två lika stora ökningar.',
      fields: [
        ['Nya fastighetslån',0,10,0,billion],
        ['Andra nya lån',0,10,0,billion]
      ],
      solve(x,y) {
        const part = 28+x, total = 100+x+y;
        const diff = part*100 - 30*total;
        return [
          ['Andel fastighetslån',pct(part/total*100),part/total*100,30,40],
          part + ' / ' + total + ' = ' + pct(part/total*100) + '. ' +
          (diff > 0 ? 'Den interna gränsen passeras. Följ bankens regler för avvikelsen och lyft den till rätt beslutsnivå.' :
            diff === 0 ? 'Exakt på gränsen. Ett nytt fastighetslån utan annan förändring tar banken över taket.' :
              'Det finns utrymme kvar. Andra nya lån ökar bara nämnaren.'),
          'En intern gräns är ingen lagstadgad procentsats. Bedöm också hur banken hanterar risken.'
        ];
      }
    },
    'styrning/rapportering': {
      title: 'Vem ska göra vad?',
      task: 'Ett stickprov visar att vissa kreditbeslut saknar underlag. Utforska vem som bör göra vad i en bank med separata kontrollfunktioner. Försök svara innan du väljer uppgift.',
      fields: [['Uppgift',[
        'Ta fram de saknade underlagen i kreditärendena',
        'Utmana affärens bedömning av portföljrisken',
        'Bedöma risken för regelöverträdelser',
        'Granska om kontrollerna faktiskt fungerar över tid',
        'Se till att det finns en fungerande styrning'
      ]]],
      solve(i) {
        return [
          ['Kreditverksamheten. Den hanterar ärendena, rättar bristen och dokumenterar åtgärderna.'],
          ['Riskkontroll. Funktionen prövar riskbilden självständigt och kan synliggöra risker som affärsenheten har missat.'],
          ['Regelefterlevnad. Funktionen identifierar relevanta regelrisker och följer upp hur de hanteras.'],
          ['Internrevision. Den granskar oberoende både verksamhetens arbete och kontrollfunktionernas insatser.'],
          ['Styrelsen. Uppgifter kan fördelas, men styrelsen behöver säkerställa att organisationen och uppföljningen fungerar.']
        ][i];
      }
    },
    'kapital/golv': {
      title: 'När styr kapitalgolvet?',
      task: 'Förutse utfallet ' + floorYear + ' och byt sedan år. Standardiserat belopp är 100 mdkr. Åbanken använder infasningen. Bortse från gruppundantag, andra övergångsregler och ändringar i portföljen.',
      fields: [
        ['År',2025,2030,floorYear,String],
        ['Belopp utan golv',30,90,50,billion],
        ['Tillämpa begränsningen i artikel 465.2 när det är möjligt']
      ],
      solve(year,amount,limit) {
        const rate = [50,55,60,65,70,72.5][year-2025];
        const high = Math.max(amount,rate);
        const capped = limit && year < 2030;
        const used = capped ? Math.min(high,amount*1.25) : high;
        return [
          ['Belopp utan golv',billion(amount),amount,null,100],
          ['Golv · ' + pct(rate) + ' av 100 mdkr',billion(rate),rate,null,100],
          ['Riskvägt belopp efter reglerna',billion(used),used,null,100],
          'Det högre av ' + num(amount) + ' och ' + num(rate) + ' är ' + billion(high) + '. ' +
          (capped ? 'Med begränsningen får beloppet högst bli 1,25 × ' + num(amount) + ' = ' + billion(amount*1.25) + '. ' :
            year === 2030 ? 'År 2030 har begränsningen upphört. ' : '') +
          'Minimikravet på totalt kapital blir 8 % × ' + num(used) + ' = ' + billion(used*0.08) + '.'
        ];
      }
    },
    'kapital/helhet': {
      title: 'Vilken gräns blir viktig först?',
      task: 'Börja med 14 mdkr i kärnprimärkapital som enda kapital. En förlust minskar kapitalet krona för krona. Håll det riskvägda beloppet på 100 mdkr. Ändra sedan det ovägda exponeringsmåttet.',
      fields: [
        ['Förlust',0,7,0,billion,0.5],
        ['Exponeringsmått för bruttosoliditet',300,600,400,billion,10]
      ],
      solve(loss,exposure) {
        const left = 14-loss;
        return [
          ['Total kapitalrelation',pct(left),left,13.5,17],
          ['Bruttosoliditetsgrad',pct(100*left/exposure),100*left/exposure,3,6],
          'Kvar är ' + billion(left) + '. ' + (left < 8 ? 'Banken underskrider pelare 1 på 8 %.' :
            left < 10 ? 'Banken klarar 8 % men underskrider 10 % inklusive pelare 2-kravet.' :
            left < 13.5 ? 'Kraven på 8 + 2 % täcks. Till den kombinerade bufferten på 3,5 % fattas ' + billion(13.5-left) + '.' :
            'Banken når 13,5 % inklusive buffert. Med vägledning är nivån 15 %. Vägledningen är en förväntan.'),
          'Pröva även ' + num(left) + ' / ' + exposure + '. För att nå 3 % behövs ' + billion(0.03*exposure) +
          (left*100 < exposure*3 ? '. Det fattas ' + billion(0.03*exposure-left) + '.' : '. Det klarar banken.'),
          'Övningen antar ett särskilt krav på 2 %, ett kombinerat buffertkrav på 3,5 %, vägledning på 1,5 % och inga ytterligare bruttosoliditetskrav.'
        ];
      }
    },
    'tillstand/trosklar': {
      title: 'Spelar utgångsläget någon roll?',
      task: 'Flytta samma ägare över en eller flera gränser. Kapital och röster följs åt. Vi antar att ägaren inte har avtal eller andra rättigheter som ger mer inflytande än aktierna. Pröva också att gå från 50 till 51 %.',
      fields: [
        ['Före ändringen',0,60,19,pct],
        ['Efter ändringen',0,60,20,pct]
      ],
      solve(a,b) {
        const up = b > a;
        const levels = [10,20,30,50].filter(t => up ? a < t && b >= t : b < t && a >= t);
        const control = up ? a <= 50 && b > 50 : a > 50 && b <= 50;
        return [
          ['Före',pct(a),a,null,60],
          ['Efter',pct(b),b,null,60],
          levels.length ? 'Berörda gränser är ' + levels.map(pct).join(', ') + '. ' +
            (up ? 'Förvärvaren behöver tillstånd i förväg.' : 'Den som beslutat att minska innehavet ska underrätta FI skriftligen.') :
            'Ingen ny procentgräns passeras i exemplet.' +
            (control ? '' : ' Jämför en ökning från 19 till 20 % med en minskning från 21 till 20 %.'),
          ...(control ? [up ?
            'Är ägaren ett bolag får det mer än hälften av rösterna, och Åbanken blir dess dotterföretag. Det kräver tillstånd i förväg även om ingen procentgräns nås.' :
            'Är ägaren ett bolag har det inte längre mer än hälften av rösterna, och Åbanken upphör att vara dess dotterföretag. Enligt artikel 25 i CRD ska även ett sådant beslut anmälas skriftligen.'] : []),
          'Vid ett köp räcker det att nå gränsen. Vid en minskning behöver innehavet komma under den.'
        ];
      }
    },
    'tillstand/forvarv': {
      title: 'Ett köp, två prövningar',
      task: 'Åbanken köper för första gången aktier i Sjöbanken. De svenska bankerna tillhör skilda grupper. Anta 1 000 mnkr i godtagbart kapital både individuellt och i grupp, samma innehav på båda nivåerna och inga undantag. Försök utlösa bara den ena prövningen.',
      fields: [
        ['Andel av kapital och röster i Sjöbanken',1,25,9,pct],
        ['Innehavets värde',20,250,160,million,5],
        ['Möjlighet till väsentligt inflytande över ledningen även under 10 %']
      ],
      solve(share,value,influence) {
        const owner = influence || share >= 10;
        const purchase = value >= 150;
        return [
          ['Andel i Sjöbanken',pct(share),share,10,25],
          ['Andel av Åbankens godtagbara kapital',pct(value/10),value/10,15,25],
          'Ägarprövning enligt LBF. ' + (share >= 10 ? 'Ja, andelen är minst 10 %.' :
            influence ? 'Ja, möjligheten till väsentligt inflytande räcker trots den låga andelen.' :
              'Nej, under 10 % och utan väsentligt inflytande.'),
          'Väsentligt förvärv enligt tillsynslagen. ' + (purchase ? 'Ja, ' : 'Nej, ') +
            num(value) + ' / 1 000 = ' + pct(value/10) + (purchase ? ' når gränsen på 15 %.' : ' är under 15 %.'),
          owner && purchase ? 'Båda tillstånden behövs.' : owner || purchase ? 'Ett av de två tillstånden behövs.' :
            'Inget av just dessa två tillstånd behövs.'
        ];
      }
    }
  };

  function draw(row) {
    if (typeof row === 'string') {
      const p = document.createElement('p');
      p.textContent = row;
      return p;
    }
    const [label,value,n,mark,max] = row;
    const figure = document.createElement('div');
    figure.className = 'lab-value';
    const meter = document.createElement('meter');
    meter.max = max;
    meter.value = n;
    meter.setAttribute('aria-hidden','true');
    const strong = document.createElement('strong');
    strong.textContent = value;
    const desc = document.createElement('span');
    desc.textContent = label + (mark == null ? '' : ' · gräns ' + pct(mark));
    figure.append(desc,strong,meter);
    return figure;
  }
  return key => {
    const lab = labs[key];
    if (!lab) return null;
    const section = document.createElement('section');
    section.className = 'lab';
    section.innerHTML = '<div class="eyebrow">Experiment</div><h2></h2><p></p><div class="fields"></div><div class="readout" aria-live="polite" aria-atomic="true"></div><button type="button" class="under">Återställ exemplet</button>';
    section.querySelector('h2').textContent = lab.title;
    section.querySelector('p').textContent = lab.task;
    const controls = lab.fields.map(([name,min,max,initial,format,step],i) => {
      const pick = Array.isArray(min);
      if (pick) {
        const choices = document.createElement('div');
        choices.className = 'menu-lab';
        const buttons = min.map((v,j) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = v;
          b.onclick = () => { select(j); update(); };
          choices.append(b);
          return b;
        });
        let value;
        function select(index) {
          value = index;
          buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(j === index)));
        }
        section.querySelector('.fields').append(choices);
        return {reset:() => select(0), read:() => value};
      }
      const label = document.createElement('label');
      const control = document.createElement('input');
      const output = document.createElement('strong');
      control.id = 'lab-' + i;
      control.setAttribute('aria-label',name);
      label.htmlFor = control.id;
      label.append(name,output);
      if (min == null) {
        control.type = 'checkbox';
        label.classList.add('check');
      } else {
        control.type = 'range';
        Object.assign(control,{min,max,step:step || 1});
      }
      if (control.type === 'checkbox') label.prepend(control);
      else label.append(control);
      section.querySelector('.fields').append(label);
      control.oninput = update;
      control.onchange = update;
      return {
        reset() {
          if (control.type === 'checkbox') control.checked = false;
          else control.value = initial ?? 0;
        },
        read() {
          if (control.type === 'checkbox') return control.checked;
          if (format) {
            output.textContent = format(Number(control.value));
            control.setAttribute('aria-valuetext',output.textContent);
          }
          return Number(control.value);
        }
      };
    });
    function update() {
      const result = lab.solve(...controls.map(c => c.read()));
      section.querySelector('.readout').replaceChildren(...result.map(draw));
    }
    function reset() {
      controls.forEach(c => c.reset());
      update();
    }
    section.querySelector('button').onclick = reset;
    reset();
    return section;
  };
})();
