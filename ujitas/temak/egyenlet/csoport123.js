/**
 * temak/egyenlet/csoport123.js – 1., 2. és 3. csoport felülete.
 * Függőség: window.ELLENORZO (ellenorzo.js).
 */
(function (g) {
  'use strict';

  function getMotor() {
    if (!g.ELLENORZO) throw new Error('Hiányzik az ELLENORZO modul (ellenorzo.js).');
    return g.ELLENORZO;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toTex(expr) {
    return String(expr || '')
      .replace(/·/g, ' \\cdot ')
      .replace(/\*/g, ' \\cdot ')
      .replace(/:/g, ' : ')
      .replace(/≤/g, ' \\le ')
      .replace(/≥/g, ' \\ge ');
  }

  function renderMath(el, tex) {
    if (!el) return;
    if (g.katex && typeof g.katex.render === 'function') {
      try {
        g.katex.render(toTex(tex), el, { throwOnError: false });
        return;
      } catch (e) {}
    }
    el.textContent = tex;
  }

  function ensureStyles() {
    if (document.getElementById('eq123-style')) return;
    const st = document.createElement('style');
    st.id = 'eq123-style';
    st.textContent =
      '.eq123-wrap{max-width:820px;margin:0 auto;font-family:system-ui,-apple-system,sans-serif;color:#1e293b;padding-bottom:48px}' +
      '.eq123-sticky{position:sticky;top:0;z-index:100;background:#fff;border-bottom:2px solid #cbd5e1;padding:10px 12px;box-shadow:0 2px 8px rgba(0,0,0,.06)}' +
      '.eq123-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}' +
      '.eq123-active{font-weight:700;display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
      '.eq123-card{background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:14px;margin-top:16px}' +
      '.eq123-head{display:flex;align-items:center;gap:10px;font-weight:700;margin-bottom:10px}' +
      '.eq123-badge{background:#0f172a;color:#fff;padding:2px 8px;border-radius:6px;font-size:13px}' +
      '.eq123-domain{font-size:13px;color:#475569;margin-bottom:8px}' +
      '.eq123-checks{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}' +
      '.eq123-chk{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid #94a3b8;border-radius:8px;background:#f8fafc;cursor:pointer;min-height:36px}' +
      '.eq123-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}' +
      '.eq123-inp{flex:1;min-width:170px;padding:8px 10px;font-size:16px;border:1px solid #94a3b8;border-radius:6px}' +
      '.eq123-btn{padding:8px 12px;font-size:14px;font-weight:600;border:1px solid #94a3b8;border-radius:6px;background:#f1f5f9;cursor:pointer;min-height:38px}' +
      '.eq123-btn-pri{background:#0284c7;color:#fff;border-color:#0284c7}' +
      '.eq123-btn-ok{background:#15803d;color:#fff;border-color:#15803d}' +
      '.eq123-fb{margin-top:8px;font-size:14px;font-weight:600}' +
      '.eq123-fb.ok{color:#15803d}.eq123-fb.bad{color:#b91c1c}.eq123-fb.info{color:#0369a1}' +
      '.eq123-eval-bar{margin-top:20px;text-align:right}' +
      '.eq123-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;z-index:220;padding:16px}' +
      '.eq123-modal{background:#fff;border-radius:10px;padding:18px;max-width:440px;width:100%;box-shadow:0 12px 30px rgba(0,0,0,.22)}' +
      '.eq123-modal-act{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:14px}';
    document.head.appendChild(st);
  }

  function createGroup123View(container, groupNumber, tasks, options) {
    ensureStyles();
    const E = getMotor();
    const opts = options || {};
    const stateById = {};

    tasks.forEach(function (t) {
      stateById[t.azonosito] = {
        task: t,
        solved: false,
        answerText: '',
        steps: [],
        errorTypes: [],
        hintsUsed: 0,
        startedAt: Date.now(),
        seconds: 0
      };
    });

    const isSetGroup = (groupNumber === 1 || groupNumber === 2);
    const identityLabel = (groupNumber === 2) ? 'Azonos egyenlőtlenség' : 'Azonosság';

    container.innerHTML =
      '<div class="eq123-wrap">' +
        '<header class="eq123-sticky">' +
          '<div class="eq123-top">' +
            '<button type="button" class="eq123-btn" id="eq123-back">← Vissza / Befejezés</button>' +
            '<span>' + esc(groupNumber + '. csoport') + '</span>' +
          '</div>' +
          '<div class="eq123-active">' +
            '<span>Feladat:</span>' +
            '<span id="eq123-act-math"></span>' +
          '</div>' +
        '</header>' +
        '<div id="eq123-list"></div>' +
        '<div class="eq123-eval-bar">' +
          '<button type="button" class="eq123-btn eq123-btn-ok" id="eq123-eval-btn">Értékelés</button>' +
        '</div>' +
      '</div>';

    const actMathEl = container.querySelector('#eq123-act-math');
    const listEl = container.querySelector('#eq123-list');
    const backBtn = container.querySelector('#eq123-back');
    const evalBtn = container.querySelector('#eq123-eval-btn');

    function setActive(task) {
      renderMath(actMathEl, task.szoveg);
    }

    function openModal(title, bodyHtml, buttons) {
      const old = document.getElementById('eq123-modal-ov');
      if (old) old.remove();
      const ov = document.createElement('div');
      ov.id = 'eq123-modal-ov';
      ov.className = 'eq123-ov';
      ov.innerHTML =
        '<div class="eq123-modal" role="dialog" aria-modal="true">' +
          '<h3 style="margin:0 0 8px">' + esc(title) + '</h3>' +
          '<div>' + bodyHtml + '</div>' +
          '<div class="eq123-modal-act" id="eq123-m-btns"></div>' +
        '</div>';
      const btnWrap = ov.querySelector('#eq123-m-btns');
      buttons.forEach(function (b) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'eq123-btn ' + (b.cls || '');
        el.textContent = b.label;
        el.addEventListener('click', function () {
          ov.remove();
          if (b.onClick) b.onClick();
        });
        btnWrap.appendChild(el);
      });
      document.body.appendChild(ov);
    }

    function getSummary() {
      const items = tasks.map(function (t) {
        const s = stateById[t.azonosito];
        return {
          id: t.azonosito,
          expression: t.szoveg,
          correct: s.solved,
          finalAnswer: s.answerText,
          seconds: s.seconds,
          hintsUsed: s.hintsUsed,
          errorTypes: s.errorTypes,
          studentLines: s.steps
        };
      });
      const score = items.filter(function (x) { return x.correct; }).length;
      return { group: groupNumber, score: score, total: items.length, items: items };
    }

    function finishNow() {
      Object.keys(stateById).forEach(function (k) {
        stateById[k].seconds = Math.round((Date.now() - stateById[k].startedAt) / 1000);
      });
      const sum = getSummary();
      if (typeof opts.onFinishGroup === 'function') opts.onFinishGroup(sum);
      openModal(
        groupNumber + '. csoport értékelése',
        '<p>Elért pontszám: <strong>' + sum.score + ' / ' + sum.total + '</strong></p>',
        [
          { label: 'Vissza a feladatokhoz', cls: '', onClick: function () {} },
          {
            label: 'Vissza a feladatválasztó lapra',
            cls: 'eq123-btn-pri',
            onClick: function () {
              if (typeof opts.onReturnToSelector === 'function') opts.onReturnToSelector(sum);
            }
          }
        ]
      );
    }

    backBtn.addEventListener('click', function () {
      openModal(
        'Befejezed a csoportot?',
        '<p>Ha befejezed, lezárásra és elküldésre kerül az addigi teljesítményed. Folytatod vagy befejezed?</p>',
        [
          { label: 'Folytatom', cls: '' },
          { label: 'Befejezés és küldés', cls: 'eq123-btn-pri', onClick: finishNow }
        ]
      );
    });

    evalBtn.addEventListener('click', function () {
      openModal(
        'Értékelés és lezárás',
        '<p>Az értékeléssel lezárásra és küldésre kerül a teljesítményed a ' + esc(groupNumber) + '. csoportban. Biztosan értékeled most?</p>',
        [
          { label: 'Folytatom', cls: '' },
          { label: 'Értékelés', cls: 'eq123-btn-ok', onClick: finishNow }
        ]
      );
    });

    tasks.forEach(function (task) {
      const st = stateById[task.azonosito];
      const card = document.createElement('section');
      card.className = 'eq123-card';
      card.addEventListener('click', function () { setActive(task); });
      card.addEventListener('focusin', function () { setActive(task); });

      let bodyHtml = '<div class="eq123-domain">Alaphalmaz: ' + esc(task.alaphalmazCimke || task.alaphalmaz || 'ℤ') + '</div>';

      if (isSetGroup && Array.isArray(task.alaphalmaz)) {
        bodyHtml += '<div class="eq123-checks" id="chks-' + task.azonosito + '">';
        task.alaphalmaz.forEach(function (elem) {
          bodyHtml +=
            '<label class="eq123-chk">' +
              '<input type="checkbox" value="' + esc(elem) + '" />' +
              '<span>' + esc(elem) + '</span>' +
            '</label>';
        });
        bodyHtml += '</div>';
        bodyHtml +=
          '<label class="eq123-chk" style="margin-top:6px">' +
            '<input type="checkbox" id="idchk-' + task.azonosito + '" />' +
            '<span>' + esc(identityLabel) + '</span>' +
          '</label>';
        bodyHtml +=
          '<div class="eq123-row">' +
            '<button type="button" class="eq123-btn eq123-btn-pri" id="chkbtn-' + task.azonosito + '">Ellenőrzés</button>' +
            '<button type="button" class="eq123-btn" id="hint-' + task.azonosito + '">Tipp</button>' +
          '</div>';
} else {
        bodyHtml +=
          '<div class="eq123-row">' +
            '<input type="text" inputmode="numeric" class="eq123-inp" id="ans-' + task.azonosito + '" placeholder="pl. x = -3" autocomplete="off" />' +
            '<button type="button" class="eq123-btn eq123-sign-btn" data-target="ans-' + task.azonosito + '" data-sign="+">+</button>' +
            '<button type="button" class="eq123-btn eq123-sign-btn" data-target="ans-' + task.azonosito + '" data-sign="-">-</button>' +
            '<button type="button" class="eq123-btn eq123-sign-btn" data-target="ans-' + task.azonosito + '" data-sign=":">:</button>' +
            '<button type="button" class="eq123-btn eq123-sign-btn" data-target="ans-' + task.azonosito + '" data-sign="/">/</button>' +
            '<label class="eq123-chk">' +
              '<input type="checkbox" id="nosol-' + task.azonosito + '" />' +
              '<span>Nincs megoldás</span>' +
            '</label>' +
            '<button type="button" class="eq123-btn eq123-btn-pri" id="chkbtn-' + task.azonosito + '">Ellenőrzés</button>' +
            '<button type="button" class="eq123-btn" id="hint-' + task.azonosito + '">Tipp</button>' +
          '</div>' +
          '<div class="eq123-row">' +
            '<input type="text" inputmode="numeric" class="eq123-inp" id="step-' + task.azonosito + '" placeholder="Rövid levezetés (opcionális)" autocomplete="off" />' +
          '</div>';
      }
      bodyHtml += '<div class="eq123-fb" id="fb-' + task.azonosito + '"></div>';

      card.innerHTML =
        '<div class="eq123-head">' +
          '<span class="eq123-badge">' + esc(task.azonosito) + ')</span>' +
          '<span id="m-' + task.azonosito + '"></span>' +
        '</div>' + bodyHtml;

      listEl.appendChild(card);
      renderMath(card.querySelector('#m-' + task.azonosito), task.szoveg);

      const fb = card.querySelector('#fb-' + task.azonosito);
      const chkBtn = card.querySelector('#chkbtn-' + task.azonosito);
      const hintBtn = card.querySelector('#hint-' + task.azonosito);

      hintBtn.addEventListener('click', function () {
        const hList = Array.isArray(task.tippek) && task.tippek.length ? task.tippek : ['Helyettesíts be és figyelj az előjelekre!'];
        const msg = hList[Math.min(st.hintsUsed, hList.length - 1)];
        st.hintsUsed++;
        fb.className = 'eq123-fb info';
        fb.textContent = 'Tipp: ' + msg;
      });
card.querySelectorAll('.eq123-sign-btn').forEach(function (sBtn) {
        sBtn.addEventListener('click', function () {
          const inp = card.querySelector('#' + sBtn.dataset.target);
          if (!inp) return;
          const sign = sBtn.dataset.sign;
          const start = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
          const end = inp.selectionEnd != null ? inp.selectionEnd : inp.value.length;
          inp.value = inp.value.slice(0, start) + sign + inp.value.slice(end);
          inp.focus();
          try { inp.setSelectionRange(start + 1, start + 1); } catch (e) {}
        });
      });      chkBtn.addEventListener('click', function () {
        st.seconds = Math.round((Date.now() - st.startedAt) / 1000);
        if (isSetGroup && Array.isArray(task.alaphalmaz)) {
          const picked = Array.from(card.querySelectorAll('#chks-' + task.azonosito + ' input[type="checkbox"]:checked'))
            .map(function (cb) { return cb.value; });
          const idChecked = !!card.querySelector('#idchk-' + task.azonosito).checked;
          const solvedSet = E.solveOverFiniteSet(task.szoveg, task.alaphalmaz);
          const expected = solvedSet.solutionSet.map(function (q) { return q.toString(); });
          const expectedId = !!task.azonossag;

          const sameSet = picked.length === expected.length &&
            picked.every(function (v) {
              try {
                const qv = E.Q.fromDecimalString(v);
                return expected.some(function (ev) { return qv.eq(E.Q.fromDecimalString(ev)); });
              } catch (e) {
                return expected.indexOf(v) >= 0;
              }
            });

          st.answerText = (picked.length ? '{' + picked.join('; ') + '}' : '∅') + (idChecked ? ' (' + identityLabel + ')' : '');
          if (sameSet && idChecked === expectedId) {
            st.solved = true;
            fb.className = 'eq123-fb ok';
            fb.textContent = 'Helyes megoldás!';
          } else {
            st.solved = false;
            st.errorTypes.push('HALMAZ_HIBA');
            fb.className = 'eq123-fb bad';
            fb.textContent = 'Még nem pontos – ellenőrizd a behelyettesítéseket és a(z) ' + identityLabel.toLowerCase() + ' jelölését.';
          }
        } else {
          const ansInp = card.querySelector('#ans-' + task.azonosito);
          const noSolCb = card.querySelector('#nosol-' + task.azonosito);
          const stepInp = card.querySelector('#step-' + task.azonosito);
          const rawAns = noSolCb.checked ? 'nincs megoldás az alaphalmazon' : ansInp.value.trim();

          if (stepInp && stepInp.value.trim()) {
            st.steps = [stepInp.value.trim()];
          }

          let res;
          try {
            res = E.checkFinalAnswer(task.szoveg, rawAns, task.alaphalmaz || 'Z');
          } catch (err) {
            fb.className = 'eq123-fb bad';
            fb.textContent = err.message || 'Érvénytelen beírás.';
            return;
          }

          st.answerText = rawAns;
          if (res.correct) {
            st.solved = true;
            fb.className = 'eq123-fb ok';
            fb.textContent = res.message || 'Helyes megoldás!';
          } else {
            st.solved = false;
            st.errorTypes.push(res.code || 'ROSSZ_VALASZ');
            fb.className = 'eq123-fb bad';
            fb.textContent = res.message || 'Nem ez a helyes válasz.';
          }
        }
      });
    });

    if (tasks.length) setActive(tasks[0]);

    return { getSummary: getSummary };
  }

  g.EGYENLET_CSOPORT123 = {
    createGroup123View: createGroup123View
  };
})(typeof window !== 'undefined' ? window : globalThis);