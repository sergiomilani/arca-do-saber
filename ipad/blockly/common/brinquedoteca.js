/* Ajustes da Brinquedoteca para o Blockly Games */
(function () {
  var jogo = (/(\w+)\.html$/.exec(location.pathname) || [])[1] || 'index';
  var MUTE = /[?&]mute=1\b/.test(location.search); try { if (MUTE) sessionStorage.bqMudo = 1; else MUTE = !!sessionStorage.bqMudo; } catch (e) {}
  /* bqLS: parece o localStorage, mas guarda na ficha da criança escolhida no menu (programar.v1). Sem jogador, usa o localStorage mesmo. */
  var cru = null, base = null, ler = function () { var t = localStorage.getItem('programar.v1'); if (t !== cru || !base) { cru = t; try { base = JSON.parse(t || 'null'); } catch (e) { base = null; } } return base; };
  var ficha = function () { var id = window.Familia && Familia.aqui, d = id && ler(); return d && d.profiles ? d.profiles.filter(function (q) { return q && String(q.id) === id; })[0] : null; };
  var salva = function () { var t = JSON.stringify(base); localStorage.setItem('programar.v1', t); cru = t; }, tem = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
  var LS = {
    getItem: function (k) { var q = ficha(); return q ? tem(q.arq, k) ? q.arq[k] : null : localStorage.getItem(k); },
    setItem: function (k, v) { var q = ficha(); if (!q) return localStorage.setItem(k, v); q.arq = q.arq || {}; q.arq[k] = String(v); if (!/^bq-/.test(k)) { q.prog = q.prog || {}; q.prog[k] = 1; } salva(); },
    /* a marca de fase vencida (prog) fica: a tela tira e devolve o programa salvo só para mostrar o começo da fase */
    removeItem: function (k) { var q = ficha(); if (!q) return localStorage.removeItem(k); if (tem(q.arq, k)) { delete q.arq[k]; salva(); } } };
  window.bqLS = new Proxy(LS, { get: function (o, k) { if (o[k]) return o[k]; var v = LS.getItem(k); return v === null ? undefined : v; }, set: function (o, k, v) { LS.setItem(k, v); return true; }, deleteProperty: function (o, k) { LS.removeItem(k); return true; } });
  if (MUTE) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { var Q = function () { var c = new AC(), g = c.createGain(); g.gain.value = 0; g.connect(c.destination); Object.defineProperty(c, 'destination', { get: function () { return g; } }); return c; };
      Q.prototype = AC.prototype; window.AudioContext = Q; if (window.webkitAudioContext) window.webkitAudioContext = Q; }
    if (window.HTMLMediaElement) HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  }
  /* recorte do iPhone: a página vai até a borda e o conteúdo fica dentro da área segura */
  var vp = document.querySelector('meta[name=viewport]'); if (vp && !/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover';
  var SG = { l: 0, r: 0 }, medeSG = function () { if (!document.body) return; var i = document.createElement('i'); i.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)'; document.body.appendChild(i); var c = getComputedStyle(i); SG.l = parseFloat(c.paddingLeft) || 0; SG.r = parseFloat(c.paddingRight) || 0; i.remove(); };
  if (!/\/(index\.html)?$/.test(location.pathname)) { var IW = Object.getOwnPropertyDescriptor(window, 'innerWidth'); if (IW && IW.get) Object.defineProperty(window, 'innerWidth', { configurable: true, get: function () { return IW.get.call(window) - SG.r; } });
    addEventListener('load', medeSG, true); addEventListener('resize', medeSG, true); document.addEventListener('DOMContentLoaded', medeSG); }
  window.bqLeft = function () { return SG.l + (innerHeight <= 520 ? Math.max(200, innerHeight - 150) + 30 : 420); };
  /* ---- consertos: chamados de dentro dos jogos (ver tools/blockly_ajustes.py) ---- */
  /* o dedo novo é o único na tela, mas o jogo ainda espera o fim de um toque antigo: encerra o antigo */
  var solta = function (id) { try { document.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true })); } catch (e) {} };
  window.bqToqueNovo = function (e, velho) { if (e.type !== 'pointerdown' || !e.isPrimary || typeof velho !== 'number') return false; solta(velho); return true; };
  var dedo = null; addEventListener('pointerdown', function (e) { if (e.isPrimary) dedo = e.pointerId; }, true);
  ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function (e) { if (e.pointerId === dedo) dedo = null; }, true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (dedo !== null) { solta(dedo); dedo = null; } guarda(); } });
  addEventListener('pagehide', function () { guarda(); });
  /* acabou de executar: Executar volta a aparecer, com o programa pronto para corrigir */
  window.bqFim = function (r) { var a = document.getElementById('runButton'), b = document.getElementById('resetButton'); if (a) a.style.display = 'inline'; if (b) b.style.display = 'none'; if (window.bqAcabou) window.bqAcabou(r); };
  /* Tartaruga: os 30 primeiros passos no ritmo escolhido, depois cada vez mais rápido */
  var passos = 0; var lote = 0; window.bqLote = function () { return passos > 150 && ++lote % 6 !== 0; };   /* desenho muito longo: vários passos por quadro */
  window.bqPasso = function () { passos++; return passos < 30 ? 1 : Math.pow(.97, passos - 30); };
  ['click', 'touchend'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.target.closest && e.target.closest('#runButton')) passos = 0; }, true); });
  /* rascunho: o que a criança montou e ainda não acertou. As fases vencidas continuam nas chaves de sempre (maze1, bird2...) */
  var chave = function () { return 'bq-rascunho-' + jogo + (((/[?&]level=(\d+)/.exec(location.search) || [])[1]) || 1); }, pronto = false, espera = 0;
  window.bqRascunho = function () { var x = null; try { x = bqLS.getItem(chave()); if (x && !/<block/.test(x)) x = null; if (x && new DOMParser().parseFromString(x, 'text/xml').getElementsByTagName('parsererror').length) x = null; } catch (e) { x = null; } return x; };
  window.bqEsquece = function () { try { bqLS.removeItem(chave()); } catch (e) {} };
  function guarda() { if (!pronto || !window.bqJogo) return; try { bqLS.setItem(chave(), window.bqJogo.salva()); } catch (e) {} }
  addEventListener('load', function () { var n = 0, q = setInterval(function () { if (++n > 80) clearInterval(q); if (!window.bqJogo || !window.bqJogo.ws()) return; clearInterval(q); setTimeout(function () { pronto = true; window.bqJogo.ouve(function () { clearTimeout(espera); espera = setTimeout(guarda, 400); }); }, 50); }, 60); });
  /* no lugar das janelas do sistema, que travam a tela até alguém tocar em OK */
  window.alert = function (t) { console.warn('aviso do jogo:', String(t)); recado('Opa! Esse programa tem um bloco que o computador não entendeu. Confira os encaixes.'); };
  function recado(t) { var r = document.getElementById('bq-recado'); if (!r) { r = document.createElement('div'); r.id = 'bq-recado'; r.setAttribute('role', 'status'); document.body.appendChild(r); } r.textContent = t; r.className = 'on'; clearTimeout(r.t); r.t = setTimeout(function () { r.className = ''; }, 5000); }
  window.open = function () { return null; };   /* a ajuda dos blocos abriria a Wikipédia */
  /* leva o ?mute=1 adiante e bloqueia qualquer link para fora */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var u = new URL(a.getAttribute('href'), location.href);
    if (u.protocol !== location.protocol || u.host !== location.host)   /* no app do iPhone a origem é 'null' */
      { e.preventDefault(); return; }
    if (MUTE && !/[?&]mute=1\b/.test(u.search)) { e.preventDefault(); u.searchParams.set('mute', '1'); location.href = u.href; }
  }, true);
  /* no Quebra-cabeça a página não rola: se a ajuda a empurrar, volta para o topo */
  if (/puzzle\.html$/.test(location.pathname)) addEventListener('scroll', function () { [document.documentElement, document.body].forEach(function (e) { if (e.scrollTop) e.scrollTop = 0; }); }, true);
  var st = document.createElement('style');
  st.textContent = '#submitButton,#galleryButton,#languageMenu,#aboutButton,#linkButton,.farLeftButton,a[href^="http"]{display:none!important}' +
    '#bq-home{position:fixed;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:9999;font:800 17px system-ui,sans-serif;background:#FFF9EE;color:#3A2A1C;text-decoration:none;padding:10px 16px;border-radius:16px;box-shadow:0 4px 0 #8E5A2B}' +
    '@media (max-height:520px){#visualization>svg,#visualization>canvas,#visualization>div>canvas,#display{width:calc(100vh - 150px)!important;height:calc(100vh - 150px)!important}h1{margin:4px 0!important}#sample{zoom:.62}#dialog{max-height:calc(100vh - 12px);overflow:auto;-webkit-overflow-scrolling:touch}' +
    '#visualization~table{width:calc(100vh - 150px)!important;padding-top:4px!important}#visualization~table td{width:auto!important}#visualization~table button{font-size:15px;margin:2px 0;padding:8px 10px}#visualization~table svg{max-width:120px}' +
    '#paddingBox,#staveBox,#musicBox,#paddingBox~table{zoom:.6}#paddingBox~table{padding-top:2px!important}#paddingBox~table button{font-size:24px;min-height:74px}}';
  var PEQ = Math.max(screen.width, screen.height) < 1000;
  /* navegação: voltar grande, fases numeradas, janelas que sempre cabem na tela */
  /* as marcas do relógio de ângulos ficavam por cima e engoliam o toque justamente em 45, 90, 135... */
  st.textContent += '.blocklyAngleMarks{pointer-events:none}#bq-recado{position:fixed;left:50%;bottom:16px;transform:translate(-50%,120px);transition:transform .25s;z-index:10001;max-width:70vw;background:#3A2A1C;color:#fff;font:800 16px/1.3 system-ui,sans-serif;padding:12px 18px;border-radius:16px;pointer-events:none}#bq-recado.on{transform:translate(-50%,0)}';
  st.textContent += '#title a,#bq-vire a{display:inline-block;background:#FFF9EE;color:#3A2A1C!important;font:800 17px system-ui,sans-serif;padding:12px 14px;border-radius:14px;box-shadow:0 3px 0 #8E5A2B;margin:0 8px 3px 0;white-space:nowrap;position:relative;z-index:9}#dialogShadow{z-index:8!important}#dialogShadow[style*="hidden"]{z-index:-1!important}' +
    '.blocklyFlyoutScrollbar{pointer-events:none}.blocklyFlyoutScrollbar .blocklyScrollbarHandle{pointer-events:auto}' +
    '#bq-x{position:absolute;top:4px;right:4px;width:44px;height:44px;min-width:0!important;min-height:0!important;margin:0;padding:0;border-radius:50%;font:800 18px system-ui,sans-serif}#dialog.bq-balao{padding-right:52px;min-height:50px}#dialog.bq-fecha{display:none!important}' +
    'h1{white-space:nowrap}.level_dot,.level_number{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;margin:0 1px;border:2px solid #CFC6E6;border-radius:50%;font:800 16px system-ui,sans-serif;color:#4A3F6B;background:#fff;vertical-align:middle}' +
    '.level_dot.bq-ok,.level_number.bq-ok{background:#DDF3DC;border-color:#5BB45F;color:#1F6B26}.level_done{background:#7B5CD6!important;border-color:#7B5CD6!important;color:#fff!important}' +
    '#dialog{box-sizing:border-box;max-width:calc(100vw - 16px)}#dialogHeader{height:10px;margin-bottom:8px}#dialogLinesText,#containerCode{display:none}.dialogHiddenContent{max-width:60vw;max-height:60vh;overflow:hidden}' +
    '#dialog .farSide{position:sticky;bottom:-10px;background:#fff;padding-bottom:4px!important}#dialog button{min-height:44px}' +
    '#bq-vire{display:none}@media (max-width:740px) and (orientation:portrait){#bq-vire{position:fixed;top:0;right:0;bottom:0;left:0;z-index:10000;background:#EAF4FF;color:#2B2440;display:grid;place-content:center;justify-items:center;gap:18px;text-align:center;font:800 6vw/1.3 system-ui,sans-serif;padding:24px}#bq-vire b{font-size:18vw}#bq-vire a{font-size:5vw;padding:2vw 4vw}}' +
    '@media (max-height:520px){#dialog:has(#dialogHeader){position:fixed!important;top:6px!important}#title .bq-nome{display:none}#capacityBubble{top:calc(100vh - 176px)!important;width:auto!important}#capacity{font-size:14px!important}}' +
    'body{padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}#runButton,#resetButton,#checkButton,#helpButton,#pegmanButton{min-height:44px;white-space:nowrap}@media (min-width:800px){.level_dot,.level_number{width:44px;height:44px}}';
  /* Pássaro: em tela baixa o aviso cobria o próprio bloco que manda tocar */
  if (jogo === 'bird') st.textContent += '@media (max-height:520px){#dialog:has([id^=dialogHelp]){position:fixed!important;top:56px!important;left:calc(8px + env(safe-area-inset-left,0px))!important;right:auto!important;max-width:320px!important}body:has(#resetButton[style*=inline]) #dialog:has([id^=dialogHelp]){opacity:0!important;pointer-events:none}body:has(#resetButton[style*=inline]) #bq-x{display:none!important}}';
  if (jogo !== 'index') {
    if (PEQ) st.textContent += 'html,body{overflow:hidden!important;overscroll-behavior:none}';   /* o arraste não empurra a página */
    var arruma = function () { var t = document.getElementById('title'); if (!t || t.bq) return; t.bq = 1;
      var a = t.querySelector('a'), nome = t.textContent.split(':').pop().trim(); a.id = 'bq-volta'; a.textContent = '◀ Voltar'; a.setAttribute('aria-label', 'Voltar para a lista de jogos de blocos');
      while (a.nextSibling) a.nextSibling.remove(); var n = document.createElement('span'); n.className = 'bq-nome'; n.textContent = nome; t.appendChild(n);
      [].forEach.call(document.querySelectorAll('.level_dot,.level_number'), function (e) { var k = e.id.replace('level', ''); e.textContent = k; e.setAttribute('aria-label', 'Fase ' + k); try { if (bqLS.getItem(jogo + k)) e.classList.add('bq-ok'); } catch (x) {} });
      var ok = document.getElementById('doneOk'), ca = document.querySelector('#dialogDoneButtons .addHideHandler'); if (ok) ok.textContent = 'Continuar ▶'; if (ca) ca.textContent = 'Ficar aqui';
      var v = document.createElement('div'); v.id = 'bq-vire'; v.innerHTML = '<b>🔄</b><span>Vire o aparelho de lado<br>para brincar com os blocos.</span>'; var c = a.cloneNode(true); c.removeAttribute('id'); v.appendChild(c); document.body.appendChild(v);
      setTimeout(function () { scrollTo(0, 0); dispatchEvent(new Event('resize')); }, 60); };
    /* balões de ajuda: sempre dentro da tela e com um X para fechar */
    var balao = function () { var d = document.getElementById('dialog'); if (!d || d.bq) return; d.bq = 1; var quem = null;
      var ve = function () { var c = [].filter.call(d.children, function (x) { return x.id !== 'bq-x'; }), k = c[0] || null, x = document.getElementById('bq-x');
        if (k !== quem) { quem = k; d.classList.remove('bq-fecha'); }
        var b = !!k && k.id !== 'dialogHeader' && d.style.visibility === 'visible'; if (d.classList.contains('bq-balao') !== b) d.classList.toggle('bq-balao', b);
        if (!b) { if (x) x.style.display = 'none'; return; }
        if (!x) { x = document.createElement('button'); x.id = 'bq-x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Fechar a ajuda'); x.onclick = function () { d.classList.add('bq-fecha'); }; d.parentNode.insertBefore(x, d); }
        if (d.classList.contains('bq-fecha')) { x.style.display = 'none'; return; }
        var q = d.getBoundingClientRect(), W = document.documentElement.clientWidth - SG.r, H = innerHeight, dx = Math.min(0, W - 6 - q.right), dy = Math.min(0, H - 6 - q.bottom);
        if (q.left + dx < 6 + SG.l) dx = 6 + SG.l - q.left; if (q.top + dy < 6) dy = 6 - q.top;
        if (Math.abs(dx) > 1) { d.style.right = 'auto'; d.style.left = (d.offsetLeft + dx) + 'px'; } if (Math.abs(dy) > 1) { d.style.bottom = 'auto'; d.style.top = (d.offsetTop + dy) + 'px'; }
        q = d.getBoundingClientRect(); x.style.cssText = 'display:block;position:fixed;z-index:11;right:auto;left:' + (q.right - 48) + 'px;top:' + (q.top + 5) + 'px'; };
      setInterval(ve, 250); };
    addEventListener('load', function () { arruma(); balao(); var n = 0, q = setInterval(function () { arruma(); balao(); if (++n > 40) clearInterval(q); }, 100); });
    addEventListener('scroll', function () { if (PEQ && (document.documentElement.scrollTop || document.body.scrollTop)) document.documentElement.scrollTop = document.body.scrollTop = 0; }, true);
  }
  addEventListener('load', function () { setTimeout(function () { dispatchEvent(new Event('resize')); }, 300); });
  addEventListener('orientationchange', function () { setTimeout(function () { dispatchEvent(new Event('resize')); }, 350); });
  document.head.appendChild(st);
  if (/\/index\.html$|\/blockly\/?$/.test(location.pathname)) addEventListener('load', function () { setTimeout(function () {
    var h = document.createElement('a'); h.id = 'bq-home'; h.href = '../index.html' + (MUTE ? '?mute=1' : ''); h.textContent = '🏠 Jogos'; document.body.appendChild(h); }, 200); });
})();
