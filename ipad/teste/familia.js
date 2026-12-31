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
      u.text = u.text.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, ' ').replace(/\s*[·•|]\s*/g, ', ').replace(/\s+/g, ' ').trim(); } catch (e) {} if (JOGO) entra(u); else fala(u); };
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
  window.vozIndice = function (j, idx) { for (var k in idx) idx[k].forEach(function (t, i) { (ONDE[t] = ONDE[t] || []).push([j + '-' + k, i]); var z = semMarca(t); if (z !== t) (ONDE[z] = ONDE[z] || []).push([j + '-' + k, i]); }); };
  /* alguns jogos tiram aspas e figuras antes de falar: a gravação é achada dos dois jeitos */
  var semMarca = function (t) { return t.replace(/[“”"]/g, '').replace(/[\u21a9\u21aa\u231a-\u23ff\u2600-\u27bf\u2b00-\u2bff]/g, '').replace(/\s+/g, ' ').trim(); };
  var limite = function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]); };
  var som = function () { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running' && !document.hidden) ac.resume(); } catch (e) {} return ac; };
  /* logo depois do primeiro toque (ou de uma ligação) o som leva um instante para acordar: espera um pouco antes de desistir da gravação */
  var acorda = function () { return new Promise(function (ok) { var n = 0; (function ve() { som(); if (!ac || ac.state === 'running' || document.hidden || ++n > 12) return ok(); setTimeout(ve, 100); })(); }); };
  ['touchend', 'pointerup', 'click'].forEach(function (e) { document.addEventListener(e, function () { if (!ac || ac.state !== 'running') som(); }, true); });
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
  window.vozTem = function (t, l) { return !!acha({ text: t, lang: l === 'en' ? 'en-US' : 'pt-BR', rate: 1 }); };   /* para os testes */
  /* o jogo avisa as próximas falas: o pacote delas já vem carregando e a voz não atrasa */
  window.vozPrepara = function (L) { if (indice) indice.then(function () { L.forEach(function (x) { var t = x[0] ? String(x[0]) : ''; if (!t) return; var ks = acha({ text: t, lang: x[1] === 'en' ? 'en-US' : 'pt-BR', rate: 1 }); if (ks && ks.length < 4) ks.forEach(function (k) { var o = ONDE[k]; if (!o.some(function (y) { return PAC[y[0]]; })) carrega(o[0][0]); }); }); }).catch(function () {}); };
  var abre = function (k) { var L = ONDE[k], o = L.filter(function (x) { return x[0] === ultimo; })[0] || L[0]; if (!/-comum$/.test(o[0])) ultimo = o[0];
    return limite(carrega(o[0]), 5000).then(function (d) { if (!d || !d[o[1]] || !som()) return null; var b = atob(d[o[1]]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      return limite(new Promise(function (ok) { ac.decodeAudioData(a.buffer, ok, function () { ok(null); }); }), 2500); }); };
  var emenda = function (bs, ks) { if (bs.some(function (b) { return !b; })) return null; if (bs.length === 1) return bs[0];
    var r = bs[0].sampleRate, pausa = ks.map(function (k, i) { return i === ks.length - 1 ? 0 : Math.round(r * (/[.!?:]$/.test(k) ? .12 : 0)); }), n = bs.reduce(function (s, b, i) { return s + b.length + pausa[i]; }, 0), x = ac.createBuffer(1, n, r), p = 0;
    bs.forEach(function (b, i) { x.getChannelData(0).set(b.getChannelData(0), p); p += b.length + pausa[i]; }); return x; };
  var grava = function (u) { return limite(indice, 1500).then(function () { var ks = acha(u); if (!ks || !ks.length) return null; return Promise.all(ks.map(abre)).then(function (bs) { return emenda(bs, ks); }); }).catch(function () { return null; }); };
  var anda = function () { if (atual || !fila.length) return; var u = fila.shift(), v = vez, feito = false; atual = { u: u };
    var fim = function (ev) { if (feito || v !== vez) return; feito = true; atual = null; if (ev && u.onend) try { u.onend({ type: 'end', utterance: u }); } catch (e) {} setTimeout(function () { if (v === vez) anda(); }, 180); };
    grava(u).then(function (buf) { return buf ? acorda().then(function () { return buf; }) : null; }).then(function (buf) { if (v !== vez) return;
      if (buf && ac.state === 'running') { var f = ac.createBufferSource(); f.buffer = buf; f.connect(ac.destination); f.onended = function () { fim(true); }; atual.f = f; f.start(); window.vozUltima = ['gravada', u.text]; if (u.onstart) try { u.onstart({ type: 'start', utterance: u }); } catch (e) {} return; }
      window.vozUltima = ['aparelho', u.text]; u.addEventListener('end', function () { fim(false); }); u.addEventListener('error', function () { fim(false); }); setTimeout(function () { fim(false); }, 5000 + u.text.length * 130); fala(u); }); };
  var entra = function (u) { som(); fila.push(u); anda(); };
  S.cancel = function () { vez++; fila = []; var a = atual; atual = null; if (a && a.f) try { a.f.onended = null; a.f.stop(); } catch (e) {} para(); };
  document.addEventListener('visibilitychange', function () { if (!ac) return; try { if (document.hidden) ac.suspend(); else if (atual || fila.length) ac.resume(); } catch (e) {} });
  indice = carrega(JOGO);
  /* ao tocar numa história, já vai buscando as falas dela */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-act="play"][data-id]'); if (b && JOGO === 'blocos') carrega(JOGO + '-' + b.getAttribute('data-id')); var f = JOGO === 'jesusblox' && e.target.closest && e.target.closest('[data-f]'); if (f) carrega('jesusblox-' + f.getAttribute('data-f')); }, true);
})();

(function () {
  'use strict';
  var KEY = 'familia.v1', USO = 'familia.uso.v1', PIN = 'familia.pin.v1', MAX = 6, LIMS = [0, 15, 30, 45, 60, 90], TOTS = [0, 30, 45, 60, 90, 120, 180];
  var AVS = ['🦊', '🐰', '🦁', '🐼', '🐸', '🦄', '🐯', '🐶', '🐱', '🐙'];
  var GAMES = {
    'piupiu.html': { k: 'piupiu.v1', n: 'Piu-Piu Rumo ao Ninho' }, 'engenhoca.html': { k: 'engenhoca.v1', n: 'Engenhoca Maluca' },
    'caravana.html': { k: 'caravana.v1', n: 'Caravana dos Bichinhos' }, 'biblia.html': { k: 'biblia.v1', n: 'Gibi da Bíblia' }, 'trilha.html': { k: 'trilha.v1', n: 'Trilha dos Cubos' }, 'blocos.html': { k: 'blocos.v1', n: 'Viagem dos Blocos' }, 'jesusblox.html': { k: 'jesusblox.v1', n: 'JesusBlox' }, 'blockly/index.html': { k: 'programar.v1', n: 'Programar com Blocos' } };
  var PROG = 'programar.v1', BLK = /\/blockly\/[^\/]*$/.test(location.pathname), MENU = (BLK ? '../' : '') + 'index.html';
  var read = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var write = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var clean = function (n) { return String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14); };
  var norm = function (n) { return clean(n).toLowerCase(); };
  var ageOf = function (a) { a = Math.floor(+a); return a >= 5 && a <= 12 ? a : 6; };
  var uid = function () { return 'f' + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 5); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var day = function (d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  /* A Viagem dos Blocos guarda {players:[{id,nome,faixa,caps}]}; os outros jogos, {profiles:[{id,name,age,prog}]}. */
  var BL = 'blocos.v1', campo = function (k) { return k === BL ? 'players' : 'profiles'; }, nomeDe = function (q) { return q.name || q.nome; };
  var faixa = function (a) { return a >= 10 ? '10-12' : a >= 8 ? '8-9' : '6-7'; };
  var lista = function (db, k) { return db && Array.isArray(db[campo(k)]) ? db[campo(k)] : null; };
  var profs = function (k) { var l = (lista(read(k), k) || []).filter(function (q) { return q && typeof q === 'object'; });
    return k !== BL ? l : l.map(function (q) { return { id: q.id, name: q.nome, age: parseInt(q.faixa, 10) || 6, prog: q.caps || {} }; }); };

  function load() {
    var d = read(KEY), out = { v: 1, players: [], cur: null, limit: 0, total: 0 };
    if (d && Array.isArray(d.players)) {
      d.players.slice(0, MAX).forEach(function (p) { if (p && p.id && clean(p.name)) { var q = { id: String(p.id), name: clean(p.name), age: ageOf(p.age), av: AVS.indexOf(p.av) >= 0 ? p.av : AVS[0], g: p.g && typeof p.g === 'object' ? p.g : {} }; if (LIMS.indexOf(p.lim) >= 0) q.lim = p.lim; var ch = leCh(p.ch); if (ch) q.ch = ch; out.players.push(q); } });
      out.cur = out.players.some(function (p) { return p.id === d.cur; }) ? d.cur : null;
      out.limit = LIMS.indexOf(d.limit) >= 0 ? d.limit : 0; out.total = TOTS.indexOf(d.total) >= 0 ? d.total : 0;
      return out;
    }
    return importar(out);
  }
  /* Quem já jogava antes do cadastro único: junta os jogadores de mesmo nome dos vários jogos. */
  function importar(out) {
    ['trilha.v1', 'biblia.v1', 'caravana.v1', 'piupiu.v1', 'engenhoca.v1', 'jesusblox.v1', BL].forEach(function (k) {
      profs(k).forEach(function (q) { var nm = clean(q.name); if (!nm) return;
        var p = out.players.filter(function (x) { return norm(x.name) === norm(nm); })[0];
        if (!p) { if (out.players.length >= MAX) return; p = { id: uid(), name: nm, age: ageOf(q.age), av: AVS.indexOf(q.av) >= 0 ? q.av : AVS[out.players.length], g: {} }; out.players.push(p); }
        if (!p.g[k]) p.g[k] = String(q.id); }); });
    return out;
  }
  function save(d) { return write(KEY, d); }
  var cur = function (d) { return d.players.filter(function (p) { return p.id === d.cur; })[0] || null; };

  /* Já brincou com este jogador? (serve para não trocar um mundo construído por um jogador vazio de mesmo nome) */
  var jogou = function (q, k) { var cheio = function (o) { return !!o && typeof o === 'object' && Object.keys(o).length > 0; };
    if (k !== BL) return cheio(q.prog) || cheio(q.stars) || +q.xp > 0 || +q.best > 0 || +q.coins > 0;
    return Object.keys(q.caps || {}).some(function (c) { c = q.caps[c] || {}; return c.done || c.stars > 0 || c.ck > 0; }) || Object.keys(q.builds || {}).some(function (b) { b = q.builds[b]; return !!b && ['d', 'a', 'dia'].some(function (x) { return b[x] && b[x].length > 0; }); }); };
  /* Garante que o jogador existe no jogo e devolve o id dele lá. */
  function ensure(d, p, k) {
    var db = read(k); if (!db || typeof db !== 'object') db = {};
    var L = lista(db, k); if (!L) { if (db.prog) return null; L = db[campo(k)] = []; }
    var used = d.players.filter(function (x) { return x.id !== p.id; }).map(function (x) { return x.g[k]; });
    var q = L.filter(function (x) { return x && p.g[k] && String(x.id) === p.g[k]; })[0]
      || L.filter(function (x) { return x && norm(nomeDe(x)) === norm(p.name) && used.indexOf(String(x.id)) < 0; })[0];
    /* ligado a um jogador vazio, mas existe outro de mesmo nome, sem dono, com progresso: fica com ele (o vazio não é apagado) */
    if (q && !jogou(q, k)) q = L.filter(function (x) { return x && x !== q && norm(nomeDe(x)) === norm(p.name) && used.indexOf(String(x.id)) < 0 && jogou(x, k); }).sort(function (a, b) { return JSON.stringify(b).length - JSON.stringify(a).length; })[0] || q;
    if (!q) {
      if (L.length >= MAX) return null;   /* jogo cheio: a criança escolhe na tela do próprio jogo */
      q = { id: uid(), name: p.name };
      if (k === BL) { var ale = function (n) { return Math.floor(Math.random() * n); }; q = { id: q.id, nome: p.name, faixa: faixa(p.age), av: { pele: ale(4), cabelo: ale(4), roupa: ale(6) }, caps: {}, blocks: [6, 12, 7, 15, 8], builds: {} }; }
      else if (k === 'caravana.v1') { q.age = p.age >= 8 ? 8 : 6; q.av = [0, 0, 0, 0].map(function () { return Math.floor(Math.random() * 4); }); q.stars = {}; q.best = 0; q.col = []; q.seen = {}; }
      else if (k === 'trilha.v1') { q.age = p.age; q.av = p.av; q.xp = 0; q.gems = 0; q.streak = 0; q.last = ''; q.td = { d: '', xp: 0 }; q.pos = { ing: 0, mat: 0 }; q.skin = 0; q.owned = [0]; q.seen = {}; if (!db.course) db.course = 'ing'; }
      else if (k === 'biblia.v1') { q.age = p.age; q.av = p.av; q.prog = {}; }
      else if (k === 'jesusblox.v1') { q.age = p.age; q.av = p.av; q.prog = {}; }
      else { q.av = p.av; q.prog = {}; if (k === 'piupiu.v1') q.fails = {}; }
      L.push(q);
    }
    db.cur = q.id; write(k, db); p.g[k] = String(q.id); save(d);
    return String(q.id);
  }
  function addPlayer(name, age, av) { var d = load(); if (d.players.length >= MAX || !clean(name)) return null; var p = { id: uid(), name: clean(name), age: ageOf(age), av: av || AVS[0], g: {} }; d.players.push(p); d.cur = p.id; save(d); return p; }
  function editPlayer(id, name, age) { var d = load(), p = d.players.filter(function (x) { return x.id === id; })[0]; if (!p || !clean(name)) return;
    p.name = clean(name); p.age = ageOf(age); save(d);
    Object.keys(p.g).forEach(function (k) { var db = read(k), L = lista(db, k); if (!L) return;
      L.forEach(function (q) { if (!q || String(q.id) !== p.g[k]) return; if (k === BL) { q.nome = p.name; q.faixa = faixa(p.age); return; } q.name = p.name; if (k === 'caravana.v1') q.age = p.age >= 8 ? 8 : 6; else if ('age' in q) q.age = p.age; }); write(k, db); }); }
  function removePlayer(id) { var d = load(), p = d.players.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    Object.keys(p.g).forEach(function (k) { var db = read(k), L = lista(db, k); if (!L) return; db[campo(k)] = L.filter(function (q) { return q && String(q.id) !== p.g[k]; }); if (String(db.cur) === p.g[k]) db.cur = null; write(k, db); });
    d.players = d.players.filter(function (x) { return x.id !== id; }); if (d.cur === id) d.cur = null; save(d);
    var u = read(USO) || {}; Object.keys(u).forEach(function (x) { if (u[x] && u[x][id]) delete u[x][id]; }); write(USO, u);
    var ms = read('missao.v1'); if (ms && ms.j && ms.j[id]) { delete ms.j[id]; write('missao.v1', ms); } }

  /* Gravação danificada: tira jogador vazio e completa só o que falta, para o jogo não abrir travado. Nunca muda o que já existe. */
  (function () { var F = { 'trilha.v1': { xp: 0, gems: 0, streak: 0, last: '', td: { d: '', xp: 0 }, pos: { ing: 0, mat: 0 }, skin: 0, owned: [0], seen: {} }, 'biblia.v1': { prog: {} }, 'jesusblox.v1': { age: 6, prog: {} } };
    F[BL] = { caps: {}, builds: {}, blocks: [6, 12, 7, 15, 8], av: { pele: 0, cabelo: 0, roupa: 0 } };
    Object.keys(F).forEach(function (k) { try { var db = read(k), c = campo(k), mudou = false; if (!db || typeof db !== 'object' || !Array.isArray(db[c])) return;
      var L = db[c].filter(function (q) { return q && typeof q === 'object'; }); if (L.length !== db[c].length) { db[c] = L; mudou = true; }
      L.forEach(function (q) { Object.keys(F[k]).forEach(function (x) { if (q[x] === undefined || q[x] === null) { q[x] = JSON.parse(JSON.stringify(F[k][x])); mudou = true; } }); });
      if (mudou) write(k, db); } catch (e) {} }); })();

  /* Programar com Blocos guardava um progresso só para todos (chaves soltas maze1, bq-rascunho-...). Cada jogador do cadastro fica com uma cópia; as chaves soltas só saem depois de conferir a gravação. */
  function migraProg() { var soltas = [], i, k; try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (/^(puzzle|maze|bird|turtle|movie|music)\d+$|^bq-(rascunho-|maze-pele$)/.test(k)) soltas.push(k); } } catch (e) { return; }
    if (!soltas.length) return; var d = load(); if (!d.players.length) return;
    var ids = d.players.map(function (p) { return ensure(d, p, PROG); }); if (ids.indexOf(null) >= 0) return;
    var db = read(PROG); profs(PROG); db.profiles.forEach(function (q) { if (!q || ids.indexOf(String(q.id)) < 0) return; q.arq = q.arq || {}; q.prog = q.prog || {};
      soltas.forEach(function (k) { if (q.arq[k] === undefined) q.arq[k] = localStorage.getItem(k); if (!/^bq-/.test(k)) q.prog[k] = 1; }); });
    if (write(PROG, db) && localStorage.getItem(PROG) === JSON.stringify(db)) soltas.forEach(function (k) { localStorage.removeItem(k); }); }

  /* ---------- tempo de uso ---------- */
  var secs = function (id, dd) { var u = read(USO) || {}, r = (u[dd || day()] || {})[id] || {}, t = 0; Object.keys(r).forEach(function (g) { if (g !== '_mais') t += +r[g] || 0; }); return t; };
  var extra = function (id) { var u = read(USO) || {}; return +(((u[day()] || {})[id] || {})._mais) || 0; };
  function addUso(id, game, s) { var u = read(USO); if (!u || typeof u !== 'object') u = {}; var t = day(); u[t] = u[t] || {}; u[t][id] = u[t][id] || {}; u[t][id][game] = (+u[t][id][game] || 0) + s;
    var ds = Object.keys(u).sort(); while (ds.length > 14) delete u[ds.shift()]; write(USO, u); }
  /* limit: minutos por criança; p.lim: só desta criança; total: minutos do aparelho, somando todas. 0 é sem limite. O tempo a mais do aparelho fica na ficha "_mais". */
  var limDe = function (d, p) { return p && typeof p.lim === 'number' ? p.lim : d.limit; };
  var todos = function () { var h = (read(USO) || {})[day()] || {}; return Object.keys(h).reduce(function (s, id) { return id === '_mais' ? s : s + secs(id); }, 0); };
  var faltaTotal = function (d) { return d.total ? (d.total + extra('_mais')) * 60 - todos() : Infinity; };
  /* segundos que faltam hoje (Infinity: sem limite) */
  var falta = function (d, p) { if (!p) return Infinity; var l = limDe(d, p); return Math.min(l ? (l + extra(p.id)) * 60 - secs(p.id) : Infinity, faltaTotal(d)); };
  var over = function (d, p) { return falta(d, p) <= 0; };

  /* ---------- chaves do saber ----------
     Aprender nos outros jogos abre histórias novas nos dois jogos 3D. Um adulto liga na Área dos Pais, para cada criança; sem isso, nada muda.
     p.ch = { n: atividades por chave (0 desligado), aq: aquecimento do dia, c: atividades que já contam para a próxima, k: chaves na mão, nv: chaves ganhas e ainda não festejadas,
              v: { jogo: atividades diferentes já vistas }, x: pontos da Trilha já vistos, u: histórias abertas com chave, q: último dia aquecido, qa: aquecimento ainda não festejado }
     O que já foi começado continua aberto. Errar, repetir ou faltar não tira nada. */
  var CUSTOS = [0, 2, 3, 5], TEM3D = !window.__TEM, AQ_SEG = 300, SALTO = 15;
  var SABER = { 'trilha.html': 'Faça uma lição', 'biblia.html': 'Veja uma história', 'engenhoca.html': 'Monte uma máquina', 'caravana.html': 'Resolva um enigma', 'piupiu.html': 'Leve os pintinhos', 'blockly/index.html': 'Dê ordens ao computador' };
  var FECHA = { 'blocos.v1': ['moises', 'josue', 'davi', 'jonas', 'daniel', 'neemias', 'ester'], 'jesusblox.v1': ['cana', 'tempestade', 'paes', 'ovelha', 'samaritano', 'semeador', 'rocha', 'pai', 'pascoa', 'zaqueu', 'jairo', 'moeda', 'bartimeu', 'dez'] };
  var int = function (v, max) { v = Math.floor(+v); return v > 0 ? Math.min(v, max || 9999) : 0; };
  function leCh(c) { if (!c || typeof c !== 'object') return null; var v = {}, u = []; Object.keys(SABER).forEach(function (f) { if (c.v && typeof c.v[f] === 'number' && c.v[f] >= 0) v[f] = c.v[f]; });
    if (Array.isArray(c.u)) c.u.forEach(function (x) { if (typeof x === 'string' && /^[a-z]+\.v1:[a-z]+$/.test(x) && u.indexOf(x) < 0 && u.length < 60) u.push(x); });
    return { n: CUSTOS.indexOf(c.n) >= 0 ? c.n : 0, aq: c.aq ? 1 : 0, c: int(c.c), k: int(c.k), nv: int(c.nv), v: v, x: int(c.x, 1e9), u: u, q: /^\d{4}-\d\d-\d\d$/.test(c.q) ? c.q : '', qa: c.qa ? 1 : 0 }; }
  var fichaDe = function (p, k) { return p.g[k] ? profs(k).filter(function (q) { return String(q.id) === p.g[k]; })[0] || null : null; };
  /* atividades diferentes já terminadas num jogo: repetir a mesma não aumenta o número */
  function feitas(q, f) { if (!q) return 0;
    if (f === 'trilha.html') return Object.keys(q.pos || {}).reduce(function (t, c) { var n = int(q.pos[c]); return t + n - Math.floor(n / 7) - (n % 7 > 3 ? 1 : 0); }, 0);   /* o baú (4º de cada 7) não é lição */
    var r = f === 'caravana.html' ? q.stars : q.prog; return Object.keys(r || {}).filter(function (i) { var x = r[i]; return typeof x === 'number' ? x > 0 : !!x && (x.stars > 0 || x.done === true); }).length; }
  var ligado = function (p) { return TEM3D && !!p && !!p.ch && (p.ch.n > 0 || p.ch.aq > 0); };
  /* a história está aberta? k: jogo, id: história ou mundo, q: ficha da criança nesse jogo */
  function abertaP(p, k, id, q) { if (!TEM3D || !p || !p.ch || !p.ch.n || (FECHA[k] || []).indexOf(id) < 0 || p.ch.u.indexOf(k + ':' + id) >= 0) return true; q = q || fichaDe(p, k); if (!q) return false;
    if (k === BL) { var c = (q.caps || q.prog || {})[id] || {}; return !!(c.done || c.stars > 0 || c.ck > 0); }
    return [q.prog, q.meio].some(function (o) { return Object.keys(o || {}).some(function (x) { return x.indexOf(id + '-') === 0 && o[x]; }); }); }
  var fechadas = function (p, k) { var q = fichaDe(p, k); return FECHA[k].filter(function (id) { return !abertaP(p, k, id, q); }).length; };
  var restam = function (p) { return p.ch && p.ch.n ? fechadas(p, BL) + fechadas(p, 'jesusblox.v1') : 0; };
  /* olha o que a criança terminou desde a última vez e soma nas chaves; devolve o jogador atualizado */
  function confereCh(id) { var d = load(), p = d.players.filter(function (x) { return x.id === id; })[0]; if (!ligado(p)) return p || null;
    var c = p.ch, antes = JSON.stringify(c), h = ((read(USO) || {})[day()] || {})[id] || {}, seg = 0, nova = 0, tri = fichaDe(p, 'trilha.v1'), xp = tri ? int(tri.xp, 1e9) : 0, fez = false;
    Object.keys(SABER).forEach(function (f) { seg += +h[f] || 0; var t = feitas(fichaDe(p, GAMES[f].k), f), a = c.v[f]; if (typeof a !== 'number') c.v[f] = t; else if (t > a) { nova += Math.min(t - a, SALTO); c.v[f] = t; } });   /* nunca diminui: no app o progresso guardado pode chegar um instante depois */
    if (xp > c.x) { fez = true; c.x = xp; }
    if (c.aq && c.q !== day() && (seg >= AQ_SEG || seg > 0 && (nova > 0 || fez))) { c.q = day(); c.qa = 1; }
    if (c.n && nova) { var r = restam(p) - c.k; c.c += nova; while (r > 0 && c.c >= c.n) { c.c -= c.n; c.k++; c.nv++; r--; } if (r <= 0) c.c = 0; }
    if (JSON.stringify(c) !== antes) save(d); return p; }
  var frio = function (p) { return ligado(p) && p.ch.aq > 0 && p.ch.q !== day(); };
  /* um adulto liga, muda ou desliga; o que já estava feito antes de ligar não conta */
  function ligaCh(id, n, aq) { var d = load(), p = d.players.filter(function (x) { return x.id === id; })[0]; if (!p) return; var novo = !ligado(p), c = p.ch = leCh(p.ch || {}); c.n = CUSTOS.indexOf(+n) >= 0 ? +n : 0; c.aq = aq ? 1 : 0;
    if (novo) { Object.keys(SABER).forEach(function (f) { c.v[f] = Math.max(c.v[f] || 0, feitas(fichaDe(p, GAMES[f].k), f)); }); var t = fichaDe(p, 'trilha.v1'); c.x = Math.max(c.x, t ? int(t.xp, 1e9) : 0); }
    save(d); }
  function usaCh(id, k, hist) { var d = load(), p = d.players.filter(function (x) { return x.id === id; })[0]; if (!p || !p.ch || p.ch.k < 1 || (FECHA[k] || []).indexOf(hist) < 0) return false; p.ch.k--; p.ch.nv = 0; if (p.ch.u.indexOf(k + ':' + hist) < 0) p.ch.u.push(k + ':' + hist); return save(d); }

  var CHAVE = '<svg class="fm-chv" viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-38 32 32)"><rect x="27.500" y="28" width="9" height="33" rx="3" fill="#E0A014"/><path d="M36 45h10v7H36zM36 54h7v6h-7z" fill="#E0A014"/><circle cx="32" cy="18" r="15" fill="#F6C02F"/><circle cx="32" cy="18" r="6.500" fill="#FFF9EE"/><path d="M22 13q4 -7 11 -7" stroke="#FFE9A6" stroke-width="3.500" fill="none" stroke-linecap="round"/></g></svg>';
  var SOL = '<svg class="fm-chv" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#F2A01E" stroke-width="5" stroke-linecap="round"><path d="M32 5v7M32 52v7M5 32h7M52 32h7M13 13l5 5M46 46l5 5M13 51l5 -5M46 18l5 -5"/></g><circle cx="32" cy="32" r="14" fill="#FFCB3D"/></svg>';
  var sair = function () { return BLK ? (/[?&]mute=1\b/.test(location.search) ? '?mute=1' : '') : location.search; };
  var falaCh = function (t) { if (/[?&]mute=1\b/.test(location.search) || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch (e) {} };
  /* três atividades: a Trilha e as duas menos jogadas nos últimos dias */
  function sugere(p) { var u = read(USO) || {}, peso = function (f) { return Object.keys(u).reduce(function (t, x) { return t + (+((u[x] || {})[p.id] || {})[f] || 0); }, 0); };
    return ['trilha.html'].concat(Object.keys(SABER).filter(function (f) { return f !== 'trilha.html' && !(f === 'blockly/index.html' && p.age < 7); }).map(function (f) { return [peso(f), f]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 2).map(function (x) { return x[1]; })); }
  var opcoes = function (p) { return '<div class="fm-ats">' + sugere(p).map(function (f) { return '<a class="fm-at" href="' + esc(f + sair()) + '"><b>' + SABER[f] + '</b><small>' + GAMES[f].n + '</small></a>'; }).join('') + '</div>'; };
  var conta3 = function (c) { var s = '', i; for (i = 0; i < c.n; i++) s += '<i' + (i < c.c ? ' class="ok"' : '') + '></i>'; return '<div class="fm-pts" role="img" aria-label="' + c.c + ' de ' + c.n + ' atividades">' + s + '</div>'; };
  var faltam = function (c) { var f = Math.max(1, c.n - c.c); return f === 1 ? 'Falta <b>1 atividade</b> para a sua chave.' : 'Faltam <b>' + f + ' atividades</b> para a sua chave.'; };
  function winCh(html, nome, acoes) { var o = win(html, nome); o.classList.add('fm-ch'); var fecha = function () { removeEventListener('keydown', tecla, true); o.remove(); };
    var tecla = function (e) { if (!document.body.contains(o)) return removeEventListener('keydown', tecla, true); if (e.target.closest && e.target.closest('.fm-ov')) return; e.stopImmediatePropagation(); if (e.key !== 'Tab') e.preventDefault(); }; addEventListener('keydown', tecla, true);
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; e.preventDefault(); fecha(); var f = acoes[b.getAttribute('data-x')]; if (f) f(); }); try { o.querySelector('.go,.fm-at').focus(); } catch (e) {} return o; }
  /* dentro do jogo 3D: tocou numa história fechada */
  function pedeCh(k, gid, hist, nome, op) { var d = load(), p = d.players.filter(function (x) { return x.g[k] === String(gid); })[0], mundo = k !== BL; if (!p) return op.abriu(); p = confereCh(p.id); if (abertaP(p, k, hist)) return op.abriu(); var c = p.ch, t;
    if (c.k > 0) { t = mundo ? 'Você tem uma chave! Quer abrir este mundo?' : 'Você tem uma chave! Quer abrir esta história?';
      winCh('<h2>' + CHAVE + ' ' + esc(nome) + '</h2><p>' + t + '</p><p class="fm-peq">' + (mundo ? 'O mundo fica aberto' : 'A história fica aberta') + ' para sempre.' + (c.k > 1 ? ' Você tem ' + c.k + ' chaves.' : '') + '</p><div class="fm-row"><button class="fm-b" data-x="0">Agora não</button><button class="fm-b go" data-x="1">Abrir</button></div>', nome, { 0: op.voltou, 1: function () { usaCh(p.id, k, hist) ? op.abriu() : op.voltou && op.voltou(); } }); }
    else { t = mundo ? 'Este mundo abre com uma chave. Aprenda alguma coisa nova para ganhar a sua!' : 'Esta história abre com uma chave. Aprenda alguma coisa nova para ganhar a sua!';
      winCh('<h2>' + CHAVE + ' ' + esc(nome) + '</h2><p>' + t + '</p>' + conta3(c) + '<p>' + faltam(c) + '</p>' + opcoes(p) + '<div class="fm-row"><button class="fm-b" data-x="0">Voltar</button></div>', nome, { 0: op.voltou }); }
    if (!op.quieto) falaCh(t); }

  /* ---------- senha dos pais: 4 números, só neste aparelho (não entra na cópia do progresso) ---------- */
  var mistura = function (sal, t) { var h = 2166136261, x = sal + ':' + t, i, j; for (j = 0; j < 500; j++) for (i = 0; i < x.length; i++) { h ^= x.charCodeAt(i) + j; h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  var lePin = function () { var o = read(PIN); return o && typeof o.h === 'string' && typeof o.s === 'string' ? o : null; };
  function poePin(t) { if (!/^\d{4}$/.test(t)) return false; var s = uid(); return write(PIN, { v: 1, s: s, h: mistura(s, t), n: 0, ate: 0, esq: 0 }); }
  function tiraPin() { try { localStorage.removeItem(PIN); } catch (e) {} }

  /* ---------- janelas ---------- */
  var CSS = '.fm-ov{-webkit-text-size-adjust:100%;text-size-adjust:100%;position:fixed;top: 0; right: 0; bottom: 0; left: 0;z-index:10000;background:rgba(20,30,60,.62);display:grid;place-items:center;overflow:auto; -webkit-overflow-scrolling: touch;padding:max(10px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px)); height: 100%; box-sizing: border-box; }'
    + '.fm-card{background:#FFF9EE;color:#3A2A1C;border-radius:26px;padding:18px 22px;width:min(560px,100%);box-shadow:0 10px 0 #8E5A2B;font:800 17px/1.35 Nunito,system-ui,sans-serif;display:grid;gap:10px;box-sizing:border-box;text-align:left}'
    + '.fm-card *{box-sizing:border-box}.fm-card h2{margin:0;font:800 27px/1.1 "Baloo 2",system-ui,sans-serif}.fm-card p{margin:0}.fm-card label{display:grid;gap:4px}'
    + '.fm-card input{font:800 20px Nunito,system-ui,sans-serif;padding:8px 14px;border-radius:14px;border:3px solid #D9C3A0;background:#fff;color:#3A2A1C;width:100%;min-height:46px}'
    + '.fm-pick > * { margin: calc(6px / 2) calc(6px / 2); } .fm-pick {display:flex;flex-wrap:wrap;}.fm-pick button{font:800 21px Nunito,system-ui,sans-serif;min-width:46px;height:46px;border-radius:14px;border:3px solid #D9C3A0;background:#fff;color:#3A2A1C;padding:0 6px;cursor:pointer}.fm-pick button.on{border-color:#D9761E;background:#FFE7C7}'
    + '.fm-row > * { margin: calc(10px / 2) calc(10px / 2); } .fm-row {display:flex;;justify-content:flex-end;flex-wrap:wrap}.fm-b{font:800 19px "Baloo 2",system-ui,sans-serif;border:0;border-radius:16px;padding:8px 20px;min-height:46px;cursor:pointer;background:#EADBC0;color:#3A2A1C;text-decoration:none;display:inline-flex;align-items:center}.fm-b.go{background:#2E8B3D;color:#fff}'
    + '.fm-card input.fm-pin{-webkit-text-security:disc;letter-spacing:8px;max-width:170px}.fm-link{font:800 16px Nunito,system-ui,sans-serif;background:none;border:0;color:#1F5F8B;text-decoration:underline;min-height:44px;padding:0;margin-right:auto;cursor:pointer}'
    + '.fm-avi{position:fixed;top:max(10px,env(safe-area-inset-top,0px));left:50%;-webkit-transform:translateX(-50%);transform:translateX(-50%);z-index:9998;pointer-events:none;box-sizing:border-box;max-width:92%;background:#FFF3C4;color:#3A2A1C;border:3px solid #D9761E;border-radius:18px;padding:8px 18px;font:800 18px/1.25 "Baloo 2",system-ui,sans-serif;text-align:center}'
    + '.fm-card .fm-err{color:#B3261E}.fm-card .fm-err:empty{display:none}'
    + '.fm-chv{width:38px;height:38px;vertical-align:middle;flex:none}.fm-peq{font-size:15px;color:#6E5843}.fm-ats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));grid-gap:8px}.fm-at{display:block;text-align:left;text-decoration:none;font:inherit;color:#3A2A1C;background:#fff;border:3px solid #E0A814;border-radius:18px;padding:9px 14px;min-height:62px;cursor:pointer}.fm-at b{display:block;font:800 19px/1.15 "Baloo 2",system-ui,sans-serif}.fm-at small{font-size:14px;color:#6E5843}.fm-at:focus,.fm-ch .fm-b:focus{outline:4px solid #1F6B9C;outline-offset:2px}'
    + '.fm-pts i{display:inline-block;width:30px;height:30px;border-radius:50%;border:3px solid #D9C3A0;background:#fff;margin-right:8px}.fm-pts i.ok{background:#F6C02F;border-color:#C98A0C}.fm-festa{text-align:center}.fm-festa svg{width:120px;height:120px;animation:fm-chv .8s cubic-bezier(.2,1.5,.4,1)}@keyframes fm-chv{from{transform:scale(.2) rotate(-90deg)}}@media(prefers-reduced-motion:reduce){.fm-festa svg{animation:none}}'
    + '.fm-avi svg{width:28px;height:28px}#familia .fm-cv{padding:2px 14px 2px 8px;background:#FFF6DA;border-color:#E0A814}#familia .fm-cv svg{width:30px;height:30px}#familia .fm-cv.tem{background:#BFF0B0;border-color:#4F9A3A}'
    + '@media(max-height:520px) and (min-width:600px){#familia.com-cv .fm-cv{order:-2}#familia.com-cv .fm-p.on{order:-1}}@media(max-height:520px) and (min-width:600px) and (max-width:780px){#familia.com-cv .fm-p{font-size:14px;padding:2px 9px 2px 6px;gap:3px}#familia .fm-cv svg{width:22px;height:22px}}'
    + '@media(max-height:480px){.fm-ch .fm-card{padding:10px 16px}.fm-at{padding:5px 12px;min-height:50px}.fm-at b{font-size:17px}.fm-festa svg{width:84px;height:84px}.fm-pts i{width:22px;height:22px}}'
    + '@media(max-height:480px){.fm-card{gap:6px;padding:12px 18px;width:min(720px,100%)}.fm-card h2{font-size:22px}.fm-pick button{height:44px;min-width:44px;font-size:19px}}';
  function css() { if (document.getElementById('fm-css')) return; var s = document.createElement('style'); s.id = 'fm-css'; s.textContent = CSS; document.head.appendChild(s); }
  function win(html, label) { css(); var o = document.createElement('div'); o.className = 'fm-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', label); o.innerHTML = '<div class="fm-card">' + html + '</div>'; document.body.appendChild(o);
    ['pointerdown', 'click', 'keydown'].forEach(function (e) { o.addEventListener(e, function (ev) { ev.stopPropagation(); }); }); return o; }
  /* Só para adultos: a senha dos pais, se houver; se não, uma conta de cabeça acima do que os jogos ensinam. */
  function gate(done, back) { if (lePin()) senha(done, back); else conta(done, back); }
  var DIA = 864e5, quando = function (t) { var x = new Date(t), z = function (n) { return ('0' + n).slice(-2); }; return z(x.getDate()) + '/' + z(x.getMonth() + 1) + ' às ' + z(x.getHours()) + 'h' + z(x.getMinutes()); };
  function senha(done, back) { var o = win('<h2>Só para adultos</h2><p id="fm-q">Digite a senha dos pais.</p><input id="fm-a" class="fm-pin" type="tel" inputmode="numeric" autocomplete="off" maxlength="4" aria-labelledby="fm-q"><p class="fm-err" role="alert"></p><p class="fm-esq"></p><div class="fm-row"><button class="fm-link" data-x="e"></button><button class="fm-b" data-x="0">Voltar</button><button class="fm-b go" data-x="1">Entrar</button></div>', 'Senha dos pais');
    var q = function (s) { return o.querySelector(s); }, err = function (t) { q('.fm-err').textContent = t; q('#fm-a').value = ''; }, perto = false;
    /* esqueceu: só dá para trocar um dia depois, para a criança não trocar sozinha; o pedido fica à vista de quem abrir */
    var esq = function () { var p = lePin(), t = p && +p.esq || 0, pode = t && Date.now() - t >= DIA; q('[data-x="e"]').textContent = pode ? 'Criar outra senha' : t ? '' : perto ? 'Pedir para trocar' : 'Esqueci a senha'; q('[data-x="e"]').style.display = t && !pode ? 'none' : '';
      q('.fm-esq').textContent = pode ? 'Já dá para criar outra senha.' : t ? 'Alguém pediu para trocar a senha. Dá para trocar a partir de ' + quando(t + DIA) + '. Entrar com a senha cancela o pedido.' : perto ? 'Para a criança não trocar sozinha, a senha só pode ser trocada daqui a 24 horas.' : ''; };
    var ok = function () { var p = lePin(), v = q('#fm-a').value.trim(), resta = p ? +p.ate - Date.now() : 0; if (!p) { o.remove(); done(); return; }
      if (resta > 0 && resta <= 6e4) return err('Muitas tentativas. Espere 1 minuto.');
      if (mistura(p.s, v) === p.h) { p.n = p.ate = p.esq = 0; write(PIN, p); o.remove(); done(); return; }
      if (!/^\d{4}$/.test(v)) return err('A senha tem 4 números.');
      p.n = (+p.n || 0) + 1; if (p.n % 5 === 0) p.ate = Date.now() + 6e4; write(PIN, p); err(p.n % 5 === 0 ? 'Muitas tentativas. Espere 1 minuto.' : 'Não é essa senha.'); };
    esq(); o.addEventListener('click', function (e) { var x = e.target.getAttribute('data-x'), p = lePin(); if (x === '0') { o.remove(); if (back) back(); } else if (x === '1') ok();
      else if (x === 'e' && p) { if (p.esq && Date.now() - p.esq >= DIA) { o.remove(); conta(function () { tiraPin(); novaSenha(done); }, back); } else if (perto) { p.esq = Date.now(); write(PIN, p); esq(); } else { perto = true; esq(); } } });
    q('#fm-a').addEventListener('keydown', function (e) { if (e.key === 'Enter') ok(); }); }
  function novaSenha(done) { var o = win('<h2>Nova senha dos pais</h2><label>4 números que as crianças não adivinhem<input id="fm-a" type="tel" inputmode="numeric" autocomplete="off" maxlength="4"></label><p class="fm-err" role="alert"></p><div class="fm-row"><button class="fm-b" data-x="0">Sem senha</button><button class="fm-b go" data-x="1">Guardar</button></div>', 'Nova senha dos pais');
    o.addEventListener('click', function (e) { var x = e.target.getAttribute('data-x'); if (x === '1' && !poePin(o.querySelector('#fm-a').value.trim())) { o.querySelector('.fm-err').textContent = 'Digite 4 números.'; return; } if (x) { o.remove(); done(); } }); }
  function conta(done, back) { var a, b, o = win('<h2>Só para adultos</h2><p id="fm-q"></p><input id="fm-a" inputmode="numeric" autocomplete="off" maxlength="4" aria-labelledby="fm-q"><p class="fm-err" role="alert"></p><div class="fm-row"><button class="fm-b" data-x="0">Voltar</button><button class="fm-b go" data-x="1">Entrar</button></div>', 'Só para adultos');
    var nova = function () { a = 13 + Math.floor(Math.random() * 7); b = 6 + Math.floor(Math.random() * 4); o.querySelector('#fm-q').textContent = 'Quanto é ' + a + ' × ' + b + '?'; o.querySelector('#fm-a').value = ''; };
    var ok = function () { if (+o.querySelector('#fm-a').value === a * b) { o.remove(); done(); } else { nova(); o.querySelector('.fm-err').textContent = 'Não é isso. Tente esta outra conta.'; } };
    nova(); o.addEventListener('click', function (e) { var x = e.target.getAttribute('data-x'); if (x === '0') { o.remove(); if (back) back(); } else if (x === '1') ok(); });
    o.querySelector('#fm-a').addEventListener('keydown', function (e) { if (e.key === 'Enter') ok(); }); }
  function descanso(p, onMais) { var geral = faltaTotal(load()) <= 0, o = win('<h2>🌙 Hora de descansar, ' + esc(p.name) + '!</h2><p>O tempo de jogo de hoje ' + (geral ? 'neste aparelho ' : '') + 'acabou. Seu progresso está guardado. Que tal desenhar, correr ou ler um livro?</p><p>Amanhã tem mais!</p><div class="fm-row"><button class="fm-b" data-x="m">Adulto: mais 15 minutos</button><a class="fm-b go" href="' + MENU + esc(BLK ? (/[?&]mute=1\b/.test(location.search) ? '?mute=1' : '') : location.search) + '">🏠 Voltar ao menu</a></div>', 'Hora de descansar');
    try { speechSynthesis.cancel(); } catch (e) {} if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    /* com a janela aberta, o teclado não chega ao jogo */
    var tecla = function (e) { if (document.body.contains(o) && !(e.target.closest && e.target.closest('.fm-ov'))) { e.stopImmediatePropagation(); if (e.key !== 'Tab') e.preventDefault(); } };
    addEventListener('keydown', tecla, true);
    o.addEventListener('click', function (e) { if (e.target.getAttribute('data-x') !== 'm') return; o.style.display = 'none'; gate(function () { o.remove(); mais(p.id); if (onMais) onMais(); }, function () { o.style.display = ''; }); }); return o; }
  /* mais 15 minutos a partir de agora, no limite da criança e no do aparelho */
  function mais(id) { var d = load(), u = read(USO) || {}, t = day(), p = d.players.filter(function (x) { return x.id === id; })[0], l = limDe(d, p); u[t] = u[t] || {};
    var da = function (k, lim, usado) { if (!lim) return; u[t][k] = u[t][k] || {}; u[t][k]._mais = Math.max(+u[t][k]._mais || 0, Math.ceil(usado / 60) - lim + 15); };
    da(id, l, secs(id)); da('_mais', d.total, todos()); write(USO, u); }
  var avisado = {};
  function avisa(seg, chave) { var m = seg <= 60 ? 1 : seg <= 300 ? 5 : 0; if (!m) return; chave = 'fm-aviso|' + day() + '|' + chave + '|' + m; try { if (avisado[chave] || sessionStorage.getItem(chave)) return; sessionStorage.setItem(chave, '1'); } catch (e) {} avisado[chave] = 1;
    css(); var n = Math.max(1, Math.ceil(seg / 60)), o = document.createElement('div'); o.className = 'fm-avi'; o.setAttribute('role', 'status'); o.textContent = '⏳ ' + (n === 1 ? 'Falta 1 minuto. Hora de terminar!' : 'Faltam ' + n + ' minutos de jogo hoje.'); document.body.appendChild(o); setTimeout(function () { o.remove(); }, 8000); }
  /* depois do primeiro jogador: o limite já começa ligado, e um adulto pode mudar */
  function apresenta(done) { var d = load(); if (d.limit || d.total) return done(); d.limit = 30; save(d);
    var o = win('<h2>👪 Agora, um adulto</h2><p>O jogo começa com <b>30 minutos por dia</b> para cada criança. Quando o tempo acaba, os jogos param até o dia seguinte.</p><p>Dá para mudar quando quiser, na Área dos Pais.</p><div class="fm-row"><button class="fm-b" data-x="1">Adulto: mudar ou criar senha</button><button class="fm-b go" data-x="0">Deixar 30 minutos</button></div>', 'Tempo de jogo por dia');
    o.addEventListener('click', function (e) { var x = e.target.getAttribute('data-x'); if (x === '0') { o.remove(); done(); } else if (x === '1') { o.style.display = 'none'; gate(function () { o.remove(); ajusta(done); }, function () { o.style.display = ''; }); } }); }
  function ajusta(done) { var m = load().limit, o = win('<h2>Tempo de jogo por dia</h2><div class="fm-pick" role="group" aria-label="Minutos por dia">' + LIMS.slice(1).concat(0).map(function (a) { return '<button data-v="' + a + '"' + (a === m ? ' class="on"' : '') + ' aria-pressed="' + (a === m) + '">' + (a ? a + ' min' : 'Sem limite') + '</button>'; }).join('') + '</div><label>Senha dos pais: 4 números (pode deixar em branco)<input id="fm-a" type="tel" inputmode="numeric" autocomplete="off" maxlength="4"></label><p class="fm-err" role="alert"></p><div class="fm-row"><button class="fm-b go" data-x="1">Pronto ▶</button></div>', 'Tempo de jogo por dia');
    o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-v')) { m = +b.getAttribute('data-v'); [].forEach.call(o.querySelectorAll('[data-v]'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); return; }
      var s = o.querySelector('#fm-a').value.trim(); if (s && !poePin(s)) { o.querySelector('.fm-err').textContent = 'A senha tem 4 números.'; return; } var d = load(); d.limit = m; save(d); o.remove(); done(); }); }
  /* o segundo jogador em diante só com um adulto: senão, bastaria criar outro para ganhar tempo novo */
  function novo(done) { if (load().players.length) gate(function () { cria(done); }); else cria(function (p) { apresenta(function () { if (done) done(p); }); }); }
  function cria(done) { var age = 0, av = AVS[0], o = win('<h2>Novo jogador</h2><label>Nome ou apelido<input id="fm-n" maxlength="14" autocomplete="off" enterkeyhint="done"></label><p>Quantos anos?</p><div class="fm-pick" data-k="a">' + [6, 7, 8, 9, 10, 11, 12].map(function (a) { return '<button data-v="' + a + '" aria-label="' + a + ' anos">' + a + '</button>'; }).join('') + '</div><p>Escolha um bichinho</p><div class="fm-pick" data-k="v">' + AVS.map(function (a, i) { return '<button data-v="' + a + '"' + (i ? '' : ' class="on"') + '>' + a + '</button>'; }).join('') + '</div><p class="fm-err" role="alert"></p><div class="fm-row"><button class="fm-b" data-x="0">Cancelar</button><button class="fm-b go" data-x="1">Pronto ▶</button></div>', 'Novo jogador');
    var err = function (t) { o.querySelector('.fm-err').textContent = t; };
    o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var g = b.closest('.fm-pick');
      if (g) { g.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); if (g.getAttribute('data-k') === 'a') age = +b.getAttribute('data-v'); else av = b.getAttribute('data-v'); err(''); return; }
      if (b.getAttribute('data-x') === '0') return o.remove();
      var nm = clean(o.querySelector('#fm-n').value); if (!nm) return err('Escreva o nome ou apelido.'); if (!age) return err('Escolha a idade.');
      if (load().players.some(function (p) { return norm(p.name) === norm(nm); })) return err('Já existe um jogador com esse nome.');
      var p = addPlayer(nm, age, av); o.remove(); if (done) done(p); });
    o.querySelector('#fm-n').addEventListener('input', function () { err(''); });
    o.querySelector('#fm-n').addEventListener('keydown', function (e) { if (e.key === 'Enter') e.target.blur(); });
    if (matchMedia('(hover: hover)').matches) o.querySelector('#fm-n').focus(); }

  /* ---------- dentro de um jogo ---------- */
  function noJogo(file) { var k = GAMES[file].k, d = load(), p = cur(d), gid = p ? ensure(d, p, k) : null; window.Familia.aqui = gid; var em3d = file === 'blocos.html' || file === 'jesusblox.html', manda = function (w) { if (em3d && w && frio(confereCh(w.id))) { location.replace(MENU + location.search); return true; } }; if (manda(p)) return;
    addEventListener('load', function () {
      var aberto = null, jafoi = over(d, p);
      if (gid && !jafoi) { var n = 0, t = setInterval(function () { var b = Array.prototype.filter.call(document.querySelectorAll('[data-act="pick"],[data-act="pickProfile"]'), function (x) { return x.getAttribute('data-id') === gid; })[0];
        if (b && b.getClientRects().length) { clearInterval(t); b.click(); } else if (++n > (file === 'jesusblox.html' ? 400 : file === 'blocos.html' ? 200 : 15)) clearInterval(t); }, 100); }
      /* trocar de jogador dentro do jogo vale também para o menu */
      document.addEventListener('click', function (e) { if (!e.isTrusted || !e.target.closest || !e.target.closest('[data-act="pick"],[data-act="pickProfile"]')) return;
        setTimeout(function () { var f = load(), db = read(k), w = db && f.players.filter(function (x) { return x.g[k] && x.g[k] === String(db.cur); })[0]; if (w && w.id !== f.cur) { f.cur = w.id; save(f); manda(w); } }, 300); }, true);
      var last = Date.now(), touch = function () { last = Date.now(); };
      ['pointerdown', 'pointermove', 'keydown'].forEach(function (e) { addEventListener(e, touch, { capture: true, passive: true }); });
      /* no Programar cada fase é uma página: ao sair, soma os segundos que faltavam para a próxima contagem */
      var conta = Date.now(); if (BLK) addEventListener('pagehide', function () { var f = load(), w = cur(f), s = Math.round((Date.now() - conta) / 1000); if (w && !aberto && !document.hidden && s > 0 && s <= 12 && Date.now() - last < 120000) { conta = Date.now(); addUso(w.id, file, s); } });
      /* acabou o tempo: a janela cobre o jogo e, se ninguém liberar em 1 minuto, volta ao menu (assim o jogo e a música param) */
      var fecha = function (w, depois) { var n = 0; aberto = descanso(w, function () { clearInterval(t); aberto = null; if (depois) depois(); }); var o = aberto, t = setInterval(function () { if (!document.body.contains(o)) document.body.appendChild(o);   /* o Programar redesenha a página inteira e levaria a janela junto */
        if (o.style.display === 'none') { n = 0; return; } if (++n >= 240) { clearInterval(t); location.href = o.querySelector('a').href; } }, 250); };
      if (jafoi) fecha(p, function () { location.reload(); });
      setInterval(function () { conta = Date.now();
        if (document.hidden) return; var f = load(), db = read(k), who = db && f.players.filter(function (x) { return x.g[k] && x.g[k] === String(db.cur); })[0] || cur(f); if (!who) return;
        if (!aberto && Date.now() - last < 120000) addUso(who.id, file, 10);
        if (!aberto) { var r = falta(f, who); if (r <= 0) fecha(who); else avisa(r, who.id + extra(who.id) + '.' + extra('_mais')); }
      }, 10000);
    }); }

  /* ---------- no menu ---------- */
  /* no menu: o aquecimento antes dos jogos 3D, a contagem e a festa da chave */
  function aqueceWin(p) { var t = 'Primeiro, o aquecimento do dia! Faça uma atividade, e os dois jogos de aventura abrem para você.'; winCh('<h2>' + SOL + ' Aquecimento do dia</h2><p>' + t + '</p>' + opcoes(p) + '<div class="fm-row"><button class="fm-b" data-x="0">Voltar</button></div>', 'Aquecimento do dia', {}); falaCh(t); }
  var vai3d = function (p) { return ['blocos.html', 'jesusblox.html'].filter(function (f) { return fechadas(p, GAMES[f].k) > 0 && document.querySelector('.game[data-href="' + f + '"]'); }); };
  var irPara = function (f) { return function () { var a = document.querySelector('.game[data-href="' + f + '"]'); if (a) a.click(); }; };
  function chavesWin(p, festa) { var c = p.ch, L = vai3d(p), t = festa ? 'Você ganhou uma chave! Escolha uma história nova para abrir.' : c.k ? 'Você tem ' + (c.k === 1 ? '1 chave' : c.k + ' chaves') + '. Escolha uma história nova para abrir.' : 'Aprenda coisas novas para ganhar chaves e abrir histórias.', ac = {}; L.forEach(function (f) { ac[f] = irPara(f); });
    winCh('<h2>' + (festa ? '' : CHAVE) + ' ' + (festa ? 'Você ganhou uma chave!' : 'Suas chaves') + '</h2>' + (festa ? '<div class="fm-festa">' + CHAVE + '</div><p>Escolha uma história nova para abrir.</p>' : '<p>' + t + '</p>')
      + (c.k ? '<div class="fm-ats">' + L.map(function (f) { return '<button class="fm-at" data-x="' + f + '"><b>' + GAMES[f].n + '</b><small>Abrir com a chave</small></button>'; }).join('') + '</div>' : conta3(c) + '<p>' + faltam(c) + '</p>' + opcoes(p)) + '<div class="fm-row"><button class="fm-b" data-x="0">' + (c.k ? 'Depois' : 'Voltar') + '</button></div>', 'Suas chaves', ac); falaCh(c.k && !festa ? 'Escolha uma história nova para abrir.' : t); }
  function fichaMenu(d) { var p = cur(d); if (!ligado(p)) return ''; if (frio(p)) return '<button class="fm-p fm-cv" data-ch="1">' + SOL + 'Aquecimento</button>'; if (!restam(p)) return ''; var c = p.ch;
    return '<button class="fm-p fm-cv' + (c.k ? ' tem' : '') + '" data-ch="1" aria-label="Suas chaves: ' + c.k + '. ' + c.c + ' de ' + c.n + ' atividades para a próxima.">' + CHAVE + (c.k ? '<b>' + c.k + '</b>' : c.c + ' de ' + c.n) + '</button>'; }
  function festeja() { var d = load(), p = cur(d); if (!ligado(p) || over(d, p) || document.hidden || document.querySelector('.fm-ov,.ms-ov')) return; var c = p.ch;
    if (c.qa) { c.qa = 0; save(d); var t = 'Aquecimento feito! Os jogos de aventura estão abertos.', o = document.createElement('div'); o.className = 'fm-avi'; o.setAttribute('role', 'status'); o.innerHTML = SOL + ' ' + t; document.body.appendChild(o); setTimeout(function () { o.remove(); }, 6000); if (!c.nv) falaCh(t); }
    if (c.nv && c.k && vai3d(p).length) { c.nv = 0; save(d); chavesWin(p, true); } }
  function noMenu() { var box = document.getElementById('familia'); if (!box) return; css(); var antes = '';
    var draw = function () { var d = load(); antes = JSON.stringify(d.players) + d.cur;
      box.innerHTML = '<span class="fm-t">' + (d.players.length ? 'Quem vai brincar?' : 'Crie o seu jogador:') + '</span>' + d.players.map(function (p) { return '<button class="fm-p' + (p.id === d.cur ? ' on' : '') + '" data-p="' + esc(p.id) + '" aria-pressed="' + (p.id === d.cur) + '"><i aria-hidden="true">' + p.av + '</i>' + esc(p.name) + '</button>'; }).join('') + (d.players.length < MAX ? '<button class="fm-p add" data-p="+" aria-label="Novo jogador">＋' + (d.players.length ? '' : ' Novo jogador') + '</button>' : '') + fichaMenu(d); box.classList.toggle('com-cv', !!box.querySelector('.fm-cv')); box.scrollLeft = 0; };
    var olha = function () { var d = load(); if (d.cur) confereCh(d.cur); };
    olha(); draw();
    box.addEventListener('click', function (e) { if (e.target.closest('[data-ch]')) { var q = cur(load()); if (ligado(q)) frio(q) ? aqueceWin(q) : chavesWin(q); return; } var b = e.target.closest('[data-p]'); if (!b) return; var id = b.getAttribute('data-p'); if (id === '+') return novo(draw); var d = load(); if (!d.players.some(function (p) { return p.id === id; })) { draw(); return; } d.cur = id; save(d); olha(); draw(); });
    document.querySelector('.games').addEventListener('click', function (e) { var a = e.target.closest('a.game'); if (!a) return; var d = load(), p = cur(d);
      if (over(d, p)) { e.preventDefault(); descanso(p); return; }
      if (p && (a.getAttribute('data-href') === 'blocos.html' || a.getAttribute('data-href') === 'jesusblox.html') && frio(p = confereCh(p.id))) { e.preventDefault(); aqueceWin(p); return; }
      if (!p) { e.preventDefault(); if (d.players.length === 1) { d.cur = d.players[0].id; save(d); location.href = a.href; } else if (!d.players.length) novo(function () { location.href = a.href; }); else { box.classList.remove('fm-pisca'); void box.offsetWidth; box.classList.add('fm-pisca'); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } });
    /* no app, o progresso guardado pode chegar um instante depois da página */
    var n = 0, t = setInterval(function () { var d = load(); if (JSON.stringify(d.players.map(function (p) { return p.name; })) !== JSON.stringify(JSON.parse(antes.slice(0, antes.lastIndexOf(']') + 1)).map(function (p) { return p.name; }))) draw(); if (++n > 8) clearInterval(t); }, 400);
    var ficha = function () { olha(); var a = fichaMenu(load()), b = box.querySelector('[data-ch]'); if (!!a !== !!b || a && b.outerHTML.replace(/<svg.*?<\/svg>/, '') !== a.replace(/<svg.*?<\/svg>/, '')) draw(); };
    var m = 0, fs = setInterval(function () { if (m++ < 6) ficha(); festeja(); if (m > 40) clearInterval(fs); }, 1300);   /* a festa espera a Missão do dia fechar */
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { ficha(); setTimeout(festeja, 600); } });
  }
  /* voltou pelo botão do navegador: a página congelada teria o progresso velho e salvaria por cima */
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });

  window.Familia = { load: load, save: save, cur: cur, ensure: ensure, add: addPlayer, edit: editPlayer, remove: removePlayer, gate: gate, secs: secs, day: day, uso: function () { return read(USO) || {}; }, profs: profs, GAMES: GAMES, esc: esc, novo: novo, over: over, falta: falta, limDe: limDe, todos: todos, more: mais, LIMS: LIMS, TOTS: TOTS, temSenha: function () { return !!lePin(); }, poeSenha: poePin, tiraSenha: tiraPin, MAX: MAX,
    CUSTOS: CUSTOS, TEM3D: TEM3D, ligaChaves: ligaCh, confereChaves: confereCh, restam: restam, pedeChave: pedeCh,
    /* para os jogos 3D: a história está aberta para a criança gid? q é a ficha dela em memória */
    aberta: function (k, gid, id, q) { return abertaP(load().players.filter(function (x) { return x.g[k] === String(gid); })[0], k, id, q); },
    comChaves: function (k, gid) { var p = load().players.filter(function (x) { return x.g[k] === String(gid); })[0]; return TEM3D && p && p.ch && p.ch.n ? { k: p.ch.k } : null; } };
  var file = BLK ? 'blockly/index.html' : location.pathname.split('/').pop() || 'index.html';
  if (BLK || !GAMES[file]) migraProg();
  if (GAMES[file]) noJogo(file);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', noMenu); else noMenu();
})();
