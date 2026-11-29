Egy magyar nyelvű, mérlegelv-alapú, lépésről lépésre haladó interaktív egyenlet- és egyenlőtlenség-megoldó felületen dolgozom (`prototipus.html`, illesztve a meglévő `ELLENORZO` / `csoport123.js` / `csoport4.js` / `keret-*.html` struktúrához, a helyi `Egyenletek.pdf` feladataira építve).

### Eddigi működő prototípus (`prototipus.html`)
- **Soronkénti felépítés (bal – `/` – középső – jobb):**
  - Bal oldalon: beviteli mező a módosított egyenlethez/egyenlőtlenséghez, alatta **élő KaTeX előnézettel** (törtekkel, `·`, `:` jelekkel), lezárt sorokban pedig KaTeX-szel kirajzolt egyenlet.
  - Középen: `/` elválasztó, mellette beviteli mező a művelethez/átalakításhoz (`kn` = közös nevező, `nv` = nevezőtlenítés, `zf` = zárójel felbontás, `öv` = összevonás, vagy kétoldali műveletek pl. `-13`, `-x`, `+11`, `· 20`, `: 3`, `: (-4)`).
  - Jobb oldalon: a művelet fázisában **SÚGÓ** gomb (az aktuális egyenlethez igazított tippel), helyes művelet után pedig a magyarázó szöveg (pl. negatív számmal való osztásnál az egyenlőtlenség irányának megváltozására való figyelmeztetés).
- **Kétfázisú ellenőrzés lépésenként:**
  1. Előbb a `/` melletti művelet mező aktív (a bal oldali le van tiltva) → **Ellenőrzés** (vagy Enter).
  2. Ha helyes, a művelet mező lezárul, megjelenik a magyarázat, és a **bal oldali** mező válik aktívvá → **Ellenőrzés** (vagy Enter).
  3. Több helyes út is elfogadott az aktuális egyenlet állapota alapján (pl. törtes egyenletnél előbb `kn` majd `nv`, vagy rögtön `nv`).
- **Gombsor:** gyorsbeviteli gombok (`kn`, `nv`, `zf`, `öv`, `x`, `y`, `+`, `-`, `·`, `:`, `/`, `(`, `)`, `=`, `<`, `>`) az épp aktív mezőhöz, valamint **Ellenőrzés** gomb.

### Feladatok és következő lépések
1. A valódi feladatsor (`Egyenletek.pdf` és a kapcsolódó egyenletek/egyenlőtlenségek, több változóval, tizedestörtekkel, zárójelekkel, törtekkel és egyenlőtlenségekkel) beépítése és az aktuális-egyenlet alapú lépés-/súgóellenőrzés általánosítása.
2. Integráció a meglévő keretoldalakkal és kiértékelő modullal.
3. Később az 5. szakasz (belépés/azonosítás, mentés, e-mailküldés / Apps Script, védelem).

Kérlek, mindig teljes, beilleszthető kódrészleteket adj (ne szétaprózott, nehezen beilleszthető töredékeket), és tartsuk be ezt a kétfázisú, mérlegelv-követő működést.