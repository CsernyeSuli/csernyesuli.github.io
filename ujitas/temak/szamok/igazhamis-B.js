/**
 * temak/szamok/igazhamis-B.js – „Számok és műveletek” (1B felmérő), 3. feladat: igaz vagy hamis (4 állítás, 8 pont).
 */
(function () {
  'use strict';
  const S = window.SZAMOK_BEVITEL;
  if (!S) throw new Error('Az igaz/hamis feladathoz a bevitel.js szükséges.');
  const m = function (k) { return S.html(S.parse(k)); };

  const ALLITASOK = [
    { kod: 'a', elo: 'A ' + m('-0,22') + ' ellentettje a ' + m('0,22') + '.', jo: 'igaz' },
    { kod: 'b', elo: m('2^2*2^3-4^6:4^4') + '<span class="sz-o">=</span>' + m('16') + '.', jo: 'igaz' },
    { kod: 'c', elo: m('2/3') + '-nak a ' + m('3/8') + ' része ' + m('1/4') + '.', jo: 'igaz' },
    { kod: 'd', elo: 'A ' + m('3,2') + ' reciprok értéke ' + m('2/3') + '.', jo: 'hamis' },
  ];
  const PONT = 2;
  const egyszer = function (s) { return String(s || '').trim().toLowerCase().replace(/[.\s]+$/, ''); };

  const f = S.urlap({
    id: 'igazhamis', cim: 'Igaz vagy hamis', mod: 'szoveg',
    felad: 'Melyik állítás igaz, melyik hamis? Írd a megoldást (igaz vagy hamis) az állítás alá!',
    tabla: [['a–d', 'Minden helyes válasz 2-2 pont', ALLITASOK.length * PONT + ' pont']],
    tetelek: ALLITASOK.map(function (a) {
      return { kod: a.kod, max: PONT, elo: a.elo, ertekel: function (sz) { return { pont: egyszer(sz) === a.jo ? PONT : 0 }; } };
    }),
  });
  S.regisztral('igazhamis', f, { allitasok: ALLITASOK, egyszer: egyszer });
})();