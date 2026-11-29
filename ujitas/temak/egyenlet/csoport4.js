/**
 * temak/egyenlet/csoport4.js – 4. csoport: soronkénti levezetéses egyenletmegoldó felület.
 * Rögzített fejléccel, gombsorral, 3 szintű visszajelzéssel, Tipp gombbal,
 * 3 hiba utáni lépésmutatással és lapon kívüli levezetésre figyelmeztetéssel.
 */
(function (g) {
  'use strict';

  function getMotor() {
    if (!g.ELLENORZO) throw new Error('Hiányzik az ELLENORZO modul (ellenorzo.js).');
    return g.ELLENORZO;
  }

  function formatKatex(expr) {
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
        g.katex.render(formatKatex(tex), el, { throwOnError: false });
        return;
      } catch (e) { /* visszaesés szövegre */ }
    }
    el.textContent = tex;
  }

  const KEYPAD_CHARS = ['x', '+', '-', '(', ')', '[', ']', ':', '·', '/', '=', '<', '>', '≤', '≥'];

  function createGroup4View(container, tasks, options) {
    const E = getMotor();
    const opts = options || {};
    const stateById = {};

    tasks.forEach(function (t) {
      stateById[t.azonosito] = {
        task: t,
        lines: [],
        history: [],
        consecutiveErrors: 0,
        errorTypes: [],
        hintsUsed: 0,
        solved: false,
        finalAnswer: '',
        startedAt: Date.now(),
        seconds: 0
      };
    });

    let activeId = tasks.length ? tasks[0].azonosito : null;
    let lastFocusedInput = null;
if (!document.getElementById('eq4-auto-style')) {
      const stEl = document.createElement('style');
      stEl.id = 'eq4-auto-style';
      stEl.textContent =
        '.eq4-sticky-header{position:sticky;top:0;z-index:100;background:#fff;border-bottom:2px solid #cbd5e1;padding:10px 12px;}' +
        '.eq4-header-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;}' +
        '.eq4-active-task-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-weight:700;margin-bottom:6px;}' +
        '.eq4-paper-notice{background:#fef9c3;border:1px solid #facc15;padding:6px 10px;border-radius:6px;margin-bottom:8px;font-size:13px;}' +
        '.eq4-keypad{display:flex;flex-wrap:wrap;gap:6px;}' +
        '.eq4-key{min-width:36px;min-height:36px;padding:4px 9px;font-size:15px;font-weight:600;cursor:pointer;}';
      document.head.appendChild(stEl);
    }    container.innerHTML =
      '<div class="eq4-wrap">' +
        '<header class="eq4-sticky-header" id="eq4-sticky-header">' +
          '<div class="eq4-header-top">' +
            '<button type="button" class="eq4-btn eq4-btn-ghost" id="eq4-back-btn">← Vissza / Befejezés</button>' +
            '<span class="eq4-domain-badge">Alaphalmaz: ℚ</span>' +
          '</div>' +
          '<div class="eq4-active-task-bar">' +
            '<span class="eq4-task-label" id="eq4-active-label"></span>' +
            '<div class="eq4-active-math" id="eq4-active-math"></div>' +
          '</div>' +
          '<div class="eq4-paper-notice">' +
            '💡 Ha füzetben/lapon is vezeted le a megoldást, a <strong>sorokat az oldalon is írd be</strong>, ne csak a végeredményt!' +
          '</div>' +
          '<div class="eq4-keypad" id="eq4-keypad" role="toolbar" aria-label="Matematikai gyorsbillentyűk"></div>' +
        '</header>' +
        '<div class="eq4-task-list" id="eq4-task-list"></div>' +
      '</div>';

    const stickyHeader = container.querySelector('#eq4-sticky-header');
    const backBtn = container.querySelector('#eq4-back-btn');
    const activeLabelEl = container.querySelector('#eq4-active-label');
    const activeMathEl = container.querySelector('#eq4-active-math');
    const keypadEl = container.querySelector('#eq4-keypad');
    const listEl = container.querySelector('#eq4-task-list');

    // Gombsor létrehozása
    KEYPAD_CHARS.forEach(function (ch) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'eq4-key';
      btn.textContent = ch;
      btn.addEventListener('click', function () {
        const target = lastFocusedInput || listEl.querySelector('.eq4-step-input');
        if (!target) return;
        const start = target.selectionStart != null ? target.selectionStart : target.value.length;
        const end = target.selectionEnd != null ? target.selectionEnd : target.value.length;
        const val = target.value;
        target.value = val.slice(0, start) + ch + val.slice(end);
        const nextPos = start + ch.length;
        target.focus();
        try { target.setSelectionRange(nextPos, nextPos); } catch (e) {}
        target.dispatchEvent(new Event('input', { bubbles: true }));
      });
      keypadEl.appendChild(btn);
    });

    function syncStickyHeader(st) {
      activeLabelEl.textContent = 'Aktív feladat (' + st.task.azonosito + '):';
      renderMath(activeMathEl, st.task.szoveg);
    }

    function setActiveTask(id) {
      activeId = id;
      if (stateById[id]) syncStickyHeader(stateById[id]);
    }

    // Vissza / Befejezés gomb: megerősítő modal lap
    backBtn.addEventListener('click', function () {
      openConfirmModal(
        'Befejezed a 4. csoportot?',
        'Ha most befejezed, lezárásra és elküldésre kerül az eddigi teljesítményed. Folytatod a munkát, vagy befejezed?',
        function onContinue() {},
        function onFinish() {
          Object.keys(stateById).forEach(function (k) {
            stateById[k].seconds = Math.round((Date.now() - stateById[k].startedAt) / 1000);
          });
          if (typeof opts.onFinishGroup === 'function') {
            opts.onFinishGroup(getSummary());
          }
        }
      );
    });

    function openConfirmModal(title, text, onContinue, onFinish) {
      const existing = document.getElementById('eq4-confirm-modal');
      if (existing) existing.remove();

      const ov = document.createElement('div');
      ov.id = 'eq4-confirm-modal';
      ov.className = 'eq4-modal-backdrop';
      ov.innerHTML =
        '<div class="eq4-modal-card" role="dialog" aria-modal="true">' +
          '<h3>' + escapeHtml(title) + '</h3>' +
          '<p>' + escapeHtml(text) + '</p>' +
          '<div class="eq4-modal-actions">' +
            '<button type="button" class="eq4-btn eq4-btn-secondary" id="eq4-m-cont">Folytatom</button>' +
            '<button type="button" class="eq4-btn eq4-btn-primary" id="eq4-m-fin">Befejezés és küldés</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
      ov.querySelector('#eq4-m-cont').addEventListener('click', function () {
        ov.remove();
        if (onContinue) onContinue();
      });
      ov.querySelector('#eq4-m-fin').addEventListener('click', function () {
        ov.remove();
        if (onFinish) onFinish();
      });
    }

    function escapeHtml(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    // Feladatok egymás alatt
    tasks.forEach(function (task) {
      const st = stateById[task.azonosito];
      const card = document.createElement('section');
      card.className = 'eq4-card';
      card.dataset.taskId = task.azonosito;

      card.innerHTML =
        '<div class="eq4-card-head">' +
          '<span class="eq4-badge">' + escapeHtml(task.azonosito) + ')</span>' +
          '<span class="eq4-card-math" id="math-' + task.azonosito + '"></span>' +
          '<span class="eq4-status-pill" id="status-' + task.azonosito + '">Folyamatban</span>' +
        '</div>' +
        '<div class="eq4-steps-container" id="steps-' + task.azonosito + '"></div>' +
        '<div class="eq4-feedback" id="fb-' + task.azonosito + '" aria-live="polite"></div>' +
        '<div class="eq4-rescue" id="rescue-' + task.azonosito + '" hidden></div>' +
        '<div class="eq4-hint-box" id="hint-' + task.azonosito + '" hidden></div>' +
        '<div class="eq4-card-footer">' +
          '<button type="button" class="eq4-btn eq4-btn-hint" id="hint-btn-' + task.azonosito + '">💡 Tipp</button>' +
          '<span class="eq4-hint-counter" id="hint-cnt-' + task.azonosito + '">Tippek: 0</span>' +
        '</div>';

      listEl.appendChild(card);
      renderMath(card.querySelector('#math-' + task.azonosito), task.szoveg);

      card.addEventListener('focusin', function () {
        setActiveTask(task.azonosito);
      });
      card.addEventListener('click', function () {
        setActiveTask(task.azonosito);
      });

      const stepsBox = card.querySelector('#steps-' + task.azonosito);
      const fbBox = card.querySelector('#fb-' + task.azonosito);
      const rescueBox = card.querySelector('#rescue-' + task.azonosito);
      const hintBox = card.querySelector('#hint-' + task.azonosito);
      const hintBtn = card.querySelector('#hint-btn-' + task.azonosito);
      const hintCnt = card.querySelector('#hint-cnt-' + task.azonosito);
      const statusPill = card.querySelector('#status-' + task.azonosito);

// Helye: csoport4.js -> hintBtn kattintáskezelőjének helyére
      hintBtn.addEventListener('click', function () {
        const currentExpr = st.lines.length ? st.lines[st.lines.length - 1] : task.szoveg;
        const hasParens = /[()\[\]{}]/.test(currentExpr);
        const hints = Array.isArray(task.tippek) ? task.tippek : [];
        let chosenHint = '';

        if (hasParens && hints.length > 0) {
          chosenHint = hints[0];
        } else if (!hasParens) {
          const sides = currentExpr.split('=');
          const leftSide = sides[0] || '';
          const rightSide = sides[1] || '';
          const manyTerms = (leftSide.match(/[+-]/g) || []).length >= 2 || (rightSide.match(/[+-]/g) || []).length >= 2;
          if (manyTerms) {
            chosenHint = 'Vond össze az egynemű tagokat (az x-eseket egymással, a számokat egymással) mindkét oldalon!';
          } else if (/x/i.test(leftSide) && /x/i.test(rightSide)) {
            chosenHint = 'Rendezd az x-es tagokat az egyik oldalra, a számokat pedig a másik oldalra (áthozáskor válts előjelet)!';
          } else {
            chosenHint = 'Oszd el mindkét oldalt az x előtti számmal (vagy ha kiesett az x, nézd meg, igaz-e az állítás)!';
          }
        } else {
          chosenHint = hints[Math.min(st.hintsUsed, hints.length - 1)] || 'Vond össze az azonos tagokat!';
        }

        st.hintsUsed++;
        hintCnt.textContent = 'Tippek: ' + st.hintsUsed;
        hintBox.hidden = false;
        hintBox.textContent = 'Tipp: ' + chosenHint;
      });
      function appendNextInputRow(stepIndex) {
        const row = document.createElement('div');
        row.className = 'eq4-step-row';
        row.innerHTML =
          '<span class="eq4-step-num">' + (stepIndex + 1) + '. sor:</span>' +
          '<input type="text" class="eq4-step-input" placeholder="pl. 10 - 5x = 12x vagy x = 10/17" autocomplete="off" />' +
          '<button type="button" class="eq4-btn eq4-btn-check">Ellenőrzés</button>';

        const input = row.querySelector('.eq4-step-input');
        const checkBtn = row.querySelector('.eq4-btn-check');

        input.addEventListener('focus', function () {
          lastFocusedInput = input;
          setActiveTask(task.azonosito);
        });

        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            checkBtn.click();
          }
        });

        checkBtn.addEventListener('click', function () {
          const lineVal = input.value.trim();
          if (!lineVal) {
            setFeedback('neutral', 'Írj be egy lépést az ellenőrzéshez.');
            return;
          }

          const prevLine = st.lines.length ? st.lines[st.lines.length - 1] : task.szoveg;
          const res = E.checkStep(prevLine, lineVal);

// Helye: csoport4.js -> checkBtn kattintáskezelőjében a res = E.checkStep(...) utáni rész
          // Szintaktikai hiba nem számít hibás lépésnek
          if (res.status === 'syntax_error') {
            setFeedback('syntax', 'Formai hiba: ' + res.message);
            return;
          }

          st.seconds = Math.round((Date.now() - st.startedAt) / 1000);

          if (!res.validStep) {
            st.consecutiveErrors++;
            st.errorTypes.push(res.errorCode || 'NOT_EQUIVALENT');
            st.history.push({ line: lineVal, status: 'invalid', errorCode: res.errorCode, message: res.message });
            setFeedback('error', 'A(z) ' + (stepIndex + 1) + '. sorban még van egy kis hiba: ' + res.message);

            if (st.consecutiveErrors >= 3 && task.kovetkezoLepes) {
              rescueBox.hidden = false;
              rescueBox.innerHTML = '<strong>Segítség (3 egymást követő hiba után):</strong> A következő helyes lépés lehet: <code>' + escapeHtml(task.kovetkezoLepes) + '</code>';
            }
            return;
          }

          // Csak a helyes sor kerül be az elfogadott lépések közé
          st.lines.push(lineVal);
          st.consecutiveErrors = 0;
          rescueBox.hidden = true;
          st.history.push({ line: lineVal, status: res.status, message: res.message });          input.disabled = true;
          checkBtn.disabled = true;

          // Megvizsgáljuk, kész-e a levezetés (x = szám vagy „nincs megoldás” vagy „azonosság”)
          const finalCheck = E.checkFinalAnswer(task.szoveg, lineVal, task.alaphalmaz || 'Q');
          if (finalCheck.correct) {
            st.solved = true;
            st.finalAnswer = lineVal;
            statusPill.textContent = 'Megoldva ✔';
            statusPill.classList.add('is-solved');
            setFeedback('ok', 'Kész! ' + finalCheck.message);
          } else {
            appendNextInputRow(st.lines.length);
            const nextInput = stepsBox.querySelector('.eq4-step-row:last-child .eq4-step-input');
            if (nextInput) {
              lastFocusedInput = nextInput;
              nextInput.focus();
            }
          }
        });

        stepsBox.appendChild(row);
      }

      function setFeedback(kind, text) {
        fbBox.className = 'eq4-feedback is-' + kind;
        fbBox.textContent = text;
      }

      appendNextInputRow(0);
    });

    if (tasks.length) syncStickyHeader(stateById[tasks[0].azonosito]);

    function getSummary() {
      const items = tasks.map(function (t) {
        const s = stateById[t.azonosito];
        return {
          id: t.azonosito,
          expression: t.szoveg,
          correct: s.solved,
          finalAnswer: s.finalAnswer,
          seconds: s.seconds,
          hintsUsed: s.hintsUsed,
          errorTypes: s.errorTypes,
          studentLines: s.lines
        };
      });
      const score = items.filter(function (x) { return x.correct; }).length;
      return {
        group: 4,
        score: score,
        total: items.length,
        items: items
      };
    }

    return {
      getSummary: getSummary,
      stickyHeader: stickyHeader
    };
  }

  g.EGYENLET_CSOPORT4 = {
    createGroup4View: createGroup4View
  };
})(typeof window !== 'undefined' ? window : globalThis);