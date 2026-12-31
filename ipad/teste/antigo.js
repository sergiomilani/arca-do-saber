(function () {
  /* toque -> pointer events (o Safari do iOS 12 não tem) */
  /* o dedo rola a lista em que está; na cena do Gibi e fora de listas, a página fica parada */
  var rola = function (el) { if (!document.documentElement.classList.contains('cheia')) return true; if (el.closest && el.closest('#scene')) return false;
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentNode) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return true; if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true; } return false; };
  if (!window.PointerEvent || /[?&]toque=1\b/.test(location.search)) {
    var manda = function (tipo, t, alvo) { var e = new MouseEvent(tipo, { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY, screenX: t.screenX, screenY: t.screenY, button: 0, buttons: tipo === 'pointerup' ? 0 : 1 });
      Object.defineProperty(e, 'pointerId', { value: t.identifier + 2 }); Object.defineProperty(e, 'pointerType', { value: 'touch' }); Object.defineProperty(e, 'isPrimary', { value: true }); return !alvo.dispatchEvent(e); };
    var novo = /(piupiu|caravana|engenhoca)\.html$/.test(location.pathname), dedo = {};
    /* nos jogos de arrastar: dentro de uma lista, o dedo no sentido da lista rola; no outro sentido, arrasta (é o que touch-action faz nos aparelhos novos) */
    var eixo = function (el) { if (el.closest && el.closest('#stage, .drag, [data-drag]')) return ''; for (; el && el.nodeType === 1 && el !== document.body; el = el.parentNode) { var c = getComputedStyle(el); if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(c.overflowY)) return 'y'; if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(c.overflowX)) return 'x'; } return ''; };
    /* Programar: o Blockly antigo já entende o toque; aqui só avisamos as partes nossas, sem segurar nada */
    if (/\/blockly\//.test(location.pathname)) [['touchstart', 'pointerdown'], ['touchmove', 'pointermove'], ['touchend', 'pointerup'], ['touchcancel', 'pointercancel']].forEach(function (p) {
      document.addEventListener(p[0], function (e) { for (var i = 0; i < e.changedTouches.length; i++) if (manda(p[1], e.changedTouches[i], e.changedTouches[i].target) && e.cancelable) e.preventDefault(); }, { capture: true, passive: false }); });
    else if (novo) [['touchstart', 'pointerdown'], ['touchmove', 'pointermove'], ['touchend', 'pointerup'], ['touchcancel', 'pointercancel']].forEach(function (p) {
      document.addEventListener(p[0], function (e) { for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i], d = dedo[t.identifier];
        if (p[0] === 'touchstart') { dedo[t.identifier] = { x: t.clientX, y: t.clientY, m: '' }; if (manda(p[1], t, t.target) && e.touches.length > 1) e.preventDefault(); continue; }
        if (p[0] === 'touchmove' && d) { if (!d.m) { var ex = eixo(t.target), v = Math.abs(t.clientY - d.y) >= Math.abs(t.clientX - d.x) ? 'y' : 'x'; d.m = ex && ex === v ? 'rola' : 'arrasta'; if (d.m === 'rola') manda('pointercancel', t, t.target); }
          if (d.m === 'rola') continue; if (e.cancelable) e.preventDefault(); manda(p[1], t, t.target); continue; }
        if (!d || d.m !== 'rola') manda(p[1], t, t.target); delete dedo[t.identifier]; } }, { capture: true, passive: false }); });
    else [['touchstart', 'pointerdown'], ['touchmove', 'pointermove'], ['touchend', 'pointerup'], ['touchcancel', 'pointercancel']].forEach(function (p) {
      document.addEventListener(p[0], function (e) { for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; if (manda(p[1], t, t.target) && p[0] === 'touchmove') e.preventDefault(); } if (p[0] === 'touchmove' && !rola(e.target)) e.preventDefault(); }, { capture: true, passive: false }); });
  }
  /* o jogo 3D escreve el.onpointerdown = f, que o iOS 12 não conhece */
  if (!('onpointerdown' in HTMLElement.prototype)) ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { var k = '__on' + n;
    Object.defineProperty(HTMLElement.prototype, 'on' + n, { configurable: true, get: function () { return this[k] || null; }, set: function (f) { if (!this[k + 'h']) { this[k + 'h'] = 1; this.addEventListener(n, function (e) { if (this[k]) this[k](e); }); } this[k] = f; } }); });
  if (!Element.prototype.setPointerCapture) Element.prototype.setPointerCapture = function () {};
  /* o iOS 12 não conhece { block, inline } e alinhava pelo topo, empurrando a página inteira: aqui só a lista em volta rola */
  Element.prototype.scrollIntoView = function (o) { var e = this, r = e.getBoundingClientRect(), y = o && o.block || (o === false ? 'end' : 'start'), x = o && o.inline || 'nearest', p = e.parentNode;
    var conta = function (m, ini, fim, a, b) { return m === 'center' ? (ini + fim) / 2 - (a + b) / 2 : m === 'start' ? ini - a : m === 'end' ? fim - b : ini < a ? ini - a : fim > b ? fim - b : 0; };
    for (; p && p.nodeType === 1 && p !== document.body && p !== document.documentElement; p = p.parentNode) { var c = getComputedStyle(p), q = p.getBoundingClientRect(), v = /auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1, h = /auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1;
      if (v) p.scrollTop += conta(y, r.top, r.bottom, q.top, q.bottom); if (h) p.scrollLeft += conta(x, r.left, r.right, q.left, q.right); if (v || h) return; }
    if (!document.documentElement.classList.contains('cheia') && !/\/blockly\//.test(location.pathname)) scrollBy(0, conta(y, r.top, r.bottom, 0, innerHeight)); };
  if (typeof globalThis === 'undefined') window.globalThis = window;
  if (!Array.prototype.flatMap) Array.prototype.flatMap = function (f, a) { return Array.prototype.concat.apply([], this.map(f, a)); };
  if (!Object.fromEntries) Object.fromEntries = function (l) { var o = {}; Array.from(l).forEach(function (x) { o[x[0]] = x[1]; }); return o; };
  /* no iOS 12 o som só começa dentro de um toque */
  var A = window.AudioContext || window.webkitAudioContext, L = [];
  if (A) { var W = function () { var c = new A(); L.push(c); return c; }; W.prototype = A.prototype; window.AudioContext = window.webkitAudioContext = W; }
  var acorda = function () { L.forEach(function (c) { if (c.state !== 'running' && c.state !== 'closed') try { c.resume(); } catch (e) {} }); };
  ['touchend', 'click'].forEach(function (n) { addEventListener(n, acorda, true); });
  /* no ícone da tela de início, link comum abriria a barra do Safari: troca de página por aqui (roda por último, respeita quem já cancelou) */
  window.addEventListener('click', function (e) { var a = !e.defaultPrevented && e.target.closest && e.target.closest('a[href]'); if (!a || a.target || a.origin !== location.origin || !/\.html$/.test(a.pathname)) return; e.preventDefault(); location.href = a.href; });
  /* altura do que aparece de verdade, com ou sem a barra do Safari */
  var alt = function () { var d = document.documentElement; if (d.classList.contains('cheia')) d.style.height = innerHeight + 'px'; scrollTo(0, d.classList.contains('cheia') ? 0 : pageYOffset); };
  if (!/((index|pais)\.html|\/)$|\/blockly\//.test(location.pathname)) document.documentElement.classList.add('cheia');
  addEventListener('resize', alt); addEventListener('load', alt); alt();
  /* :has() vira classe */
  var TEM = window.__TEM || [], roda = 0, ve = function () { roda = 0; TEM.forEach(function (x) { [].forEach.call(document.querySelectorAll(x[0]), function (e) { var s = x[1].charAt(0) === '+' ? !!(e.nextElementSibling && e.nextElementSibling.matches(x[1].slice(1).trim())) : !!e.querySelector((x[1].charAt(0) === '>' ? ':scope ' : '') + x[1]); if (e.classList.contains(x[2]) !== s) e.classList.toggle(x[2], s); }); }); };
  document.addEventListener('DOMContentLoaded', function () { ve(); new MutationObserver(function () { if (!roda) { roda = 1; Promise.resolve().then(ve); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] }); });
})();
