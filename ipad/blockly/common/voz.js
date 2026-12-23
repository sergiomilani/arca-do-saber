/* gerado por tools/hub.py a partir de familia.js */
/* Jogador único da Arca do Saber.
   Um cadastro só (familia.v1) vale para todos os jogos; o tempo de uso fica em familia.uso.v1.
   Nos jogos: entra direto com o jogador escolhido no menu. No menu: mostra "Quem vai brincar?".
   Nada daqui sai do aparelho. */
/* Voz: escolhe a mais natural do aparelho. Antes os jogos pegavam a primeira da lista, quase sempre uma voz sintética antiga. */
(function () {
  /* No app Android não existe voz do aparelho na página: este substituto mudo deixa os jogos pedirem as falas, que tocam gravadas. */
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) { try {
    var U = function (t) { this.text = String(t === undefined ? '' : t); this.lang = ''; this.rate = this.pitch = this.volume = 1; this.voice = null; this.o = {}; };
    U.prototype.addEventListener = function (n, f) { (this.o[n] = this.o[n] || []).push(f); }; U.prototype.removeEventListener = function (n, f) { this.o[n] = (this.o[n] || []).filter(function (x) { return x !== f; }); };
    U.prototype.dispatchEvent = function (e) { var u = this; (u.o[e.type] || []).slice().forEach(function (f) { f.call(u, e); }); if (u['on' + e.type]) u['on' + e.type](e); return true; };
    var rel = 0, SS = { speaking: false, pending: false, paused: false, onvoiceschanged: null, getVoices: function () { return []; }, addEventListener: function () {}, removeEventListener: function () {}, pause: function () {}, resume: function () {},
      speak: function (u) { SS.speaking = true; clearTimeout(rel); rel = setTimeout(function () { SS.speaking = false; u.dispatchEvent({ type: 'end', utterance: u }); }, 700 + u.text.length * 55); }, cancel: function () { clearTimeout(rel); SS.speaking = false; } };
    Object.defineProperty(window, 'speechSynthesis', { value: SS, configurable: true }); window.SpeechSynthesisUtterance = U; } catch (e) { return; } }
  var S = speechSynthesis, fala = S.speak.bind(S);
  var RUIM = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
  var nota = function (v) { var n = v.name + ' ' + v.voiceURI, p = 0;
    if (RUIM.test(v.name)) p -= 100; if (/premium/i.test(n)) p += 60; if (/enhanced|aprimorad|otimizad|melhorad/i.test(n)) p += 50; if (/natural|neural/i.test(n)) p += 45; if (/siri/i.test(n)) p += 40;
    if (/luciana|samantha|ava|fernanda|felipe/i.test(n)) p += 12; if (/espeak|compact/i.test(n)) p -= 5;
    if (!v.localService) p -= 70;   /* voz pela internet manda o texto para fora do aparelho: só se não houver outra boa */
    return p; };
  window.vozBoa = function (lang) { var L = String(lang || 'pt-BR').replace('_', '-').toLowerCase(), k = L.slice(0, 2), m = null, mp = -1e9;
    S.getVoices().forEach(function (v) { var l = v.lang.replace('_', '-').toLowerCase(); if (l.slice(0, 2) !== k) return; var p = nota(v) + (l === L ? 25 : 0); if (p > mp) { mp = p; m = v; } }); return m; };
  S.speak = function (u) { try { var v = window.vozBoa(u.lang); if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
      u.pitch = Math.max(.94, Math.min(1.12, u.pitch));   /* tom muito mexido deixa a voz metálica */
      u.text = u.text.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ').replace(/\s*[·•|]\s*/g, ', ').replace(/\s+/g, ' ').trim(); } catch (e) {} if (JOGO) entra(u); else fala(u); };
  try { S.getVoices(); } catch (e) {}

  /* Falas gravadas: o jogo pede a frase; se ela está nos pacotes de voz/, toca a gravação. Se não está (ou não deu para tocar), usa a voz do aparelho.
     Usa AudioContext, que respeita a chave lateral do iPhone. Pacotes: ninho/voz/grava_lote.py */
  /* As gravações não dizem o nome da criança: "Oi, Nina! Vamos?" vira "Oi! Vamos?" (o nome continua na legenda). */
  window.vozSemNome = function (t, nome) { if (!nome) return t; var n = nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return t.replace(new RegExp('^' + n + ', (.)'), function (_, c) { return c.toUpperCase(); }).replace(new RegExp(', ' + n + '(?=[,.!?])', 'g'), ''); };
  var nomeAtual = function () { try { var d = JSON.parse(localStorage.getItem(JOGO + '.v1')); return (d.players || d.profiles).filter(function (p) { return p.id === d.cur; })[0][d.players ? 'nome' : 'name'] || ''; } catch (e) { return ''; } };
  var JOGO = { 'biblia.html': 'biblia', 'blocos.html': 'blocos', 'jesusblox.html': 'jesusblox', 'piupiu.html': 'piupiu', 'engenhoca.html': 'engenhoca', 'caravana.html': 'caravana', 'trilha.html': 'trilha', 'index.html': 'menu', '': 'menu' }[location.pathname.split('/').pop()], PASTA = 'voz/';
  if (/\/blockly\/[^/]*$/.test(location.pathname)) { JOGO = 'programar'; PASTA = '../voz/'; }
  if (!JOGO || /[?&]mute=1\b/.test(location.search) || !(window.AudioContext || window.webkitAudioContext)) { JOGO = null; return; }
  var ONDE = {}, PAC = {}, fila = [], atual = null, vez = 0, ac = null, para = S.cancel.bind(S), indice = null;
  var carrega = function (n) { if (!PAC[n]) PAC[n] = new Promise(function (ok) { var e = document.createElement('script'); e.src = PASTA + n + '.js'; e.onload = function () { ok(PAC[n].d || null); }; e.onerror = function () { PAC[n] = null; ok(null); }; setTimeout(function () { document.head.appendChild(e); }, 0); }); return PAC[n]; };
  window.vozPacote = function (n, d) { if (PAC[n]) PAC[n].d = d; };
  window.vozIndice = function (j, idx) { for (var k in idx) idx[k].forEach(function (t, i) { (ONDE[t] = ONDE[t] || []).push([j + '-' + k, i]); }); };
  var limite = function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]); };
  var som = function () { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running' && !document.hidden) ac.resume(); } catch (e) {} return ac; };
  var ultimo = '';
  /* Falas com números sorteados ("Usou 7 numa casa e ganhou 5.") são tocadas em pedaços gravados, emendados aqui. */
  var solta = function (t) { return t.replace(/[.,;:!?]+$/, ''); }, PED = null;
  var pedacos = function (t) { if (!PED) { PED = {}; for (var k in ONDE) if (!/^en(-lento)?\|/.test(k)) PED[solta(k)] = PED[solta(k)] || k; }
    var w = t.split(' ').filter(function (x) { return /[^→"“”]/.test(x); }), n = w.length, m = []; if (n > 90) return null; m[n] = [];
    for (var i = n - 1; i >= 0; i--) for (var j = n; j > i; j--) { if (!m[j]) continue; var x = w.slice(i, j).join(' '), c = ONDE[x] ? x : PED[solta(x)]; if (c && (!m[i] || m[j].length + 1 < m[i].length)) m[i] = [c].concat(m[j]); }
    return m[0] || null; };
  var ajeita = function (t) { t = t.replace(/\s+/g, ' ').replace(/ ([.!?,:;])/g, '$1').trim();
    if (JOGO === 'engenhoca') t = t.replace(/^Você fez \d+ pontos e ganhou/, 'Você ganhou');   /* os pontos já aparecem na tela */
    if (JOGO === 'caravana') t = t.replace(/([.!?])(?=Seguidos)/, '$1 ');
    return t; };
  var acha = function (u) { var t = ajeita(u.text); if (/^en/i.test(u.lang || '')) { var l = u.rate < .6 ? 'en-lento|' : 'en|'; return ONDE[l + t] ? [l + t] : ONDE['en|' + t] ? ['en|' + t] : null; }
    if (!/^pt/i.test(u.lang || 'pt')) return null; if (ONDE[t]) return [t]; var s = window.vozSemNome(t, nomeAtual().replace(/\s+/g, ' ').trim()); if (ONDE[s]) return [s]; return JOGO === 'biblia' || JOGO === 'blocos' ? null : pedacos(t) || pedacos(s); };
  var abre = function (k) { var L = ONDE[k], o = L.filter(function (x) { return x[0] === ultimo; })[0] || L[0]; if (!/-comum$/.test(o[0])) ultimo = o[0];
    return limite(carrega(o[0]), 2500).then(function (d) { if (!d || !d[o[1]] || !som()) return null; var b = atob(d[o[1]]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      return limite(new Promise(function (ok) { ac.decodeAudioData(a.buffer, ok, function () { ok(null); }); }), 2500); }); };
  var emenda = function (bs, ks) { if (bs.some(function (b) { return !b; })) return null; if (bs.length === 1) return bs[0];
    var r = bs[0].sampleRate, pausa = ks.map(function (k, i) { return i === ks.length - 1 ? 0 : Math.round(r * (/[.!?:]$/.test(k) ? .12 : 0)); }), n = bs.reduce(function (s, b, i) { return s + b.length + pausa[i]; }, 0), x = ac.createBuffer(1, n, r), p = 0;
    bs.forEach(function (b, i) { x.getChannelData(0).set(b.getChannelData(0), p); p += b.length + pausa[i]; }); return x; };
  var grava = function (u) { return limite(indice, 1500).then(function () { var ks = acha(u); if (!ks || !ks.length) return null; return Promise.all(ks.map(abre)).then(function (bs) { return emenda(bs, ks); }); }).catch(function () { return null; }); };
  var anda = function () { if (atual || !fila.length) return; var u = fila.shift(), v = vez, feito = false; atual = { u: u };
    var fim = function (ev) { if (feito || v !== vez) return; feito = true; atual = null; if (ev && u.onend) try { u.onend({ type: 'end', utterance: u }); } catch (e) {} setTimeout(function () { if (v === vez) anda(); }, 180); };
    grava(u).then(function (buf) { if (v !== vez) return;
      if (buf && ac.state === 'running') { var f = ac.createBufferSource(); f.buffer = buf; f.connect(ac.destination); f.onended = function () { fim(true); }; atual.f = f; f.start(); window.vozUltima = ['gravada', u.text]; if (u.onstart) try { u.onstart({ type: 'start', utterance: u }); } catch (e) {} return; }
      window.vozUltima = ['aparelho', u.text]; u.addEventListener('end', function () { fim(false); }); u.addEventListener('error', function () { fim(false); }); setTimeout(function () { fim(false); }, 5000 + u.text.length * 130); fala(u); }); };
  var entra = function (u) { som(); fila.push(u); anda(); };
  S.cancel = function () { vez++; fila = []; var a = atual; atual = null; if (a && a.f) try { a.f.onended = null; a.f.stop(); } catch (e) {} para(); };
  document.addEventListener('visibilitychange', function () { if (!ac) return; try { if (document.hidden) ac.suspend(); else if (atual || fila.length) ac.resume(); } catch (e) {} });
  indice = carrega(JOGO);
  /* ao tocar numa história, já vai buscando as falas dela */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-act="play"][data-id]'); if (b && JOGO === 'blocos') carrega(JOGO + '-' + b.getAttribute('data-id')); var f = JOGO === 'jesusblox' && e.target.closest && e.target.closest('[data-f]'); if (f) carrega('jesusblox-' + f.getAttribute('data-f')); }, true);
})();
