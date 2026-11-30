/**
 * temak/szamok/tervszamitas-B.js – „Számok és műveletek” (1B felmérő), 5. feladat: megoldási terv és számítás (21 pont).
 */
(function () {
  'use strict';
  const S = window.SZAMOK_BEVITEL;
  if (!S) throw new Error('A tervszámítás feladathoz a bevitel.js szükséges.');
  const m = function (k) { return S.html(S.parse(k)); };

  const TETELEK = [
    ['a', m('0,8') + ' és ' + m('2,41') + ' összegének az ötszöröse.', ['(0,8+2,41)*5']],
    ['b', m('6,9') + ' századának a tízszerese.', ['6,9:100*10', '6,9*0,01*10', '6,9/100*10']],
    ['c', m('0,7') + ' négyzetének és ' + m('0,7') + '-nek a különbsége.', ['0,7^2-0,7', '0,7*0,7-0,7']],
    ['d', m('1 2/3') + ' és ' + m('0,6') + ' különbségének a fele.', ['(1 2/3-0,6):2', '(1 2/3-0,6)*1/2']],
    ['e', m('-9/8') + ' abszolút értékének a 9-szerese.', ['|-9/8|*9']],
    ['f', '400-nak a 45%-a.', ['400*0,45', '400:100*45', '400*45:100']],
    ['g', 'Az a szám, amelynek a 20%-a 150.', ['150:0,2', '150:20*100', '150*100:20', '150:5*100']],
  ];
  function ertekel(t, ch) {
    const v = S.evaluate(S.parse(t[2][0]));
    const terv = S.tervJo(ch, t[2]) ? 1 : 0, eredmeny = S.vegJo(ch, v) ? 2 : 0;
    return { pont: terv + eredmeny, tagok: [{ nev: 'Megoldási terv', pont: terv, max: 1 }, { nev: 'Eredmény', pont: eredmeny, max: 2 }] };
  }
  const f = S.urlap({
    id: 'tervszamitas', cim: 'Megoldási terv és számítás', egyenlo: false,
    felad: 'Írd le a feladatok megoldási tervét, és számítsd ki az eredményt!',
    tabla: [['a–g', 'Minden helyes megoldási terv 1-1 pont', TETELEK.length + ' pont'], ['a–g', 'Minden helyes eredmény 2-2 pont', TETELEK.length * 2 + ' pont']],
    tetelek: TETELEK.map(function (t) {
      return { kod: t[0], max: 3, elo: t[1], ertekel: function (sz, ch) { return ertekel(t, ch); } };
    }),
  });
  S.regisztral('tervszamitas', f, {});
})();