/**
 * ellenorzo.js – 8. osztályos egyenletek és egyenlőtlenségek algebrai ellenőrző magja.
 * Felület (UI) nélküli, tisztán szabályalapú, offline működő modul.
 * Pontos racionális számítás (BigInt Q), lépésenkénti ekvivalencia, hibatípus-felismerés.
 */
(function (g) {
  'use strict';

  class SyntaxErrorMath extends Error {
    constructor(message, code) {
      super(message);
      this.name = 'SyntaxErrorMath';
      this.code = code || 'SYNTAX';
    }
  }

  /* ===================== PONTOS TÖRT (BigInt Q) ===================== */
  const absBig = function (x) { return x < 0n ? -x : x; };
  function gcdBig(a, b) {
    a = absBig(a);
    b = absBig(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  class Q {
    constructor(n, d) {
      if (d === undefined) d = 1n;
      if (typeof n === 'number') n = BigInt(Math.trunc(n));
      if (typeof d === 'number') d = BigInt(Math.trunc(d));
      if (typeof n === 'string') n = BigInt(n);
      if (typeof d === 'string') d = BigInt(d);
      if (d === 0n) throw new SyntaxErrorMath('Nullával osztás', 'DIV_ZERO');
      if (d < 0n) { n = -n; d = -d; }
      const k = gcdBig(n, d);
      this.n = n / k;
      this.d = d / k;
    }
    static fromNumber(num) {
      if (typeof num === 'bigint') return new Q(num, 1n);
      if (typeof num !== 'number' || !Number.isFinite(num)) {
        throw new SyntaxErrorMath('Érvénytelen szám', 'NUMBER');
      }
      if (Number.isInteger(num)) return new Q(BigInt(num), 1n);
      const s = String(num);
      if (/e/i.test(s)) {
        return Q.fromDecimalString(num.toFixed(12).replace(/\.?0+$/, '') || '0');
      }
      return Q.fromDecimalString(s);
    }
    static fromDecimalString(raw) {
      const cleaned = String(raw).trim().replace(',', '.');
      if (!/^[+-]?\d+(?:\.\d+)?$/.test(cleaned)) {
        throw new SyntaxErrorMath('Érvénytelen számformátum: „' + raw + '”', 'BAD_NUM');
      }
      const neg = cleaned.startsWith('-');
      const unsigned = cleaned.replace(/^[+-]/, '');
      const parts = unsigned.split('.');
      if (parts.length === 1) return new Q((neg ? -1n : 1n) * BigInt(parts[0]), 1n);
      const fracStr = parts[1].replace(/0+$/, '');
      if (!fracStr) return new Q((neg ? -1n : 1n) * BigInt(parts[0]), 1n);
      const denom = 10n ** BigInt(fracStr.length);
      const numer = BigInt(parts[0] + fracStr);
      return new Q(neg ? -numer : numer, denom);
    }
    add(o) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Q(this.n * o.n, this.d * o.d); }
    div(o) {
      if (o.n === 0n) throw new SyntaxErrorMath('Nullával osztás', 'DIV_ZERO');
      return new Q(this.n * o.d, this.d * o.n);
    }
    neg() { return new Q(-this.n, this.d); }
    eq(o) { return this.n === o.n && this.d === o.d; }
    lt(o) { return this.n * o.d < o.n * this.d; }
    le(o) { return this.n * o.d <= o.n * this.d; }
    gt(o) { return this.n * o.d > o.n * this.d; }
    ge(o) { return this.n * o.d >= o.n * this.d; }
    isZero() { return this.n === 0n; }
    isInt() { return this.d === 1n; }
    toString() {
      if (this.d === 1n) return String(this.n);
      return this.n + '/' + this.d;
    }
    toHuString() {
      if (this.d === 1n) {
        return (this.n < 0n ? '−' : '') + String(absBig(this.n));
      }
      return (this.n < 0n ? '−' : '') + String(absBig(this.n)) + '/' + String(this.d);
    }
  }

  /* ===================== SZINTAXIS & TOKENIZÁLÁS ===================== */
function normalizeMathText(raw) {
  return String(raw == null ? '' : raw)
    .replace(/\u00a0/g, ' ')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[×·∙⋅*]/g, '*')
    .replace(/[÷:]/g, '/')
    .replace(/[\u2044]/g, '/')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/\^2/g, '**2')
    .replace(/²/g, '**2')
    .trim();
}
  function checkBracketBalance(s) {
    const pairs = { ')': '(', ']': '[', '}': '{' };
    const openers = { '(': ')', '[': ']', '{': '}' };
    const stack = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '(' || ch === '[' || ch === '{') {
        stack.push({ ch: ch, expected: openers[ch], idx: i });
      } else if (ch === ')' || ch === ']' || ch === '}') {
        if (!stack.length) {
          return { ok: false, error: 'Felesleges záró zárójel: „' + ch + '”', code: 'EXTRA_CLOSE_PAREN' };
        }
        const top = stack[stack.length - 1];
        if (top.ch !== pairs[ch]) {
          return {
            ok: false,
            error: 'Rossz zárójelpár: „' + top.ch + '” nyílt, de „' + ch + '” zárja',
            code: 'MISMATCH_PAREN'
          };
        }
        stack.pop();
      }
    }
    if (stack.length > 0) {
      const top = stack[stack.length - 1];
      return {
        ok: false,
        error: 'Nyitott zárójel maradt („' + top.ch + '”), zárd le „' + top.expected + '” jellel',
        code: 'UNCLOSED_PAREN'
      };
    }
    return { ok: true };
  }

  function tokenize(exprStr) {
    const s = normalizeMathText(exprStr);
    if (!s) throw new SyntaxErrorMath('Üres kifejezés', 'EMPTY');
    const bal = checkBracketBalance(s);
    if (!bal.ok) throw new SyntaxErrorMath(bal.error, bal.code);

    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(s[i + 1] || ''))) {
        const m = /^(?:\d+(?:\.\d+)?|\.\d+)/.exec(s.slice(i));
        tokens.push({ type: 'num', value: m[0] });
        i += m[0].length;
        continue;
      }
      if (/[xX]/.test(ch)) {
        tokens.push({ type: 'var', value: 'x' });
        i++;
        continue;
      }
      if (s.slice(i, i + 3) === '**2') {
        tokens.push({ type: 'pow2', value: '^2' });
        i += 3;
        continue;
      }
      if ('+-*/'.includes(ch)) {
        tokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      if (ch === '(' || ch === '[' || ch === '{') {
        tokens.push({ type: 'lparen', value: '(' });
        i++;
        continue;
      }
      if (ch === ')' || ch === ']' || ch === '}') {
        tokens.push({ type: 'rparen', value: ')' });
        i++;
        continue;
      }
      throw new SyntaxErrorMath('Ismeretlen vagy nem támogatott jel: „' + ch + '”', 'UNKNOWN_CHAR');
    }

    // Rejtett szorzások beillesztése: 2x -> 2 * x, 5(2-x) -> 5 * (2-x), (x+1)(x-3) -> (x+1) * (x-3), x(2) -> x * (2)
    const canEndFactor = function (t) {
      return t && (t.type === 'num' || t.type === 'var' || t.type === 'rparen' || t.type === 'pow2');
    };
    const canStartFactor = function (t) {
      return t && (t.type === 'num' || t.type === 'var' || t.type === 'lparen');
    };

    const expanded = [];
    for (let k = 0; k < tokens.length; k++) {
      const cur = tokens[k];
      if (k > 0 && canEndFactor(tokens[k - 1]) && canStartFactor(cur)) {
        expanded.push({ type: 'op', value: '*' });
      }
      expanded.push(cur);
    }
    return expanded;
  }

  /* ===================== AST ÉPÍTŐ ÉS KIÉRTÉKELŐ ===================== */
  function parseExpression(exprStr) {
    const tokens = tokenize(exprStr);
    let pos = 0;

    function peek() { return tokens[pos] || null; }
    function consume() { return tokens[pos++]; }

    function parseExpr() {
      let node = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        node = { type: 'bin', op: op, left: node, right: right };
      }
      return node;
    }

    function parseTerm() {
      let node = parseUnary();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        node = { type: 'bin', op: op, left: node, right: right };
      }
      return node;
    }

    function parseUnary() {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const operand = parseUnary();
        if (t.value === '+') return operand;
        return { type: 'unary', op: '-', arg: operand };
      }
      return parsePower();
    }

    function parsePower() {
      let node = parsePrimary();
      while (peek() && peek().type === 'pow2') {
        consume();
        node = { type: 'pow2', arg: node };
      }
      return node;
    }

    function parsePrimary() {
      const t = peek();
      if (!t) {
        throw new SyntaxErrorMath('A kifejezés félbemaradt a végén', 'UNEXPECTED_END');
      }
      if (t.type === 'num') {
        consume();
        return { type: 'num', q: Q.fromDecimalString(t.value) };
      }
      if (t.type === 'var') {
        consume();
        return { type: 'var' };
      }
      if (t.type === 'lparen') {
        consume();
        const inner = parseExpr();
        const close = peek();
        if (!close || close.type !== 'rparen') {
          throw new SyntaxErrorMath('Hiányzó záró zárójel', 'MISSING_RPAREN');
        }
        consume();
        return inner;
      }
      throw new SyntaxErrorMath('Váratlan elem: „' + t.value + '”', 'UNEXPECTED_TOKEN');
    }

    const ast = parseExpr();
    if (pos < tokens.length) {
      throw new SyntaxErrorMath('Felesleges vagy félreértelmezhető rész a kifejezésben: „' + tokens[pos].value + '”', 'TRAILING_TOKEN');
    }
    return ast;
  }

  /**
   * Kiértékeli az AST-t adott x (Q) értéken.
   * Visszatér: { ok: true, value: Q } vagy { ok: false, reason: 'DIV_ZERO' }.
   */
  function evalAST(node, xQ) {
    try {
      switch (node.type) {
        case 'num':
          return { ok: true, value: node.q };
        case 'var':
          return { ok: true, value: xQ };
        case 'unary': {
          const r = evalAST(node.arg, xQ);
          if (!r.ok) return r;
          return { ok: true, value: node.op === '-' ? r.value.neg() : r.value };
        }
        case 'pow2': {
          const r = evalAST(node.arg, xQ);
          if (!r.ok) return r;
          return { ok: true, value: r.value.mul(r.value) };
        }
        case 'bin': {
          const l = evalAST(node.left, xQ);
          if (!l.ok) return l;
          const r = evalAST(node.right, xQ);
          if (!r.ok) return r;
          if (node.op === '+') return { ok: true, value: l.value.add(r.value) };
          if (node.op === '-') return { ok: true, value: l.value.sub(r.value) };
          if (node.op === '*') return { ok: true, value: l.value.mul(r.value) };
          if (node.op === '/') {
            if (r.value.isZero()) return { ok: false, reason: 'DIV_ZERO' };
            return { ok: true, value: l.value.div(r.value) };
          }
          return { ok: false, reason: 'UNKNOWN_OP' };
        }
        default:
          return { ok: false, reason: 'UNKNOWN_NODE' };
      }
    } catch (err) {
      if (err && err.code === 'DIV_ZERO') return { ok: false, reason: 'DIV_ZERO' };
      throw err;
    }
  }

  /**
   * Megvizsgálja, tartalmaz-e a kifejezés nevezőben x-et (osztás x-et tartalmazó részkifejezéssel).
   */
  function hasVarInDenominator(node) {
    if (!node) return false;
    if (node.type === 'bin' && node.op === '/') {
      if (containsVar(node.right)) return true;
    }
    if (node.type === 'unary') return hasVarInDenominator(node.arg);
    if (node.type === 'pow2') return hasVarInDenominator(node.arg);
    if (node.type === 'bin') return hasVarInDenominator(node.left) || hasVarInDenominator(node.right);
    return false;
  }

  function containsVar(node) {
    if (!node) return false;
    if (node.type === 'var') return true;
    if (node.type === 'unary' || node.type === 'pow2') return containsVar(node.arg);
    if (node.type === 'bin') return containsVar(node.left) || containsVar(node.right);
    return false;
  }

  /**
   * Szerkezeti bonyolultság mérése (zárójelek és bináris/unáris/hatvány tagok száma)
   * a „helyes, de nem halad a lépés” felismeréséhez.
   */
  function measureComplexity(rawStr) {
    const norm = normalizeMathText(rawStr);
    const parenCount = (norm.match(/[()\[\]{}]/g) || []).length;
    const ast = parseExpression(rawStr);
    let opCount = 0;
    let leafCount = 0;
    function walk(n) {
      if (!n) return;
      if (n.type === 'num' || n.type === 'var') { leafCount++; return; }
      if (n.type === 'unary' || n.type === 'pow2') { opCount++; walk(n.arg); return; }
      if (n.type === 'bin') { opCount++; walk(n.left); walk(n.right); }
    }
    walk(ast);
    return { parens: parenCount, ops: opCount, leaves: leafCount, score: parenCount * 10 + opCount * 2 + leafCount };
  }

  /* ===================== EGYENLET & EGYENLŐTLENSÉG BONTÁSA ===================== */
  const REL_OPS = ['<=', '>=', '<', '>', '='];

  function splitRelation(lineStr) {
    const s = normalizeMathText(lineStr);
    if (!s) throw new SyntaxErrorMath('Üres sor', 'EMPTY_LINE');
    const bal = checkBracketBalance(s);
    if (!bal.ok) throw new SyntaxErrorMath(bal.error, bal.code);

    // Kétjegyű relációjelek előbb
    const twoChar = ['<=', '>=', '!='];
    let foundOp = null;
    let foundIdx = -1;
    let multiRel = false;

    for (let i = 0; i < s.length; i++) {
      const two = s.slice(i, i + 2);
      if (twoChar.includes(two)) {
        if (foundIdx >= 0) { multiRel = true; break; }
        foundOp = two;
        foundIdx = i;
        i++;
        continue;
      }
      const one = s[i];
      if (one === '=' || one === '<' || one === '>') {
        if (foundIdx >= 0) { multiRel = true; break; }
        foundOp = one;
        foundIdx = i;
      }
    }

    if (multiRel) {
      throw new SyntaxErrorMath('Egy sorban csak egy relációs vagy egyenlőségjel szerepelhet', 'MULTI_REL');
    }
    if (foundIdx < 0) {
      throw new SyntaxErrorMath('Hiányzik az „=” vagy egyenlőtlenségjel (<, >, ≤, ≥)', 'MISSING_REL');
    }
    if (foundOp === '!=') {
      throw new SyntaxErrorMath('A „≠” jel helyett =, <, >, ≤ vagy ≥ jelet használj', 'UNSUPPORTED_REL');
    }

    const leftRaw = s.slice(0, foundIdx).trim();
    const rightRaw = s.slice(foundIdx + foundOp.length).trim();
    if (!leftRaw || !rightRaw) {
      throw new SyntaxErrorMath('A relációs jel mindkét oldalán álljon kifejezés', 'INCOMPLETE_REL');
    }

    const leftAST = parseExpression(leftRaw);
    const rightAST = parseExpression(rightRaw);

    return {
      raw: s,
      op: foundOp,
      leftRaw: leftRaw,
      rightRaw: rightRaw,
      leftAST: leftAST,
      rightAST: rightAST,
      hasDenomVar: hasVarInDenominator(leftAST) || hasVarInDenominator(rightAST)
    };
  }

  /* ===================== ELSŐFOKÚ EGYENLET LOGIKA (x=0, x=1) ===================== */
  /**
   * Egyenlet: bal - jobb = a*x + b.
   * x=0 -> f(0) = b
   * x=1 -> f(1) = a + b  =>  a = f(1) - f(0)
   * Ha a != 0: gyök x = -b / a.
   * Ha a == 0 és b == 0: azonosság (minden x).
   * Ha a == 0 és b != 0: ellentmondás (nincs megoldás).
   */
  function analyzeLinearEquation(rel) {
    if (rel.op !== '=') {
      throw new SyntaxErrorMath('Egyenletre „=” jel szükséges', 'NOT_EQ');
    }
    const ev0L = evalAST(rel.leftAST, new Q(0n, 1n));
    const ev0R = evalAST(rel.rightAST, new Q(0n, 1n));
    const ev1L = evalAST(rel.leftAST, new Q(1n, 1n));
    const ev1R = evalAST(rel.rightAST, new Q(1n, 1n));

    if (!ev0L.ok || !ev0R.ok || !ev1L.ok || !ev1R.ok) {
      return { kind: 'domain_restricted', eval0Ok: ev0L.ok && ev0R.ok, eval1Ok: ev1L.ok && ev1R.ok };
    }

    const f0 = ev0L.value.sub(ev0R.value); // b
    const f1 = ev1L.value.sub(ev1R.value); // a + b
    const a = f1.sub(f0);                   // x együtthatója a (bal - jobb alakban)
    const b = f0;                          // konstans tag b (bal - jobb alakban)

    if (!a.isZero()) {
      const root = b.neg().div(a);
      return { kind: 'unique', a: a, b: b, root: root };
    }
    if (b.isZero()) {
      return { kind: 'identity', a: a, b: b };
    }
    return { kind: 'contradiction', a: a, b: b };
  }

function equationsEquivalent(relA, relB) {
    const infoA = analyzeLinearEquation(relA);
    const infoB = analyzeLinearEquation(relB);

    if (infoA.kind === 'domain_restricted' || infoB.kind === 'domain_restricted') {
      return compareBySamplePoints(relA, relB, '=');
    }
    if (infoA.kind !== infoB.kind) return false;
    if (infoA.kind === 'unique') return infoA.root.eq(infoB.root);
    if (infoA.kind === 'identity') return true;
    if (infoA.kind === 'contradiction') {
      // Ellentmondásnál (0*x + b = 0, b != 0) csak akkor fogadjuk el, ha b nem változott meg elszámolás miatt
      // (vagy a bal és jobb oldal különbsége megegyezik)
      return infoA.b.eq(infoB.b) || infoA.b.neg().eq(infoB.b);
    }
    return false;
  }
  /* ===================== EGYENLŐTLENSÉG & TESZTÉRTÉKES KIÉRTÉKELÉS ===================== */
  function defaultTestPoints() {
    return [
      new Q(-100n, 1n),
      new Q(-20n, 1n),
      new Q(-7n, 2n),
      new Q(-3n, 1n),
      new Q(-2n, 1n),
      new Q(-3n, 2n),
      new Q(-1n, 1n),
      new Q(-1n, 2n),
      new Q(-1n, 4n),
      new Q(0n, 1n),
      new Q(1n, 4n),
      new Q(1n, 2n),
      new Q(3n, 4n),
      new Q(1n, 1n),
      new Q(3n, 2n),
      new Q(2n, 1n),
      new Q(5n, 2n),
      new Q(3n, 1n),
      new Q(4n, 1n),
      new Q(20n, 1n),
      new Q(100n, 1n)
    ];
  }

  function evalRelationAt(rel, xQ) {
    const l = evalAST(rel.leftAST, xQ);
    const r = evalAST(rel.rightAST, xQ);
    if (!l.ok || !r.ok) return { defined: false, truth: null };
    const lv = l.value, rv = r.value;
    let truth = false;
    switch (rel.op) {
      case '=': truth = lv.eq(rv); break;
      case '<': truth = lv.lt(rv); break;
      case '<=': truth = lv.le(rv); break;
      case '>': truth = lv.gt(rv); break;
      case '>=': truth = lv.ge(rv); break;
    }
    return { defined: true, truth: truth };
  }

  function compareBySamplePoints(relA, relB, expectedOp) {
    if (expectedOp && (relA.op !== expectedOp || relB.op !== expectedOp)) return false;
    const pts = defaultTestPoints();
    let comparedCount = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = evalRelationAt(relA, pts[i]);
      const b = evalRelationAt(relB, pts[i]);
      if (!a.defined && !b.defined) continue;
      if (a.defined !== b.defined) return false;
      comparedCount++;
      if (a.truth !== b.truth) return false;
    }
    return comparedCount > 0;
  }

  function stepEquivalent(prevLineStr, currLineStr) {
    const prev = splitRelation(prevLineStr);
    const curr = splitRelation(currLineStr);

    if (prev.op === '=' && curr.op === '=') {
      return equationsEquivalent(prev, curr);
    }
    if (prev.op !== '=' && curr.op !== '=') {
      return compareBySamplePoints(prev, curr, null);
    }
    return false;
  }

  /* ===================== HIBATÍPUS-FELISMERÉS ===================== */
  /**
   * Tipikus hibás változatok generálása az előző sorból, ha a tanuló sora nem ekvivalens.
   * Kötelező hibatípusok:
   * - ZAROJEL_ELOJEL: zárójelbontásnál elfelejtett előjelváltás: -(3+2x) -> -3+2x
   * - ZAROJEL_SZORZAS: zárójel egyik tagjának kihagyott szorzása: 2(x-3) -> 2x-3
   * - ATHOZAS_ELOJEL: áthozásnál elfelejtett előjelcsere
   * - RELACIO_FORDITAS: egyenlőtlenségnél negatív számmal szorzás/osztás után nem fordított relációjel
   * - OSSZEVONAS_HIBA: kivonásnál/összevonásnál elszámolás
   */
  function generateBuggyVariants(prevRel) {
    const variants = [];
    const addVariant = function (code, lineStr, hint) {
      const norm = normalizeMathText(lineStr);
      if (!norm) return;
      variants.push({ code: code, norm: norm, hint: hint });
    };

    const raw = prevRel.raw;
    const left = prevRel.leftRaw;
    const right = prevRel.rightRaw;
    const op = prevRel.op;

    // 1. Zárójelbontásnál elfelejtett előjelváltás: -(A + B) -> -A + B vagy -(A - B) -> -A - B
    const negParenMatches = [...raw.matchAll(/-\s*\(\s*([^()]+)\s*\)/g)];
    for (const m of negParenMatches) {
      const inner = m[1].trim();
      const parts = splitTopLevelAddSub(inner);
      if (parts.length >= 2) {
        // Csak az első tag kap mínuszt, a többi változatlan marad
        const brokenInner = parts.map(function (p, idx) {
          if (idx === 0) {
            return p.sign === '-' ? p.term : '-' + p.term;
          }
          return (p.sign === '+' ? '+' : '-') + p.term;
        }).join(' ');
        const cand = raw.slice(0, m.index) + brokenInner + raw.slice(m.index + m[0].length);
        addVariant(
          'ZAROJEL_ELOJEL',
          cand,
          'Nézd meg a ' + m[0].replace(/\s+/g, '') + ' felbontását: a zárójel előtti mínusz minden tagnak előjelet vált.'
        );
      }
    }

    // 2. Zárójel egyik tagjának kihagyott szorzása: k*(A ± B) -> k*A ± B
// Helye: ellenorzo.js -> generateBuggyVariants(prevRel) belsejében
// 2. Zárójel egyik tagjának kihagyott szorzása: k*(A ± B) -> k*A ± B vagy kA ± B
const mulParenMatches = [...raw.matchAll(/([+-]?\s*(?:\d+(?:[.,]\d+)?|x))\s*\*?\s*\(\s*([^()]+)\s*\)/gi)];
for (const m of mulParenMatches) {
  const factor = m[1].replace(/\s+/g, '');
  const inner = m[2].trim();
  const parts = splitTopLevelAddSub(inner);
  if (parts.length >= 2) {
    const joinTerm = function (f, term) {
      if (/^\d+(?:\.\d+)?$/.test(f) && /^x$/i.test(term)) return f + 'x';
      return f + '*' + term;
    };
    const firstPart = (parts[0].sign === '-' ? '-' : '') + joinTerm(factor, parts[0].term);
    const secondPart = (parts[1].sign === '+' ? ' + ' : ' - ') + parts[1].term;
    const restParts = parts.slice(2).map(function (p) {
      return (p.sign === '+' ? ' + ' : ' - ') + joinTerm(factor, p.term);
    }).join('');
    const cand = raw.slice(0, m.index) + firstPart + secondPart + restParts + raw.slice(m.index + m[0].length);
    addVariant(
      'ZAROJEL_SZORZAS',
      cand,
      'Nézd meg a ' + factor + '(' + inner + ') szorzását: a szorzótényezővel a zárójel minden tagját meg kell szorozni.'
    );
  }
}    // 3. Áthozásnál elfelejtett előjelcsere: egyik oldal tagját áthozzuk a másikra előjelváltás nélkül
    const leftParts = splitTopLevelAddSub(left);
    const rightParts = splitTopLevelAddSub(right);
    for (let i = 0; i < leftParts.length; i++) {
      const lp = leftParts[i];
      const remLeft = rebuildParts(leftParts.filter(function (_, idx) { return idx !== i; })) || '0';
      const movedNoFlip = right + ' ' + (lp.sign === '-' ? '-' : '+') + ' ' + lp.term;
      addVariant(
        'ATHOZAS_ELOJEL',
        remLeft + ' ' + op + ' ' + movedNoFlip,
        'Ha egy tagot átviszel a másik oldalra, meg kell változtatni az előjelét (vagy mindkét oldalból ugyanazt vonod ki/adod hozzá).'
      );
    }
    for (let j = 0; j < rightParts.length; j++) {
      const rp = rightParts[j];
      const remRight = rebuildParts(rightParts.filter(function (_, idx) { return idx !== j; })) || '0';
      const movedNoFlip = left + ' ' + (rp.sign === '-' ? '-' : '+') + ' ' + rp.term;
      addVariant(
        'ATHOZAS_ELOJEL',
        movedNoFlip + ' ' + op + ' ' + remRight,
        'Ha egy tagot átviszel a másik oldalra, meg kell változtatni az előjelét.'
      );
    }

    // 4. Egyenlőtlenségnél nem fordított relációjel
    const flipMap = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
    if (flipMap[op]) {
      // Ha a tanuló megtartotta az eredeti relációjelet egy olyan átalakításnál, ami megfordítja
      addVariant(
        'RELACIO_FORDITAS',
        left + ' ' + op + ' ' + right,
        'Figyelj a relációjel irányára: negatív számmal való szorzás vagy osztás esetén megfordul a relációjel.'
      );
    }

    // 5. Kivonásnál / összevonásnál elszámolás: lineáris alak ax + b = c -> ax = c ± b (rossz előjellel/összeggel)
    if (op === '=') {
      const eqInfo = analyzeLinearEquation(prevRel);
      if (eqInfo.kind === 'unique') {
        const wrong1 = eqInfo.b.add(eqInfo.root.mul(eqInfo.a)).toHuString();
        addVariant(
          'OSSZEVONAS_HIBA',
          'x = ' + wrong1,
          'Számold át még egyszer az összevonást és a kivonást/összeadást az egyenlet mindkét oldalán.'
        );
      }
    }

    return variants;
  }

  function splitTopLevelAddSub(exprStr) {
    const s = normalizeMathText(exprStr).replace(/\s+/g, '');
    let depth = 0;
    let start = 0;
    let sign = '+';
    const out = [];

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (depth === 0 && (ch === '+' || ch === '-') && i > 0) {
        const prev = s[i - 1];
        if (prev !== '*' && prev !== '/') {
          const term = s.slice(start, i);
          if (term) out.push({ sign: sign, term: term });
          sign = ch;
          start = i + 1;
        }
      }
    }
    const lastTerm = s.slice(start);
    if (lastTerm) {
      if (lastTerm.startsWith('-') && out.length === 0) {
        out.push({ sign: '-', term: lastTerm.slice(1) });
      } else if (lastTerm.startsWith('+') && out.length === 0) {
        out.push({ sign: '+', term: lastTerm.slice(1) });
      } else {
        out.push({ sign: sign, term: lastTerm });
      }
    }
    return out;
  }

  function rebuildParts(parts) {
    if (!parts || !parts.length) return '';
    return parts.map(function (p, idx) {
      if (idx === 0) return (p.sign === '-' ? '-' : '') + p.term;
      return (p.sign === '+' ? '+ ' : '- ') + p.term;
    }).join(' ');
  }

// Helye: ellenorzo.js -> a teljes detectErrorType függvény helyére (724. sortól)
  function detectErrorType(prevLineStr, studentLineStr) {
    let prevRel = null;
    let studentRel = null;
    try {
      prevRel = splitRelation(prevLineStr);
    } catch (e) {
      return null;
    }
    try {
      studentRel = splitRelation(studentLineStr);
    } catch (e) {
      studentRel = null;
    }

    const normStudent = normalizeMathText(studentLineStr).replace(/\s+/g, '');
    const flipMap = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };

    if (prevRel.op !== '=' && studentRel && studentRel.op !== '=') {
      const flippedPrev = Object.assign({}, prevRel, { op: flipMap[prevRel.op] });
      if (compareBySamplePoints(flippedPrev, studentRel, null) || studentRel.op === prevRel.op) {
        return {
          code: 'RELACIO_FORDITAS',
          message: 'Úgy tűnik, a relációjel iránya nem fordult meg (pl. negatív számmal való szorzás/osztásnál vagy oldalcserekor).'
        };
      }
    }

    const candidates = generateBuggyVariants(prevRel);
    for (let i = 0; i < candidates.length; i++) {
      const candNorm = candidates[i].norm.replace(/\s+/g, '');
      if (candNorm === normStudent) {
        return {
          code: candidates[i].code,
          message: candidates[i].hint
        };
      }
    }

    if (prevRel.op === '=' && studentRel && studentRel.op === '=') {
      const infoPrev = analyzeLinearEquation(prevRel);
      const infoCurr = analyzeLinearEquation(studentRel);
      if (infoPrev.kind === 'unique' && infoCurr.kind === 'unique' && !infoPrev.root.eq(infoCurr.root)) {
        return {
          code: 'OSSZEVONAS_HIBA',
          message: 'Itt elszámoltál valamit – ellenőrizd az összevonást, a szorzást és az előjeleket!'
        };
      }
    }

    return {
      code: 'ALTALANOS_HIBAS_LEPES',
      message: 'Ez a sor így nem felel meg az előzőnek – nézd át a műveleteket és az előjeleket, és próbáld újra!'
    };
  }  /* ===================== LÉPÉS ELLENŐRZÉS (3 SZINTŰ VISSZAJELZÉS) ===================== */
  function checkStep(prevLineStr, currentLineStr) {
    let prevRel, currRel;
    try {
      prevRel = splitRelation(prevLineStr);
    } catch (e) {
      return {
        status: 'syntax_error',
        validStep: false,
        progressed: false,
        errorCode: e.code || 'SYNTAX',
        message: e.message
      };
    }

    try {
      currRel = splitRelation(currentLineStr);
    } catch (e) {
      return {
        status: 'syntax_error',
        validStep: false,
        progressed: false,
        errorCode: e.code || 'SYNTAX',
        message: e.message
      };
    }

    if (prevRel.op === '=' && currRel.op !== '=') {
      return {
        status: 'invalid_step',
        validStep: false,
        progressed: false,
        errorCode: 'REL_TYPE_MISMATCH',
        message: 'Az előző sor egyenlet volt („=”), maradjon „=” jel.'
      };
    }
    if (prevRel.op !== '=' && currRel.op === '=') {
      return {
        status: 'invalid_step',
        validStep: false,
        progressed: false,
        errorCode: 'REL_TYPE_MISMATCH',
        message: 'Az előző sor egyenlőtlenség volt, ne alakítsd „=” jellé.'
      };
    }

    const eq = stepEquivalent(prevLineStr, currentLineStr);
    if (!eq) {
      const detected = detectErrorType(prevLineStr, currentLineStr);
      return {
        status: 'invalid_step',
        validStep: false,
        progressed: false,
        errorCode: detected ? detected.code : 'NOT_EQUIVALENT',
        message: (detected ? detected.message : 'Ez a lépés az előző sorhoz képest nem ekvivalens.')
      };
    }

    // Ekvivalens: megnézzük, egyszerűsödött-e (zárójelek és műveleti tagok száma)
    const prevLeftM = measureComplexity(prevRel.leftRaw);
    const prevRightM = measureComplexity(prevRel.rightRaw);
    const currLeftM = measureComplexity(currRel.leftRaw);
    const currRightM = measureComplexity(currRel.rightRaw);

    const prevScore = prevLeftM.score + prevRightM.score;
    const currScore = currLeftM.score + currRightM.score;
    const parensReduced = (currLeftM.parens + currRightM.parens) < (prevLeftM.parens + prevRightM.parens);
    const opsReduced = (currLeftM.ops + currRightM.ops) < (prevLeftM.ops + prevRightM.ops);

    if (!parensReduced && !opsReduced && currScore >= prevScore) {
      return {
        status: 'no_progress',
        validStep: true,
        progressed: false,
        errorCode: 'NO_PROGRESS',
        message: 'Ez helyes, de még lehet egyszerűsíteni.'
      };
    }

    return {
      status: 'ok',
      validStep: true,
      progressed: true,
      errorCode: null,
      message: 'Helyes lépés.'
    };
  }

  /* ===================== VÉGLEGES MEGOLDÁS & ALAPHALMAZ ===================== */
  function parseDomainValue(valStr) {
    const s = normalizeMathText(valStr).trim();
    if (!s) throw new SyntaxErrorMath('Üres érték', 'EMPTY_VAL');
    // Egész vagy tört vagy tizedes szám az alaphalmazhoz
    if (/^[+-]?\d+(?:[.,]\d+)?$/.test(s)) {
      return Q.fromDecimalString(s);
    }
    const fracMatch = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
    if (fracMatch) {
      return new Q(BigInt(fracMatch[1]), BigInt(fracMatch[2]));
    }
    throw new SyntaxErrorMath('Nem érvényes szám: „' + valStr + '”', 'BAD_NUMBER');
  }

  /**
   * Ellenőrzi, hogy az adott x érték eleme-e a megadott alaphalmaznak:
   * - domain: 'Z' | 'Q' | 'R' | tömb (pl. [-2, -1, 0, 1, 2] vagy ['1/3', '-1', '-1/3', '1'])
   */
  function isInDomain(xQ, domain) {
    if (!domain || domain === 'Q' || domain === 'R') return true;
    if (domain === 'Z') return xQ.isInt();
    if (Array.isArray(domain)) {
      for (let i = 0; i < domain.length; i++) {
        const item = domain[i];
        const qItem = (item instanceof Q) ? item : parseDomainValue(String(item));
        if (xQ.eq(qItem)) return true;
      }
      return false;
    }
    return true;
  }

  /**
   * Kiszűri a halmaz azon elemeit, amelyek valóban kielégítik a relációt
   * ÉS nem okoznak nullával osztást (értelmezési tartomány).
   */
  function solveOverFiniteSet(relationStr, candidates) {
    const rel = splitRelation(relationStr);
    const validSet = [];
    const excludedByDomain = [];
    const tested = [];

    for (let i = 0; i < candidates.length; i++) {
      const rawCand = candidates[i];
      const xQ = (rawCand instanceof Q) ? rawCand : parseDomainValue(String(rawCand));
      const ev = evalRelationAt(rel, xQ);
      if (!ev.defined) {
        excludedByDomain.push(xQ);
        tested.push({ x: xQ, defined: false, satisfied: false });
      } else {
        if (ev.truth) validSet.push(xQ);
        tested.push({ x: xQ, defined: true, satisfied: ev.truth });
      }
    }

    return {
      solutionSet: validSet,
      excludedByDomain: excludedByDomain,
      tested: tested
    };
  }

  /**
   * Ellenőrzi a tanuló végső megoldását egyenletre és adott alaphalmazra (pl. 'Z', 'Q', vagy tömb).
   * Támogatja a „nincs megoldás” / „nincs megoldás az alaphalmazon” / „azonosság” válaszokat és az „x = szám” alakot.
   */
  function checkFinalAnswer(taskExprStr, studentAnswerStr, domain) {
    const rel = splitRelation(taskExprStr);
    const normAns = normalizeMathText(studentAnswerStr).toLowerCase().replace(/\s+/g, ' ').trim();

    const noSolPhrases = [
      'nincs megoldas',
      'nincs megoldás',
      'nincs megoldas az alaphalmazon',
      'nincs megoldás az alaphalmazon',
      'üres halmaz',
      'ures halmaz',
      '∅'
    ];
    const identityPhrases = [
      'azonossag',
      'azonosság',
      'minden szam',
      'minden szám',
      'minden x'
    ];

    const isNoSolClaim = noSolPhrases.some(function (p) { return normAns.indexOf(p) >= 0; });
    const isIdentityClaim = identityPhrases.some(function (p) { return normAns.indexOf(p) >= 0; });

    const eqInfo = analyzeLinearEquation(rel);

    // Ha a feladat nevezőjében van x, behelyettesítéssel ellenőrizzük az x = érték alakot
    const xEqMatch = /^x\s*=\s*(.+)$/i.exec(normAns);
    if (xEqMatch) {
      let candQ;
      try {
        candQ = parseDomainValue(xEqMatch[1]);
      } catch (e) {
        return {
          correct: false,
          code: 'BAD_ANSWER_FORMAT',
          message: 'A gyököt „x = szám” alakban add meg (pl. x = -5,2 vagy x = 10/17).'
        };
      }

      if (!isInDomain(candQ, domain)) {
        return {
          correct: false,
          code: 'OUT_OF_DOMAIN',
          message: 'A kapott érték (' + candQ.toHuString() + ') nem eleme a megadott alaphalmaznak – ezért a helyes válasz: nincs megoldás az alaphalmazon.'
        };
      }

      const ev = evalRelationAt(rel, candQ);
      if (!ev.defined) {
        return {
          correct: false,
          code: 'DOMAIN_ERROR',
          message: 'Ez az érték kiesik az értelmezési tartományból (nullával osztás történne).'
        };
      }

      if (!ev.truth) {
        return {
          correct: false,
          code: 'WRONG_ROOT',
          message: 'Behelyettesítve (' + candQ.toHuString() + ') az egyenlet nem teljesül.'
        };
      }

      if (eqInfo.kind === 'unique' && !candQ.eq(eqInfo.root)) {
        return {
          correct: false,
          code: 'WRONG_ROOT',
          message: 'Az érték nem elégíti ki az eredeti egyenletet.'
        };
      }

      return {
        correct: true,
        code: 'OK_ROOT',
        root: candQ,
        message: 'Helyes megoldás: x = ' + candQ.toHuString() + '.'
      };
    }

    if (isNoSolClaim) {
      if (eqInfo.kind === 'contradiction') {
        return { correct: true, code: 'OK_NO_SOLUTION', message: 'Helyes: az egyenletnek nincs megoldása.' };
      }
      if (eqInfo.kind === 'unique') {
        if (!isInDomain(eqInfo.root, domain)) {
          return {
            correct: true,
            code: 'OK_NO_SOLUTION_IN_DOMAIN',
            message: 'Helyes: a gyök (' + eqInfo.root.toHuString() + ') nem eleme az alaphalmaznak, ezért nincs megoldás az alaphalmazon.'
          };
        }
        const ev = evalRelationAt(rel, eqInfo.root);
        if (!ev.defined) {
          return {
            correct: true,
            code: 'OK_NO_SOLUTION_DOMAIN',
            message: 'Helyes: a jelölt érték kiesik az értelmezési tartományból, így nincs megoldás.'
          };
        }
      }
      // Helye: ellenorzo.js -> checkFinalAnswer belsejében, az if (isNoSolClaim) blokkban, a FALSE_NO_SOLUTION return előtt
      if (eqInfo.kind === 'domain_restricted') {
        const hasVar = containsVar(rel.leftAST) || containsVar(rel.rightAST);
        if (hasVar) {
          return {
            correct: true,
            code: 'OK_NO_SOLUTION_DOMAIN',
            message: 'Helyes: az adott feltételek mellett nincs megoldás.'
          };
        }
      }
      return {
        correct: false,
        code: 'FALSE_NO_SOLUTION',
        message: 'Az egyenletnek van megoldása a megadott alaphalmazon.'
      };
    }

    if (isIdentityClaim) {
      if (eqInfo.kind === 'identity') {
        return { correct: true, code: 'OK_IDENTITY', message: 'Helyes: az egyenlet azonosság.' };
      }
      return {
        correct: false,
        code: 'FALSE_IDENTITY',
        message: 'Ez az egyenlet nem azonosság.'
      };
    }

    return {
      correct: false,
      code: 'UNRECOGNIZED_ANSWER',
      message: 'Add meg „x = érték” alakban, vagy írd be, hogy „nincs megoldás” / „azonosság”.'
    };
  }

  /* ===================== TELJES LEVEZETÉS ELEMZÉSE ===================== */
  function analyzeDerivation(taskExprStr, studentLines, finalAnswerStr, domain) {
    const lines = Array.isArray(studentLines) ? studentLines.filter(function (l) { return String(l || '').trim() !== ''; }) : [];
    const stepResults = [];
    let currentPrev = taskExprStr;

    for (let i = 0; i < lines.length; i++) {
      const res = checkStep(currentPrev, lines[i]);
      stepResults.push({
        index: i + 1,
        line: lines[i],
        check: res
      });
      if (res.validStep) {
        currentPrev = lines[i];
      }
    }

    const finalCheck = checkFinalAnswer(taskExprStr, finalAnswerStr || '', domain || 'Q');
    const allStepsOk = stepResults.every(function (s) { return s.check.validStep; });

    return {
      steps: stepResults,
      allStepsOk: allStepsOk,
      finalCheck: finalCheck,
      correct: allStepsOk && finalCheck.correct
    };
  }

  g.ELLENORZO = {
    Q: Q,
    SyntaxErrorMath: SyntaxErrorMath,
    normalizeMathText: normalizeMathText,
    checkBracketBalance: checkBracketBalance,
    parseExpression: parseExpression,
    evalAST: evalAST,
    hasVarInDenominator: hasVarInDenominator,
    measureComplexity: measureComplexity,
    splitRelation: splitRelation,
    analyzeLinearEquation: analyzeLinearEquation,
    equationsEquivalent: equationsEquivalent,
    stepEquivalent: stepEquivalent,
    compareBySamplePoints: compareBySamplePoints,
    generateBuggyVariants: generateBuggyVariants,
    detectErrorType: detectErrorType,
    checkStep: checkStep,
    isInDomain: isInDomain,
    solveOverFiniteSet: solveOverFiniteSet,
    checkFinalAnswer: checkFinalAnswer,
    analyzeDerivation: analyzeDerivation
  };
})(typeof window !== 'undefined' ? window : globalThis);