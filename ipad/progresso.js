/* Cópia do progresso e resumo da semana (Área dos Pais).
   A cópia é um texto: "ARCA1:<bytes>:<sha-256>:<dados compactados em base64>:FIM". O mesmo texto vai no arquivo ou no código de copiar e colar.
   Nada é enviado: o arquivo ou o código só vai para onde o adulto mandar. Escrito para funcionar também no iPad com iOS 12. */
(function () {
  'use strict';
  var F = window.Familia; if (!F) return;
  var KEYS = ['piupiu.v1', 'engenhoca.v1', 'caravana.v1', 'biblia.v1', 'trilha.v1', 'blocos.v1', 'jesusblox.v1', 'programar.v1', 'familia.v1', 'familia.uso.v1', 'missao.v1'];   /* igual a KEYS de tools/build_app.py, menos a senha dos pais (familia.pin.v1), que fica só no aparelho */
  var FORMATO = 1, ANTES = 'progresso.antes.v1', MAX_TEXTO = 8e6, MAX_BYTES = 16e6, esc = F.esc;
  var NOME = { 'familia.v1': 'cadastro das crianças', 'familia.uso.v1': 'tempo de jogo', 'missao.v1': 'Missão do dia' };
  Object.keys(F.GAMES).forEach(function (f) { NOME[F.GAMES[f].k] = F.GAMES[f].n; });
  var tem = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var obj = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); };
  var erro = function (t) { var e = new Error(t); e.claro = true; return e; };

  /* ---------- texto <-> bytes, compactação (LZW) e SHA-256 ---------- */
  function bytesDe(s) { var o = new Uint8Array(s.length * 3), n = 0;   /* cada unidade UTF-16 sozinha: não perde nem emoji cortado no meio */
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c < 128) o[n++] = c; else if (c < 2048) { o[n++] = 192 | c >> 6; o[n++] = 128 | c & 63; } else { o[n++] = 224 | c >> 12; o[n++] = 128 | c >> 6 & 63; o[n++] = 128 | c & 63; } }
    return o.subarray(0, n); }
  function textoDe(b) { var p = [], a = [], i = 0; while (i < b.length) { var c = b[i++]; if (c > 127) c = c < 224 ? (c & 31) << 6 | b[i++] & 63 : (c & 15) << 12 | (b[i++] & 63) << 6 | b[i++] & 63; a.push(c); if (a.length === 8192) { p.push(String.fromCharCode.apply(null, a)); a = []; } }
    p.push(String.fromCharCode.apply(null, a)); return p.join(''); }
  var LIM = 65536 - 256, bits = function (n) { var w = 9; while (n >> w) w++; return w; };
  function aperta(b) { var d = new Map(), k = 0, w = -1, out = new Uint8Array(b.length * 2 + 16), n = 0, ac = 0, q = 0;
    var poe = function (c) { var l = bits(255 + k); ac = ac << l | c; q += l; while (q >= 8) { q -= 8; out[n++] = ac >> q & 255; } ac &= (1 << q) - 1; };
    for (var i = 0; i < b.length; i++) { if (w < 0) { w = b[i]; continue; } var x = w * 256 + b[i], y = d.get(x); if (y !== undefined) { w = y; continue; } poe(w); k++; if (k === LIM) { d = new Map(); k = 0; } else d.set(x, 255 + k); w = b[i]; }
    if (w >= 0) poe(w); if (q) out[n++] = ac << 8 - q & 255; return out.subarray(0, n); }
  function solta(z, total) { var out = new Uint8Array(total), n = 0, k = 0, i = 0, ac = 0, q = 0, ini = new Int32Array(65536), tam = new Int32Array(65536), pi = 0, pt = 0;
    while (n < total) { var l = bits(255 + k); while (q < l) { if (i >= z.length) throw 0; ac = ac << 8 | z[i++]; q += 8; } q -= l; var c = ac >> q; ac &= (1 << q) - 1;
      var s = n, t, j;
      if (k) { ini[255 + k] = pi; tam[255 + k] = pt + 1; }   /* a entrada nova é a anterior mais a primeira letra desta, que vem logo depois dela na saída */
      if (c < 256) { out[n++] = c; t = 1; } else { if (c > 255 + k) throw 0; t = tam[c]; if (n + t > total) throw 0; for (j = 0; j < t; j++) out[n++] = out[ini[c] + j]; }
      pi = s; pt = t; k++; if (k === LIM) k = 0; }
    return out; }
  var K256 = [], H256 = []; (function () { var n = 2, p = [], f = function (x) { return (x - Math.floor(x)) * 4294967296 | 0; }; while (p.length < 64) { if (p.every(function (q) { return n % q; })) { if (p.length < 8) H256.push(f(Math.sqrt(n))); K256.push(f(Math.pow(n, 1 / 3))); p.push(n); } n++; } })();
  function sha(b) { var h = H256.slice(), L = b.length, m = new Uint8Array((L + 72 >> 6) << 6), w = new Int32Array(64), r = function (x, n) { return x >>> n | x << 32 - n; };
    m.set(b); m[L] = 128; var v = new DataView(m.buffer); v.setUint32(m.length - 8, Math.floor(L / 536870912)); v.setUint32(m.length - 4, L << 3 >>> 0);
    for (var o = 0; o < m.length; o += 64) { var i, a = h[0], B = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], H = h[7];
      for (i = 0; i < 64; i++) { if (i < 16) w[i] = v.getInt32(o + i * 4); else { var x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (r(x, 7) ^ r(x, 18) ^ x >>> 3) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ y >>> 10) | 0; }
        var t1 = H + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + K256[i] + w[i] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & B ^ a & c ^ B & c) | 0; H = g; g = f; f = e; e = d + t1 | 0; d = c; c = B; B = a; a = t1 + t2 | 0; }
      h = [h[0] + a | 0, h[1] + B | 0, h[2] + c | 0, h[3] + d | 0, h[4] + e | 0, h[5] + f | 0, h[6] + g | 0, h[7] + H | 0]; }
    return h.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join(''); }
  function b64(b) { var p = []; for (var i = 0; i < b.length; i += 6144) p.push(btoa(String.fromCharCode.apply(null, b.subarray(i, i + 6144)))); return p.join(''); }
  function deb64(t) { var s = atob(t), o = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }

  function codigo(dados, quando) { var b = bytesDe(JSON.stringify({ app: 'arca-do-saber', formato: FORMATO, quando: quando, dados: dados })); return 'ARCA' + FORMATO + ':' + b.length + ':' + sha(b) + ':' + b64(aperta(b)) + ':FIM'; }
  /* Confere a embalagem: é da Arca, veio inteiro e não mudou. Devolve { quando, dados: { chave: texto } }. */
  function abre(t) { t = String(t || ''); if (t.length > MAX_TEXTO) throw erro('Este arquivo é grande demais para ser uma cópia da Arca do Saber.');
    var i = t.search(/ARCA\d{1,3}:/); if (i < 0) throw erro('Isto não é uma cópia do progresso da Arca do Saber.');
    t = t.slice(i).replace(/[\s\u200B\u200C\u200D\u2060\uFEFF]+/g, ''); var p = t.split(':'), ruim = 'Esta cópia está estragada: o conteúdo mudou depois de salvo.';
    if (+p[0].slice(4) > FORMATO) throw erro('Esta cópia foi feita por uma versão mais nova da Arca do Saber. Atualize o app neste aparelho e tente de novo.');
    if (p.length < 5 || p[4].slice(0, 3) !== 'FIM') throw erro('Esta cópia está incompleta: o final não veio. Copie de novo, até a palavra FIM.');
    var n = +p[1], b, d; if (!/^\d{1,9}$/.test(p[1]) || !/^[0-9a-f]{64}$/.test(p[2])) throw erro(ruim);
    if (n > MAX_BYTES) throw erro('Este arquivo é grande demais para ser uma cópia da Arca do Saber.');
    try { b = solta(deb64(p[3]), n); } catch (e) { throw erro(ruim); }
    if (sha(b) !== p[2]) throw erro(ruim);
    try { d = JSON.parse(textoDe(b)); } catch (e) { throw erro(ruim); }
    if (!obj(d) || d.app !== 'arca-do-saber' || !obj(d.dados)) throw erro('Isto não é uma cópia do progresso da Arca do Saber.');
    if (d.formato !== FORMATO) throw erro('Esta cópia usa um formato que este app não conhece.');
    if (typeof d.quando !== 'string' || isNaN(new Date(d.quando).getTime())) throw erro(ruim);
    return { quando: d.quando, dados: d.dados }; }

  /* ---------- conferência do que está dentro ---------- */
  var ID = /^[\w.\-]{1,60}$/, ARQ = /^(puzzle|maze|bird|turtle|movie|music)\d{1,3}$|^bq-(rascunho-[a-z]+\d{1,3}|maze-pele)$/;
  var PERIGO = /<\s*\/?\s*(script|iframe|img|svg|object|embed|link|style|foreignobject|html|body|form|input|video|audio|base|meta)\b|<[^>]*\son\w+\s*=|javascript:/i;
  /* O cadastro e os jogos têm a forma certa? (o arquivo pode ter sido montado por qualquer pessoa) */
  function forma(k, o) { if (!obj(o)) return false; var lista = function (l, max) { return Array.isArray(l) && l.length <= max && l.every(function (q) { return obj(q) && (typeof q.id === 'string' || typeof q.id === 'number') && ID.test(String(q.id)); }); };
    if (o.cur !== undefined && o.cur !== null && !ID.test(String(o.cur))) return false;
    if (k === 'familia.v1') return lista(o.players, F.MAX) && o.players.every(function (p) { return typeof p.name === 'string' && (p.g === undefined || obj(p.g) && Object.keys(p.g).every(function (j) { return ID.test(String(p.g[j])); })); });
    if (k === 'familia.uso.v1') return Object.keys(o).every(function (d) { return /^\d{4}-\d\d-\d\d$/.test(d) && obj(o[d]); });
    if (k === 'missao.v1') return o.j === undefined || obj(o.j);
    if (k === 'blocos.v1') return lista(o.players, 40);
    if (k === 'piupiu.v1' && o.profiles === undefined) return obj(o.prog);   /* progresso bem antigo, de um jogador só */
    return lista(o.profiles, 40); }
  /* Tira de todo texto o que poderia virar código numa página. Nos programas do Blockly o XML é normal: ali sai só o que não é bloco. */
  function limpa(k, o) { var mudou = 0, nos = 0;
    var txt = function (s) { var r = s.replace(/[<>]/g, ''); if (/["'`][^]*=/.test(r)) r = r.replace(/["'`]/g, ''); if (r !== s) mudou++; return r; };
    var anda = function (v, fundo, arq) { if (++nos > 3e6 || fundo > 40) throw 0;
      if (typeof v === 'string') return txt(v);
      if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) v[i] = anda(v[i], fundo + 1); return v; }
      if (!obj(v)) return v;
      Object.keys(v).forEach(function (c) { var x = v[c];
        if (c === '__proto__' || c === 'constructor' || c === 'prototype' || /[<>"'`]/.test(c)) { delete v[c]; mudou++; return; }
        if (arq) { if (!ARQ.test(c) || typeof x !== 'string' || PERIGO.test(x)) { delete v[c]; mudou++; } return; }
        v[c] = anda(x, fundo + 1, k === 'programar.v1' && c === 'arq' && fundo === 2); }); return v; };
    anda(o, 0); return mudou; }
  function confere(dados) { var r = { dados: {}, ruins: [], limpos: 0, outras: 0 };
    Object.keys(dados).forEach(function (k) { if (KEYS.indexOf(k) < 0) { r.outras++; return; }
      var t = dados[k], o; try { if (typeof t !== 'string') throw 0; o = JSON.parse(t); if (!forma(k, o)) throw 0; var m = limpa(k, o); r.limpos += m; r.dados[k] = m ? JSON.stringify(o) : t; } catch (e) { r.ruins.push(k); } });
    return r; }

  /* ---------- quem está num conjunto de dados ---------- */
  var cheias = function (o) { return Object.keys(o || {}).filter(function (k) { var r = o[k]; return typeof r === 'number' ? r > 0 : obj(r) ? !!(r.done || r.sticker || r.stars === true || +r.stars > 0 || Array.isArray(r.stars) && r.stars.some(Boolean)) : !!r; }).length; };
  function fases(k, q) { if (k === 'trilha.v1') return Object.keys(q.pos || {}).reduce(function (s, c) { return s + (+q.pos[c] || 0); }, 0); return cheias(k === 'caravana.v1' ? q.stars : k === 'blocos.v1' ? q.caps : q.prog); }
  function quem(dados) { var o = {}, jog; Object.keys(dados).forEach(function (k) { try { o[k] = JSON.parse(dados[k]); } catch (e) {} });
    var lista = function (k) { var l = o[k] && o[k][k === 'blocos.v1' ? 'players' : 'profiles']; return Array.isArray(l) ? l.filter(obj) : []; }, jogos = KEYS.filter(function (k) { return !NOME[k] || !/^(familia|missao)/.test(k); });
    if (obj(o['familia.v1']) && Array.isArray(o['familia.v1'].players)) jog = o['familia.v1'].players.filter(obj).map(function (p) { var n = 0; jogos.forEach(function (k) { lista(k).forEach(function (q) { if (obj(p.g) && String(q.id) === String(p.g[k])) n += fases(k, q); }); }); return { nome: String(p.name), idade: +p.age || 0, fases: n }; });
    else { var m = {}; jogos.forEach(function (k) { lista(k).forEach(function (q) { var nm = String(q.name || q.nome || '').trim(); if (!nm) return; var c = '.' + nm.toLowerCase(); m[c] = m[c] || { nome: nm, idade: 0, fases: 0 }; m[c].fases += fases(k, q); }); }); jog = Object.keys(m).map(function (c) { return m[c]; }); }
    var u = o['familia.uso.v1']; return { jog: jog, ultimo: obj(u) ? Object.keys(u).sort().pop() || '' : '' }; }

  /* ---------- ler e gravar no aparelho ---------- */
  function agora() { var d = {}; KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v !== null) d[k] = v; }); return d; }
  /* Copia para fora só o que dá para ler de volta; prova isso abrindo o código que acabou de fazer. */
  function gera() { var d = agora(), c = confere(d), bons = {}, q = new Date().toISOString();
    Object.keys(d).forEach(function (k) { if (c.ruins.indexOf(k) < 0) bons[k] = d[k]; }); if (!Object.keys(bons).length) return { vazio: true, ruins: c.ruins };
    var cod = codigo(bons, q), v = abre(cod).dados; Object.keys(bons).forEach(function (k) { if (v[k] !== bons[k]) throw erro('A cópia não passou na conferência.'); });
    return { cod: cod, quando: q, ruins: c.ruins, quem: quem(bons), texto: 'Arca do Saber: cópia do progresso, salva em ' + dataBoa(q) + '.\r\nTem o nome das crianças: guarde num lugar só da família.\r\nPara usar: Área dos Pais, "Recuperar de uma cópia". Não mude nada abaixo.\r\n\r\n' + cod + '\r\n' }; }
  /* Deixa o aparelho igual a "alvo". Primeiro o que diminui, depois o que cresce: assim nunca ocupa mais do que o maior dos dois estados. */
  function escreve(alvo) { KEYS.map(function (k) { var a = localStorage.getItem(k), n = tem(alvo, k) ? alvo[k] : null; return { k: k, a: a, n: n, d: (n === null ? -1e9 : n.length) - (a === null ? 0 : a.length) }; })
      .filter(function (x) { return x.a !== x.n; }).sort(function (x, y) { return x.d - y.d; }).forEach(function (x) { if (x.n === null) localStorage.removeItem(x.k); else localStorage.setItem(x.k, x.n); });
    KEYS.forEach(function (k) { if (localStorage.getItem(k) !== (tem(alvo, k) ? alvo[k] : null)) throw new Error('não gravou ' + k); }); }
  function guardada() { var v = null; try { v = localStorage.getItem(ANTES); } catch (e) {} if (!v) return null; var i = v.indexOf('|'); try { var a = abre(v.slice(i + 1)); return { estado: v.slice(0, i), quando: a.quando, dados: a.dados, cod: v.slice(i + 1), quem: quem(a.dados) }; } catch (e) { return { estado: 'ruim' }; } }
  var esquece = function () { try { localStorage.removeItem(ANTES); } catch (e) {} };
  function desfaz(cod) { escreve(abre(cod).dados); }
  /* Troca tudo ou nada. A marca "gravando" fica no aparelho enquanto a troca não termina: se o app fechar no meio, a próxima abertura volta ao estado de antes. */
  function troca(alvo) { var cod = codigo(agora(), new Date().toISOString()), r = { ok: false };
    try { localStorage.setItem(ANTES, 'gravando|' + cod); if (localStorage.getItem(ANTES) !== 'gravando|' + cod) throw 0; } catch (e) { r.motivo = 'Não há espaço neste aparelho para guardar a cópia de segurança do que está aqui. Nada foi mudado.'; return r; }
    try { escreve(alvo); localStorage.setItem(ANTES, 'pronto|' + cod); r.ok = true; }
    catch (e) { try { desfaz(cod); esquece(); r.motivo = 'Não coube tudo neste aparelho. O progresso que estava aqui voltou inteiro, sem mudança.'; } catch (x) { r.motivo = 'Não deu para gravar, e a volta ao estado de antes também falhou. A cópia do que estava aqui continua guardada: feche o app, abra a Área dos Pais de novo e ela será usada.'; } return r; }
    /* os jogos precisam de folga para continuar salvando; sem ela, a cópia de antes não pode ocupar o lugar */
    try { localStorage.setItem('progresso.folga', new Array(150001).join('x')); } catch (e) { esquece(); r.semFolga = true; } try { localStorage.removeItem('progresso.folga'); } catch (e) {}
    return r; }
  /* Ao abrir a página: termina de desfazer uma troca interrompida e joga fora a cópia de antes depois de 30 dias. */
  function socorro() { var g = guardada(); if (!g) return ''; if (g.estado === 'ruim') { esquece(); return ''; }
    if (g.estado === 'gravando') { try { desfaz(g.cod); esquece(); return 'A última recuperação parou no meio. O progresso que estava neste aparelho voltou inteiro.'; } catch (e) { return 'A última recuperação parou no meio e ainda não deu para voltar ao estado de antes. Libere espaço no aparelho e abra esta página de novo.'; } }
    if (Date.now() - new Date(g.quando).getTime() > 30 * 864e5) esquece(); return ''; }

  /* ---------- o que este aparelho consegue fazer ---------- */
  function jeitos() { var ua = navigator.userAgent, C = window.Capacitor, nat = !!(C && C.isNativePlatform && C.isNativePlatform()), ios = /iP(hone|ad|od)/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, v = +(/ OS (\d+)_/.exec(ua) || [])[1] || 99, arq = false;
    try { arq = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File(['a'], 'a.txt', { type: 'text/plain' })] })); } catch (e) {}
    return { nat: nat, android: /Android/.test(ua), arquivo: arq, baixar: !nat && 'download' in document.createElement('a') && !(ios && (v < 13 || navigator.standalone)), texto: !!navigator.share && !arq, dedo: !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) }; }

  /* ---------- tela ---------- */
  function dataBoa(q) { var d = new Date(q), z = function (n) { return ('0' + n).slice(-2); }; return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' às ' + z(d.getHours()) + 'h' + z(d.getMinutes()); }
  var fasesTxt = function (n) { return n === 0 ? 'nenhuma fase ainda' : n === 1 ? '1 fase' : n + ' fases'; };
  var pessoas = function (l) { return l.length ? '<ul>' + l.map(function (p) { return '<li>' + esc(p.nome.slice(0, 40)) + (p.idade ? ', ' + p.idade + ' anos' : '') + ': ' + fasesTxt(p.fases) + '</li>'; }).join('') + '</ul>' : '<p class="q">Nenhuma criança.</p>'; };
  var botao = function (a, t, c) { return '<button class="b' + (c ? ' ' + c : '') + '" data-pg="' + a + '">' + t + '</button>'; };
  function painel(el, depois) { var J = jeitos(), G = null, alvo = null, aviso = socorro();
    el.innerHTML = '<p class="q">Trocar de aparelho, apagar o app ou limpar o navegador apaga o progresso. Guarde uma cópia de vez em quando.</p><div class="row">' + botao('salvar', '💾 Salvar uma cópia', 'go') + botao('abrir', '📂 Recuperar de uma cópia') + '</div><div class="pg" aria-live="polite"></div><div class="pg-antes"></div>';
    var cx = el.querySelector('.pg'), an = el.querySelector('.pg-antes');
    var diz = function (t, ruim) { var p = cx.querySelector('.pg-diz') || cx.appendChild(document.createElement('p')); p.className = 'pg-diz' + (ruim ? ' ruim' : ''); p.setAttribute('role', ruim ? 'alert' : 'status'); p.textContent = t; if (p.scrollIntoView) { var r = p.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) p.scrollIntoView(false); } };
    var antes = function () { var g = guardada(); an.innerHTML = g && g.estado === 'pronto' && g.quem.jog.length ? '<div class="pg-cx"><p>O progresso que estava aqui antes da última recuperação ainda está guardado neste aparelho (' + dataBoa(g.quando) + '). Ele sai sozinho depois de 30 dias.</p>' + pessoas(g.quem.jog) + '<div class="row">' + botao('voltar', '↩ Voltar a esse progresso') + botao('esquecer', 'Apagar essa cópia', 'del') + '</div></div>' : ''; };
    var fim = function (r, t) { alvo = null; cx.innerHTML = ''; if (r.ok) { diz(t + (r.semFolga ? ' O aparelho está quase sem espaço; por isso, não ficou guardada a cópia do que estava aqui antes.' : '')); if (depois) depois(); } else diz(r.motivo, true); antes(); };
    var faz = {
      salvar: function () { alvo = null; try { G = gera(); } catch (e) { cx.innerHTML = ''; diz('Não deu para montar a cópia neste aparelho. Nada foi mudado.', true); return; }
        if (G.vazio) { cx.innerHTML = ''; diz(G.ruins.length ? 'O progresso guardado neste aparelho está estragado e não pode ser copiado.' : 'Ainda não há progresso para salvar neste aparelho.', !!G.ruins.length); return; }
        var b = [J.arquivo ? botao('enviar', '📤 Salvar ou compartilhar o arquivo') : '', J.baixar ? botao('baixar', '⬇️ Baixar o arquivo') : '']; if (!J.dedo) b.reverse(); b = b.filter(Boolean); b.push(botao('copiar', '📋 Copiar como código')); if (J.texto && !b[1]) b.push(botao('mandar', '📤 Compartilhar o código')); b[0] = b[0].replace('class="b"', 'class="b go"');
        var semArq = !J.arquivo && !J.baixar;
        cx.innerHTML = '<div class="pg-cx"><p>Vai na cópia:</p>' + pessoas(G.quem.jog) + (G.ruins.length ? '<p class="ruim">Ficou de fora, porque está estragado neste aparelho: ' + G.ruins.map(function (k) { return esc(NOME[k]); }).join(', ') + '.</p>' : '')
          + '<p><b>A cópia tem o nome das crianças</b>, a idade, o progresso e o tempo de jogo. A Arca do Saber não envia nada: é você quem escolhe onde guardar. Prefira um lugar só da família.</p>'
          + (semArq ? '<p><b>Neste aparelho, a Arca do Saber não consegue criar um arquivo.</b> Use o código: copie, cole numa nota ou num e-mail para você mesmo e guarde. Ele termina com a palavra FIM.</p>' : J.arquivo ? '<p class="q">Para guardar no próprio aparelho ou no iCloud, escolha “Salvar em Arquivos”, se aparecer.</p>' : '')
          + '<div class="row">' + b.join('') + botao('fechar', 'Fechar') + '</div><div class="pg-cod" hidden><label>Código da cópia<textarea readonly rows="4" spellcheck="false"></textarea></label></div></div>'; },
      enviar: function () { var f; try { f = new File([G.texto], nomeArq(), { type: 'text/plain' }); navigator.share({ files: [f] }).then(function () { diz('Confira se o arquivo ' + nomeArq() + ' está no lugar que você escolheu.'); }, function (e) { if (e && e.name === 'AbortError') diz('A janela foi fechada. Se você não escolheu um lugar, a cópia não foi salva.'); else { diz('Este aparelho não deixou compartilhar o arquivo. Use “Copiar como código”.', true); } }); } catch (e) { diz('Este aparelho não deixou compartilhar o arquivo. Use “Copiar como código”.', true); } },
      baixar: function () { try { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([G.texto], { type: 'text/plain' })); a.href = u; a.download = nomeArq(); a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); diz('O arquivo ' + nomeArq() + ' foi pedido ao navegador. Confira se ele está nos downloads; se não estiver, use “Copiar como código”.'); } catch (e) { diz('O navegador não deixou baixar. Use “Copiar como código”.', true); } },
      copiar: function () { var d = cx.querySelector('.pg-cod'), t = d.querySelector('textarea'), ok = function () { diz('Código copiado (' + G.cod.length.toLocaleString('pt-BR') + ' letras). Agora cole numa nota ou num e-mail para você mesmo e confira se termina com FIM.'); }, mao = function () { d.hidden = false; t.focus(); t.setSelectionRange(0, G.cod.length); var foi = false; try { foi = document.execCommand('copy'); } catch (e) {} if (foi) ok(); else diz('O aparelho não deixou copiar sozinho. Segure o dedo no código, escolha “Selecionar tudo” e depois “Copiar”.', true); };
        t.value = G.cod; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(G.cod).then(function () { d.hidden = false; ok(); }, mao); else mao(); },
      mandar: function () { try { navigator.share({ text: G.cod }).then(function () { diz('Confira se o código chegou inteiro no lugar que você escolheu: ele termina com FIM.'); }, function () { diz('O código não foi compartilhado. Use “Copiar como código”.'); }); } catch (e) { diz('Este aparelho não deixou compartilhar. Use “Copiar como código”.', true); } },
      abrir: function () { G = alvo = null; cx.innerHTML = '<div class="pg-cx"><p>Escolha o arquivo salvo ou cole o código. Antes de trocar qualquer coisa, você vê o que vai mudar.</p><div class="row"><label class="b go pg-arq">📂 Escolher o arquivo<input type="file"' + (J.android ? '' : ' accept=".txt,text/plain"') + '></label></div><label>Ou cole o código aqui<textarea rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off"></textarea></label><div class="row">' + botao('conferir', 'Conferir o código') + botao('fechar', 'Cancelar') + '</div></div>'; },
      conferir: function () { var t = cx.querySelector('textarea').value; if (!t.trim()) { diz('Cole o código primeiro.', true); return; } mostra(t); },
      trocar: function () { if (!alvo) return; var a = alvo; fim(troca(a), 'Pronto! O progresso da cópia já está neste aparelho.'); },
      voltar: function () { var g = guardada(); if (!g || g.estado !== 'pronto') return antes(); G = null; alvo = null; cx.innerHTML = '<div class="pg-cx"><p>Voltar ao progresso de ' + dataBoa(g.quando) + '? O que está aqui agora fica guardado no lugar dele.</p><div class="row">' + botao('voltarja', 'Sim, voltar', 'go') + botao('fechar', 'Cancelar') + '</div></div>'; cx.scrollIntoView(false); },
      voltarja: function () { var g = guardada(); if (g && g.estado === 'pronto') fim(troca(g.dados), 'Pronto! Voltou o progresso de ' + dataBoa(g.quando) + '.'); },
      esquecer: function () { cx.innerHTML = '<div class="pg-cx"><p>Apagar a cópia de antes? O progresso em uso agora não muda.</p><div class="row">' + botao('esquecerja', 'Apagar essa cópia', 'del') + botao('fechar', 'Cancelar') + '</div></div>'; cx.scrollIntoView(false); },
      esquecerja: function () { esquece(); cx.innerHTML = ''; diz('A cópia de antes foi apagada.'); antes(); },
      fechar: function () { G = alvo = null; cx.innerHTML = ''; } };
    var nomeArq = function () { return 'arca-do-saber-' + F.day(new Date(G.quando)) + '.txt'; };
    var mostra = function (t) { var c, a; alvo = null; try { a = abre(t); c = confere(a.dados); if (c.ruins.length || !Object.keys(c.dados).length) throw erro('Esta cópia tem partes que a Arca do Saber não reconhece' + (c.ruins.length ? ' (' + c.ruins.map(function (k) { return NOME[k]; }).join(', ') + ')' : '') + '. Nada foi mudado.'); } catch (e) { diz(e && e.claro ? e.message.replace(/ Nada foi mudado\.$/, '') + ' Nada foi mudado.' : 'Não deu para ler esta cópia. Nada foi mudado.', true); return; }
      var n = quem(c.dados), h = quem(agora()), nm = function (p) { return p.nome.trim().toLowerCase(); }, saem = h.jog.filter(function (p) { return !n.jog.some(function (x) { return nm(x) === nm(p); }); }), menos = h.jog.filter(function (p) { return n.jog.some(function (x) { return nm(x) === nm(p) && x.fases < p.fases; }); }), nomes = function (l) { return l.map(function (p) { return esc(p.nome.slice(0, 40)); }).join(', '); };
      alvo = c.dados;
      cx.innerHTML = '<div class="pg-cx"><p>A cópia está inteira. Foi salva em <b>' + dataBoa(a.quando) + '</b>.</p><div class="two"><div><p>Neste aparelho, agora</p>' + pessoas(h.jog) + '</div><div><p>Depois de recuperar</p>' + pessoas(n.jog) + '</div></div>'
        + (saem.length ? '<p class="ruim">Só existe neste aparelho e vai sair: ' + nomes(saem) + '.</p>' : '') + (menos.length ? '<p class="ruim">Tem mais fases aqui do que na cópia: ' + nomes(menos) + '.</p>' : '')
        + (h.ultimo && h.ultimo > F.day(new Date(a.quando)) ? '<p class="ruim">Houve jogo neste aparelho depois que a cópia foi salva. Esse progresso mais novo vai sair.</p>' : '')
        + (c.limpos ? '<p class="ruim">Alguns textos da cópia tinham símbolos que não são usados pelos jogos. Eles ficam de fora.</p>' : '') + (c.outras ? '<p class="ruim">A cópia tem partes de outra versão do app. Elas ficam de fora.</p>' : '')
        + '<p>Troca o progresso, o tempo de jogo e o limite por dia de todas as crianças, em todos os jogos. O que está aqui fica guardado antes, para você poder voltar.</p><div class="row">' + botao('trocar', 'Trocar pelo da cópia', 'go') + botao('fechar', 'Cancelar') + '</div></div>'; };
    el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pg]'); if (b && faz[b.getAttribute('data-pg')]) faz[b.getAttribute('data-pg')](); });
    el.addEventListener('change', function (e) { var i = e.target, f = i.type === 'file' && i.files && i.files[0]; if (!f) return; if (f.size > MAX_TEXTO) { i.value = ''; diz('Este arquivo é grande demais para ser uma cópia da Arca do Saber. Nada foi mudado.', true); return; }
      var r = new FileReader(); r.onload = function () { i.value = ''; mostra(r.result); }; r.onerror = function () { i.value = ''; diz('Não deu para ler o arquivo. Nada foi mudado.', true); }; r.readAsText(f, 'utf-8'); });
    antes(); if (aviso) { diz(aviso); if (depois) depois(); } }

  /* ---------- resumo da semana ---------- */
  var EN = {}; 'red|vermelho,blue|azul,green|verde,yellow|amarelo,orange|laranja,purple|roxo,black|preto,white|branco,dog|cachorro,cat|gato,fish|peixe,bird|pássaro,cow|vaca,pig|porco,horse|cavalo,sheep|ovelha,bee|abelha,one|um,two|dois,three|três,four|quatro,five|cinco,six|seis,seven|sete,eight|oito,nine|nove,ten|dez,apple|maçã,bread|pão,milk|leite,water|água,egg|ovo,cake|bolo,banana|banana,cheese|queijo,carrot|cenoura,mom|mãe,dad|pai,baby|bebê,brother|irmão,sister|irmã,house|casa,bed|cama,door|porta,ball|bola,book|livro,hello|olá,good morning|bom dia,good night|boa noite,thank you|obrigado,please|por favor,yes|sim,no|não,happy|feliz,sad|triste,head|cabeça,eye|olho,nose|nariz,mouth|boca,ear|orelha,hand|mão,foot|pé,hair|cabelo,tooth|dente,shirt|camiseta,pants|calça,dress|vestido,shoes|sapatos,hat|chapéu,socks|meias,coat|casaco,glasses|óculos,sun|sol,moon|lua,star|estrela,rain|chuva,snow|neve,tree|árvore,flower|flor,cloud|nuvem,rainbow|arco-íris,run|correr,jump|pular,eat|comer,drink|beber,sleep|dormir,swim|nadar,read|ler,sing|cantar,dance|dançar,school|escola,teacher|professora,pencil|lápis,paper|papel,backpack|mochila,scissors|tesoura,ruler|régua,computer|computador,friend|amigo,lion|leão,bear|urso,monkey|macaco,rabbit|coelho,duck|pato,frog|sapo,elephant|elefante,turtle|tartaruga,whale|baleia,car|carro,bus|ônibus,train|trem,boat|barco,plane|avião,bike|bicicleta,truck|caminhão,beach|praia,church|igreja,big|grande,small|pequeno,hot|quente,cold|frio,fast|rápido,slow|lento,strong|forte,angry|bravo,sleepy|com sono,Bible|Bíblia,pray|orar,love|amor,light|luz,king|rei,world|mundo,help|ajudar,gift|presente,song|canção'.split(',').forEach(function (x) { var y = x.split('|'); EN[y[0]] = y[1]; });
  var MA = ['Contar', 'Somar', 'Subtrair', 'Maior, menor e sequências', 'Dezenas', 'Multiplicar', 'Dividir', 'Horas', 'Formas e frações', 'Problemas', 'Dinheiro', 'Medidas e calendário'], MA6 = { 5: 'Dobro e metade', 6: 'Repartir', 8: 'Formas', 9: 'Historinhas de contas', 10: 'Moedas e notas', 11: 'Dias e tamanhos' };
  var UNI = ['Cores', 'Animais', 'Números', 'Comida', 'Família e casa', 'Frases', 'Corpo', 'Roupas', 'Natureza', 'Ações', 'Escola', 'Mais animais', 'Transportes e lugares', 'Como é?', 'Fé e gratidão'], BT = ['criação e Noé', 'José e Moisés', 'Davi, Daniel e Jonas', 'a vida de Jesus', 'valores da Bíblia', 'Abraão e a família dele', 'Josué, Débora e Gideão', 'Rute, Ana e Samuel', 'Elias e Eliseu', 'Ester e Neemias', 'as parábolas', 'os milagres de Jesus', 'a Páscoa', 'Pedro e a igreja', 'as viagens de Paulo'], IV = [1, 3, 7, 14];
  /* Conversas: as mesmas do Gibi (talk) e do JesusBlox (fam). */
  var BLO = { jose: ['José no Egito', 'Gênesis 37 a 50'], moises: ['Moisés e o mar', 'Êxodo 2 a 15'] };   /* na Viagem dos Blocos o título ou o trecho muda */
  var HIST = { criacao: ['A Criação', 'Gênesis 1 e 2', 'Do que você mais gosta na criação de Deus? O que a nossa família pode fazer para cuidar da natureza?'], noe: ['Noé e a Arca', 'Gênesis 6 a 9', 'Você já precisou esperar alguma coisa com paciência? Quando você vir um arco-íris, do que vai se lembrar?'], jose: ['José e seus irmãos', 'Gênesis 37 a 45', 'Alguém já fez algo que deixou você triste? Como é perdoar alguém? Tem alguém que você quer perdoar hoje?'], moises: ['Moisés e o mar', 'Êxodo 12 a 15', 'O que deixa você com medo? Como podemos pedir ajuda a Deus quando sentimos medo?'], josue: ['Josué e os muros de Jericó', 'Josué 1 a 6', 'O que você precisa fazer que pede coragem? Como é bom saber que Deus vai com você?'], samuel: ['Samuel ouve a Deus', '1 Samuel 1 a 3', 'O que ajuda você a prestar atenção quando alguém fala? Que tal ficarmos um minuto em silêncio e depois orarmos juntos?'], davi: ['Davi e Golias', '1 Samuel 17', 'Qual é um “gigante” (um medo ou um problema) que você tem? Como Deus pode te ajudar com ele?'], daniel: ['Daniel e os leões', 'Daniel 6', 'Em que hora do dia você gosta de conversar com Deus? Pelo que a nossa família pode orar hoje?'], neemias: ['Neemias e o muro', 'Neemias 1 a 8', 'Que trabalho grande a nossa família pode fazer junta? O que podemos pedir a Deus antes de começar?'], ester: ['A coragem de Ester', 'Ester 2 a 9', 'Quando foi que você precisou de coragem para defender ou ajudar alguém?'], jonas: ['Jonas e o grande peixe', 'Jonas 1 a 4', 'Já foi difícil obedecer alguma vez? Quem a gente pode perdoar ou dar uma nova chance?'], natal: ['Jesus nasceu!', 'Lucas 1 e 2; Mateus 2', 'O que a nossa família mais gosta de lembrar no Natal? Que presente de amor podemos dar a alguém?'], jesus: ['Jesus e as crianças', 'Marcos 10:13-16', 'Como você se sente sabendo que Jesus te ama? Como podemos mostrar amor às outras crianças?'], samaritano: ['O bom samaritano', 'Lucas 10:25-37', 'Quem perto de nós está precisando de ajuda? O que podemos fazer por essa pessoa nesta semana?'], filho: ['O filho que voltou', 'Lucas 15:11-32', 'Você já ficou com medo de contar um erro? Como a nossa família pode receber bem quem pede perdão?'], pascoa: ['Jesus está vivo!', 'Mateus 21 a 28', 'O que você sente ao saber que Jesus está vivo e com você todos os dias? Para quem podemos contar essa boa notícia?'] };
  var MUN = { belem: ['Noite em Belém', 'Lucas 2', 'Qual foi a notícia mais alegre que a nossa família já recebeu?', 'Maria guardava tudo no coração. O que você quer guardar no coração?', 'Que presente, que não se compra, a gente pode dar a alguém hoje?'], lago: ['Pescadores do Lago', 'Lucas 5', 'O que a nossa casa está precisando consertar, com a ajuda de todos?', 'Conte uma vez em que você tentou muito e não deu certo. O que ajudou?', 'O que será que quer dizer “pescar gente”?'], cana: ['Festa em Caná', 'João 2', 'De que festa da nossa família você mais gosta de lembrar?', 'Quando é fácil obedecer? E quando é difícil?', 'Quem costuma servir na nossa casa? Como podemos agradecer?'], tempestade: ['A Grande Tempestade', 'Marcos 4', 'O que não pode faltar em uma viagem da nossa família?', 'O que a nossa família faz quando alguém está com medo?', 'De que você já teve medo? O que ajudou?'], paes: ['Cinco Pães e Dois Peixes', 'João 6', 'O que a nossa família pode dividir com alguém esta semana?', 'Como nos organizamos para todos terem lugar à mesa?', 'Pelo que a nossa família quer agradecer hoje?'], telhado: ['O Telhado dos Amigos', 'Marcos 2', 'Quem já ajudou você quando era difícil fazer sozinho?', 'Quando o primeiro plano não dá certo, o que a nossa família costuma fazer?', 'O que mais chamou a sua atenção: o perdão, a cura ou os amigos?'], ovelha: ['A Ovelha Perdida', 'Lucas 15', 'Você já se perdeu ou perdeu algo querido? Como foi?', 'O que ajuda a gente a não desistir de procurar?', 'Que boa notícia podemos comemorar juntos hoje?'], samaritano: ['O Bom Samaritano', 'Lucas 10', 'Quem já parou para ajudar você quando ninguém parou?', 'Como a gente cuida de alguém que está doente ou triste?', 'De quem podemos ser o próximo nesta semana?'], semeador: ['O Semeador', 'Mateus 13', 'Que coisa boa alguém já plantou em você?', 'O que cresce devagar e precisa de paciência na nossa casa?', 'Que palavra boa queremos guardar no coração hoje?'], rocha: ['Casa na Rocha', 'Mateus 7', 'O que deixa a nossa família firme?', 'Que hábito bom é como uma pedra na nossa casa?', 'Quando vem um dia difícil, em que a gente se segura?'], pai: ['O Pai que Espera', 'Lucas 15', 'Como a gente se sente quando alguém querido vai para longe?', 'O que ajuda a gente a pedir desculpas?', 'Quem precisa de um abraço nosso hoje?'], pascoa: ['Páscoa: Ele Vive!', 'Lucas 24', 'Como a nossa família recebe alguém muito querido?', 'Quando a gente está triste, o que ajuda a esperar?', 'Que notícia boa a nossa família pode contar para alguém?'] };
  var li = function (l) { return '<ul>' + l.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; };
  var minutos = function (s) { return s < 60 ? 'menos de 1 min' : s < 3570 ? Math.round(s / 60) + ' min' : Math.floor(Math.round(s / 60) / 60) + 'h' + ('0' + Math.round(s / 60) % 60).slice(-2); };
  /* Só entra aqui o que os jogos guardaram. A Trilha guarda, por assunto: a acertos, e erros, n etapa da revisão, d dia da próxima (dia da última etapa + IV[n]). */
  var POU = ['Letras e sons', 'Sílabas', 'Rimas', 'Como se escreve?', 'Um e muitos', 'Contrários e parecidos', 'Montar frases', 'Nome, ação e qualidade', 'Palavras que confundem', 'Ler e entender'];
  var CIU = ['Meu corpo', 'Bichos', 'Plantas', 'Água e tempo', 'Céu e Terra', 'Materiais e forças', 'Luz, som e calor', 'Cuidar da criação'];
  var VIU = ['Falar a verdade', 'Ser bondoso', 'Perdoar e fazer as pazes', 'Família e gratidão', 'Capricho e perseverança', 'Coragem e sentimentos', 'Cuidar de mim', 'Internet com sabedoria'];
  var BIU = ['Histórias e valores', 'Gente de fé e coragem', 'Jesus e os primeiros cristãos'];
  /* português: p, pe, po (unidade.pergunta) e pg:tipo:palavra; tudo vira p:unidade */
  var PGU = { ini: 0, vog: 0, dic: 0, cont: 1, mont: 1, falta: 1, forte: 1, rima: 2 };
  function curso(k) { var a = k.split(':'); if (a[0] === 'pg') return tem(PGU, a[1]) ? 'p:' + PGU[a[1]] : '?'; return a[0] === 'pe' || a[0] === 'po' ? 'p:' + a[1] : k; }
  function semana(p) { var uso = F.uso(), por = {}, dias = 0, tot = 0, hoje = new Date(), hj = Math.floor(Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) / 864e5), nome = esc(p.name), h = '', i;
    var ficha = function (k) { return F.profs(k).filter(function (q) { return p.g[k] && String(q.id) === String(p.g[k]); })[0] || {}; };
    for (i = 0; i < 7; i++) { var x = new Date(); x.setDate(x.getDate() - i); var r = (uso[F.day(x)] || {})[p.id] || {}, s = 0; Object.keys(F.GAMES).forEach(function (f) { var v = +r[f]; if (v > 0) { por[f] = (por[f] || 0) + v; s += v; } }); if (s) { dias++; tot += Math.max(1, Math.round(s / 60)) * 60; } }   /* soma por dia, igual ao gráfico */
    var js = Object.keys(por).sort(function (a, b) { return por[b] - por[a]; });
    h += '<div><h4>⏱ Tempo por jogo</h4>' + (js.length ? '<p class="q">Jogou em ' + dias + ' dos últimos 7 dias. Total: ' + minutos(tot) + '.</p><ul class="tj">' + js.map(function (f) { return '<li><span>' + esc(F.GAMES[f].n) + '</span><b>' + minutos(por[f]) + '</b><i style="width:' + Math.max(3, Math.round(por[f] / por[js[0]] * 100)) + '%"></i></li>'; }).join('') + '</ul>' : '<p class="q">Nenhum jogo nos últimos 7 dias. Quando ' + nome + ' brincar, o tempo de cada jogo aparece aqui.</p>') + '</div>';

    var rev = ficha('trilha.v1').rev, G = { e: 'Inglês', m: 'Matemática', b: 'Perguntas da Bíblia', p: 'Português', v: 'Para a Vida', n: 'Ciências' }, novos = { e: [], m: [], b: [], p: [], v: [], n: [] }, firmes = { e: [], m: [], b: [], p: [], v: [], n: [] }, dif = [], temas = {}, num = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0; };
    if (obj(rev)) Object.keys(rev).forEach(function (k0) { var q = rev[k0], k = curso(k0), c = k.charAt(0), z = k.slice(2), n, gr = c !== 'e' && c !== 'm', fr = c === 's'; if (c === 'o') c = 'b'; if (fr) c = 'e';   /* s: montar frases; o: pôr a história em ordem */
      if (k.charAt(1) !== ':' || !G[c] || !obj(q) || !num(q.a) || !num(q.e) || !num(q.d) || typeof q.n !== 'number' || q.n < 0 || q.n > 3 || q.n % 1) return;
      n = fr ? UNI[parseInt(z, 10)] && 'frases de “' + UNI[parseInt(z, 10)] + '”' : c === 'e' ? (tem(EN, z) ? z + ' (' + EN[z] + ')' : '') : c === 'm' ? p.age <= 6 && MA6[z] || MA[z] : c === 'p' ? POU[parseInt(z, 10)] : c === 'v' ? VIU[parseInt(z, 10)] : c === 'n' ? CIU[parseInt(z, 10)] : BT[parseInt(z, 10)]; if (!n) return; n = esc(n);
      var total = q.a + q.e, ult = q.d - IV[q.n], mal = q.e > 0 && (q.n === 0 || q.n < 2 && q.e / total >= .34);
      if (mal) { if (gr) { var t = temas[n] = temas[n] || { n: (fr ? 'Inglês, ' : c === 'p' ? 'Português, ' : c === 'v' ? 'Para a Vida, ' : c === 'n' ? 'Ciências, ' : 'Perguntas sobre ') + n, e: 0, t: 0 }; t.e += q.e; t.t += total; if (dif.indexOf(t) < 0) dif.push(t); } else dif.push({ n: (c === 'e' ? 'Inglês, ' : 'Matemática, ') + n, e: q.e, t: total }); return; }
      if (q.n >= 1) { var L = ult <= hj && ult > hj - 7 ? novos : q.n >= 2 ? firmes : null; if (L && L[c].indexOf(n) < 0) L[c].push(n); } });
    var junta = function (L) { ['e', 'b', 'p', 'v', 'n'].forEach(function (c) { L[c] = L[c].filter(function (n) { return !temas[n] || temas[n].e < 2; }); }); return ['p', 'm', 'e', 'b', 'v', 'n'].filter(function (c) { return L[c].length; }).map(function (c) { return G[c] + ': ' + L[c].slice(0, 6).join(', ') + (L[c].length > 6 ? ' e mais ' + (L[c].length - 6) : ''); }); }, a1 = junta(novos), a2 = junta(firmes);
    h += '<div><h4>🌱 O que aprendeu</h4>' + (a1.length ? '<p>Acertou na revisão da Trilha nesta semana</p>' + li(a1) : '') + (a2.length ? '<p>Já acertou em revisões de dias diferentes</p>' + li(a2) : '') + (a1.length || a2.length ? '' : '<p class="q">Ainda não há revisões suficientes na Trilha dos Cubos. Elas mostram o que ' + nome + ' continua lembrando depois de alguns dias.</p>') + '</div>';

    dif = dif.filter(function (x) { return x.e >= 2; });   /* um erro só não é dificuldade */
    dif.sort(function (a, b) { return b.e / b.t - a.e / a.t || b.e - a.e; }); var dl = dif.slice(0, 5).map(function (x) { return x.n + ': errou ' + x.e + ' de ' + x.t + ' vezes'; }), pp = ficha('piupiu.v1');
    if (obj(pp.fails)) Object.keys(pp.fails).filter(function (k) { return /^\d{1,3}$/.test(k) && +pp.fails[k] >= 2 && !(obj(pp.prog) && pp.prog[k] && !pp.prog[k].skipped); }).slice(0, 3).forEach(function (k) { dl.push('Piu-Piu, fase ' + k + ': ' + Math.floor(+pp.fails[k]) + ' tentativas, ainda sem passar'); });
    h += '<div><h4>🧗 O que está difícil</h4>' + (dl.length ? li(dl) + '<p class="q">Errar faz parte: a Trilha traz esses assuntos de volta na revisão. Que tal fazer um deles junto?</p>' : '<p class="q">Nada para destacar. Este quadro usa os erros guardados pela Trilha dos Cubos e pelo Piu-Piu.</p>') + '</div>';

    var vi = []; [['biblia.v1', 'biblia.html', 'prog'], ['blocos.v1', 'blocos.html', 'prog'], ['jesusblox.v1', 'jesusblox.html', 'prog']].forEach(function (g) { var o = ficha(g[0])[g[2]]; if (!obj(o)) return; Object.keys(o).forEach(function (k) { var y = o[k], m, c; if (!y) return;
        if (g[0] === 'jesusblox.v1') { m = /^([a-z]+)-([123])$/.exec(k); if (m && tem(MUN, m[1])) { c = MUN[m[1]]; vi.push([c[0], c[1], c[1 + +m[2]], g[1]]); } } else if (tem(HIST, k) && (g[0] === 'biblia.v1' || y.done)) { c = HIST[k]; m = g[0] === 'blocos.v1' && BLO[k] || c; vi.push([m[0], m[1], c[2], g[1]]); } }); });
    var rec = vi.filter(function (v) { return por[v[3]]; }), base = rec.length ? rec : vi, v = base[Math.floor(hj / 7) % (base.length || 1)];
    h += '<div><h4>💬 Para conversar em família</h4>' + (v ? '<p>' + nome + ' já viu “' + esc(v[0]) + '” (' + esc(v[1]) + '), ' + (v[3] === 'blocos.html' ? 'na ' : 'no ') + esc(F.GAMES[v[3]].n) + '. Pergunte:</p><p class="fala">' + esc(v[2]) + '</p>' : '<p class="q">' + nome + ' ainda não terminou uma história da Bíblia. Que tal verem juntos “A Criação”, no Gibi da Bíblia? Depois, pergunte:</p><p class="fala">' + esc(HIST.criacao[2]) + '</p>') + '</div>';
    return '<div class="sem"><p><b>Resumo da semana</b></p><div class="two">' + h + '</div></div>'; }

  window.Progresso = { POU: POU, VIU: VIU, CIU: CIU, BIU: BIU, painel: painel, semana: semana, esquece: esquece, _t: { KEYS: KEYS, gera: gera, abre: abre, confere: confere, troca: troca, codigo: codigo, guardada: guardada, socorro: socorro, agora: agora, sha: sha, bytesDe: bytesDe, jeitos: jeitos } };
})();
