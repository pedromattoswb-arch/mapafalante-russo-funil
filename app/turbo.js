/* Turbo · hábito, revisão inteligente, missões, ofensiva com proteção, medidor de nível, certificado
   e (no Papo Gringo) Modo Ligação. Fica por cima do app, sem mexer no código dele.
   Configuração pelo <script>: data-app="mf" (Mapa Falante) ou "pg" (Papo Gringo) e data-l="en|es|fr|it|de|ja|ko|zh|ru|ar".
   Tem que carregar ANTES do app.js (defer, na ordem), para contar os áudios e as falas. */
(function () {
  'use strict';
  if (window.__turbo) return; window.__turbo = 1;
  var me = document.currentScript || document.querySelector('script[src*="/app/turbo.js"]');
  var APP = (me && me.getAttribute('data-app')) === 'pg' ? 'pg' : 'mf';
  var L = (me && me.getAttribute('data-l')) || 'en';
  var LG = {
    en: { n: 'inglês', N: 'Inglês', tts: 'en', sr: 'en-US', p: 'mf', h: '', oi: 'Hi, {n}!' },
    es: { n: 'espanhol', N: 'Espanhol', tts: 'es', sr: 'es-ES', p: 'mfe', h: '-espanhol', oi: '¡Hola, {n}!' },
    fr: { n: 'francês', N: 'Francês', tts: 'fr', sr: 'fr-FR', p: 'mfr', h: '-frances', oi: 'Salut, {n} !' },
    it: { n: 'italiano', N: 'Italiano', tts: 'it', sr: 'it-IT', p: 'mfi', h: '-italiano', oi: 'Ciao, {n}!' },
    de: { n: 'alemão', N: 'Alemão', tts: 'de', sr: 'de-DE', p: 'mfd', h: '-alemao', oi: 'Hallo, {n}!' },
    ja: { n: 'japonês', N: 'Japonês', tts: 'ja', sr: 'ja-JP', p: 'mfj', h: '-japones', oi: '{n}さん、こんにちは！' },
    ko: { n: 'coreano', N: 'Coreano', tts: 'ko', sr: 'ko-KR', p: 'mfk', h: '-coreano', oi: '{n}씨, 안녕하세요!' },
    zh: { n: 'mandarim', N: 'Mandarim', tts: 'zh-CN', sr: 'zh-CN', p: 'mfz', h: '-mandarim', oi: '你好，{n}！' },
    ru: { n: 'russo', N: 'Russo', tts: 'ru', sr: 'ru-RU', p: 'mfru', h: '-russo', oi: 'Привет, {n}!' },
    ar: { n: 'árabe', N: 'Árabe', tts: 'ar', sr: 'ar-SA', p: 'mfar', h: '-arabe', oi: 'مرحبا يا {n}!' }
  };
  var G = LG[L]; if (!G) return;
  var MF = APP === 'mf', RTL = L === 'ar';
  var SB = 'https://lsqcwfwccaynowirccly.supabase.co';
  var KEY = 'sb_publishable_P6MmapWQ3-Hb8KGnpR-E8Q_ttvB-r3c';
  var NOME = MF ? 'Mapa Falante' : 'Papo Gringo', IRMAO = MF ? 'Papo Gringo' : 'Mapa Falante';
  var HOST_MF = 'https://mapafalante' + G.h + '.vercel.app', HOST_PG = 'https://papogringo' + G.h + '.vercel.app';
  var PLANO_MF = L === 'en' ? 'mapafalante' : 'mapafalante_' + L, PLANO_PG = 'papogringo_' + L;
  var COR = MF ? '#C2410C' : '#0E6B4E', COR2 = MF ? '#FFF1E8' : '#E4F4EC';
  var ID_APP = APP + ':' + L;
  var NIV = MF
    ? [['a1', 'A1', 'Fundação'], ['a2', 'A2', 'Construção'], ['b1', 'B1', 'Independente'], ['b2', 'B2', 'Natural'], ['c1', 'C1', 'Avançado'], ['c2', 'C2', 'Domínio']]
    : [['t1', 'Trilha 1', 'Primeiras Conversas'], ['t2', 'Trilha 2', 'Dia a Dia'], ['t3', 'Trilha 3', 'Trabalho e Vida Social']];
  var SRN = window.SpeechRecognition || window.webkitSpeechRecognition;
  function noop() {}

  /* ================= ganchos (rodam antes do app) ================= */
  var CONT = null, CONT_P = null;
  var rxCont = MF ? new RegExp('/rest/v1/' + G.p + '_conteudo\\?') : /\/rest\/v1\/pg_conteudo\?/;
  try {
    var F0 = window.fetch;
    if (F0) window.fetch = function (input) {
      var pr = F0.apply(window, arguments);
      try {
        var u = typeof input === 'string' ? input : (input && input.url) || '';
        if (!CONT && rxCont.test(u) && (MF || u.indexOf('lang=eq.' + L) > 0)) {
          pr.then(function (r) { if (r && r.ok) r.clone().json().then(function (j) { if (Array.isArray(j) && j.length) CONT = j; }).catch(noop); }).catch(noop);
        }
      } catch (e) {}
      return pr;
    };
  } catch (e) {}
  var ultimaAcao = 0, minhaVoz = null;
  function acao() { ultimaAcao = Date.now(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, acao, { capture: true, passive: true }); });
  try {
    var MP = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      try { var s = this.currentSrc || this.src || ''; if (/tts|\.mp3|blob:/.test(s)) { acao(); conta('aud'); } } catch (e) {}
      return MP.apply(this, arguments);
    };
  } catch (e) {}
  var falaPropria = false;
  function embrulhaSR(nome) {
    var O = window[nome]; if (!O) return;
    var W = function () {
      var r = new O();
      try { r.addEventListener('result', function () { acao(); if (!falaPropria) conta('fala'); }); } catch (e) {}
      return r;
    };
    W.prototype = O.prototype;
    try { window[nome] = W; } catch (e) {}
  }
  embrulhaSR('SpeechRecognition'); embrulhaSR('webkitSpeechRecognition');

  /* ================= sessão e dados ================= */
  function sessao() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); if (!/auth/i.test(k)) continue;
        var s = JSON.parse(localStorage.getItem(k) || 'null');
        if (s && s.access_token && s.user) return s;
        if (s && s.currentSession && s.currentSession.access_token) return s.currentSession;
      }
    } catch (e) {}
    return null;
  }
  function uid() { var s = sessao(); return (s && s.user && s.user.id) || ''; }
  var META = null;
  function meta() { if (META) return META; var s = sessao(); return (s && s.user && s.user.app_metadata) || {}; }
  function atualizaMeta() {
    var s = sessao(); if (!s) return Promise.resolve(meta());
    return fetch(SB + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (u) { if (u && u.app_metadata) META = u.app_metadata; return meta(); })
      .catch(function () { return meta(); });
  }
  function primeiroNome() {
    var s = sessao(), u = (s && s.user) || {}, m = u.user_metadata || {};
    var n = String(m.nome || m.name || m.full_name || '').trim().split(/\s+/)[0];
    if (!n) n = String(u.email || '').split('@')[0].replace(/[._\d-]+/g, ' ').trim().split(' ')[0];
    return n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : '';
  }
  function nomeCompleto() {
    var s = sessao(), u = (s && s.user) || {}, m = u.user_metadata || {};
    return String(m.nome || m.name || m.full_name || primeiroNome() || 'Aluno(a)').trim().slice(0, 48);
  }
  function rest(caminho, opt) {
    var s = sessao(); opt = opt || {};
    var h = { apikey: KEY, Authorization: 'Bearer ' + (s ? s.access_token : KEY) };
    if (opt.body) { h['Content-Type'] = 'application/json'; h.Prefer = 'resolution=merge-duplicates,return=minimal'; }
    return F0.call(window, SB + '/rest/v1/' + caminho, { method: opt.body ? 'POST' : 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, keepalive: !!opt.keepalive })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return opt.body ? null : r.json(); });
  }
  function conteudo() {
    if (CONT) return Promise.resolve(CONT);
    if (CONT_P) return CONT_P;
    var q = MF ? G.p + '_conteudo?select=id,req,data&order=ord.asc' : 'pg_conteudo?select=id,req,data&lang=eq.' + L + '&order=ord.asc';
    CONT_P = rest(q).then(function (j) { CONT = j || []; return CONT; }).catch(function () { CONT_P = null; return []; });
    return CONT_P;
  }
  var DADOS = null;
  function dadosApp() {
    var u = uid(); if (!u) return Promise.resolve(null);
    var q = MF ? G.p + '_dados?select=data&user_id=eq.' + u : 'pg_dados?select=data&user_id=eq.' + u + '&lang=eq.' + L;
    return rest(q).then(function (j) { DADOS = (j && j[0] && j[0].data) || {}; return DADOS; }).catch(function () { return DADOS; });
  }

  /* ================= estado do Turbo ================= */
  var S = null, S_UID = '';
  function chave() { return 'tb:' + ID_APP + ':' + uid(); }
  function novo() { return { v: 1, meta: 10, hora: '', ob: 0, dias: {}, prot: 0, protEm: '', proc: '', rev: null, hoje: {}, xpTot: 0, mes: {}, srs: {}, cert: {}, aviso: '', t: 0 }; }
  function carrega() {
    var u = uid(); if (!u) return null;
    if (S && S_UID === u) return S;
    try { S = JSON.parse(localStorage.getItem(chave()) || 'null'); } catch (e) { S = null; }
    if (!S || S.v !== 1) S = novo();
    S_UID = u; dia(); return S;
  }
  var tSync = 0;
  function salva(urgente) {
    if (!S) return;
    S.t = Date.now();
    try { localStorage.setItem(chave(), JSON.stringify(S)); } catch (e) {}
    clearTimeout(tSync);
    if (urgente) sobe(true); else tSync = setTimeout(sobe, 15000);
  }
  function sobe(keep) {
    var u = uid(); if (!u || !S) return;
    rest('turbo_dados?on_conflict=user_id,app', { body: { user_id: u, app: ID_APP, data: S, updated_at: new Date().toISOString() }, keepalive: !!keep }).catch(noop);
  }
  function junta(a, b) { /* a = local, b = nuvem */
    if (!b || b.v !== 1) return a;
    var r = (b.t || 0) > (a.t || 0) ? JSON.parse(JSON.stringify(b)) : a, o = r === a ? b : a;
    Object.keys(o.dias || {}).forEach(function (d) { if (!r.dias[d] || o.dias[d] === 'a') r.dias[d] = o.dias[d]; });
    Object.keys(o.srs || {}).forEach(function (k) { var x = r.srs[k], y = o.srs[k]; if (!x || (y[1] > x[1])) r.srs[k] = y; });
    Object.keys(o.cert || {}).forEach(function (k) { if (!r.cert[k]) r.cert[k] = o.cert[k]; });
    Object.keys(o.mes || {}).forEach(function (k) { r.mes[k] = Math.max(r.mes[k] || 0, o.mes[k]); });
    r.xpTot = Math.max(r.xpTot || 0, o.xpTot || 0);
    if (o.hoje && r.hoje && o.hoje.d === r.hoje.d) ['seg', 'xp', 'aud', 'fala', 'lic', 'acertos', 'maxSeq', 'rev', 'lig', 'audXp'].forEach(function (k) { r.hoje[k] = Math.max(r.hoje[k] || 0, o.hoje[k] || 0); });
    if (o.ob) r.ob = 1;
    return r;
  }
  var baixou = '';
  function baixaNuvem() {
    var u = uid(); if (!u || baixou === u) return Promise.resolve();
    baixou = u;
    return rest('turbo_dados?select=data&user_id=eq.' + u + '&app=eq.' + encodeURIComponent(ID_APP))
      .then(function (j) { if (j && j[0] && j[0].data) { carrega(); S = junta(S, j[0].data); dia(); salva(); } })
      .catch(noop);
  }

  /* ================= datas ================= */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ds(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function soma(s, n) { var p = s.split('-'); return ds(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
  function hoje() { return ds(); }
  function dia() {
    if (!S) return;
    var h = hoje();
    if (!S.hoje || S.hoje.d !== h) S.hoje = { d: h, seg: 0, xp: 0, aud: 0, audXp: 0, fala: 0, lic: 0, acertos: 0, seq: 0, maxSeq: 0, rev: 0, lig: 0, miss: {}, tres: 0 };
    if (S.rev && S.rev.ate < h) S.rev = null;
  }

  /* ================= ofensiva, proteção e recuperação ================= */
  function ofensiva() {
    if (!S) return 0;
    var d = hoje(), n = 0; if (!S.dias[d]) d = soma(d, -1);
    while (S.dias[d]) { n++; d = soma(d, -1); }
    return n;
  }
  function processaFalhas() {
    if (!S || S.proc === hoje()) return;
    var h = hoje(), ontem = soma(h, -1);
    var dias = Object.keys(S.dias).filter(function (d) { return d < h; }).sort();
    S.proc = h;
    if (!dias.length) return;
    var ult = dias[dias.length - 1]; if (ult >= ontem) return;
    var gap = [], d = soma(ult, 1);
    while (d <= ontem && gap.length < 40) { gap.push(d); d = soma(d, 1); }
    if (gap.length <= (S.prot || 0)) {
      gap.forEach(function (x) { S.dias[x] = 'p'; }); S.prot -= gap.length;
      S.aviso = 'Sua proteção salvou sua ofensiva enquanto você esteve fora. 🛡️';
    } else {
      var antes = 0, k = ult; while (S.dias[k]) { antes++; k = soma(k, -1); }
      S.rev = (antes >= 3 && gap.length <= 3) ? { de: antes, dias: gap, ate: soma(h, 1), feitas: 0 } : null;
    }
    salva();
  }
  function marcaDia() {
    if (!S) return;
    var h = hoje(); if (S.dias[h] === 'a') return;
    S.dias[h] = 'a';
    var st = ofensiva();
    if (st > 0 && st % 7 === 0 && S.protEm !== h) { S.protEm = h; if ((S.prot || 0) < 2) { S.prot = (S.prot || 0) + 1; toast('🛡️ ' + st + ' dias seguidos! Você ganhou 1 proteção de ofensiva.'); } }
    else toast('🔥 Dia garantido! Ofensiva de ' + st + (st === 1 ? ' dia.' : ' dias.'));
    var ks = Object.keys(S.dias).sort(); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(function (x) { delete S.dias[x]; });
  }
  function confereDia() {
    if (!S) return;
    var h = S.hoje;
    if (h.lic >= 1 || h.seg >= 180 || h.lig >= 1) marcaDia();
  }
  function juntaDiasApp(d) {
    if (!S || !d || !Array.isArray(d.days)) return;
    d.days.forEach(function (x) { if (/^\d{4}-\d\d-\d\d$/.test(x) && !S.dias[x]) S.dias[x] = 'a'; });
  }

  /* ================= missões, XP e medalha ================= */
  var MISS = {
    lic: { t: 'Complete a lição do dia', a: 1, m: function (h) { return h.lic; } },
    min: { t: function () { return 'Pratique ' + S.meta + ' minutos'; }, a: function () { return S.meta * 60; }, m: function (h) { return h.seg; }, min: 1 },
    aud: { t: 'Ouça 20 áudios no app', a: 20, m: function (h) { return h.aud; } },
    fala: { t: 'Fale 5 frases em voz alta', a: 5, m: function (h) { return h.fala; } },
    seq: { t: 'Acerte 6 seguidas numa lição', a: 6, m: function (h) { return h.maxSeq; } },
    rev: { t: 'Revise 5 palavras', a: 5, m: function (h) { return h.rev; } },
    xp: { t: 'Ganhe 80 XP hoje', a: 80, m: function (h) { return h.xp; } },
    lig: { t: 'Atenda 1 ligação no Modo Ligação', a: 1, m: function (h) { return h.lig; } }
  };
  function semente(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; }
  function missoesHoje() {
    if (S.hoje.ml && S.hoje.ml.length === 3) return S.hoje.ml;
    var pool = ['aud', 'seq', 'xp'];
    if (devidosHoje() >= 5) pool.push('rev', 'rev');
    if (SRN) pool.push('fala');
    if (!MF) pool.push('lig', 'lig');
    var x = semente(hoje() + ID_APP), a = x % 2 ? 'lic' : 'min', esc = [a];
    var resto = pool.slice();
    while (esc.length < 3 && resto.length) { var i = (x = (x * 1103515245 + 12345) >>> 0) % resto.length; var m = resto.splice(i, 1)[0]; if (esc.indexOf(m) < 0) esc.push(m); }
    S.hoje.ml = esc;
    return esc;
  }
  function val(v) { return typeof v === 'function' ? v() : v; }
  function confereMissoes() {
    if (!S) return;
    var h = S.hoje, lista = missoesHoje(), feitas = 0;
    lista.forEach(function (id) {
      var m = MISS[id];
      if (m.m(h) >= val(m.a)) { feitas++; if (!h.miss[id]) { h.miss[id] = 1; ganhaXp(15, true); toast('✅ Missão cumprida: ' + val(m.t) + ' (+15 XP)'); } }
    });
    if (feitas === 3 && !h.tres) { h.tres = 1; var ym = h.d.slice(0, 7); S.mes[ym] = (S.mes[ym] || 0) + 1; }
  }
  function ganhaXp(n, semMissao) { if (!S) return; S.hoje.xp += n; S.xpTot = (S.xpTot || 0) + n; if (!semMissao) confereMissoes(); }
  var tConta = 0;
  function conta(tipo) {
    if (!carrega()) return;
    dia(); var h = S.hoje;
    if (tipo === 'aud') { h.aud++; if (h.audXp < 30) { h.audXp++; ganhaXp(1, true); } }
    else if (tipo === 'fala') { h.fala++; ganhaXp(2, true); }
    clearTimeout(tConta); tConta = setTimeout(function () { confereMissoes(); confereDia(); salva(); atualizaCartao(); }, 800);
  }
  setInterval(function () {
    if (document.visibilityState !== 'visible' || Date.now() - ultimaAcao > 60000 || !carrega()) return;
    dia(); S.hoje.seg += 15; confereMissoes(); confereDia(); salva(); atualizaCartao();
  }, 15000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && S) salva(true); });

  /* ================= voz e fala ================= */
  function limpa(t) { return String(t).replace(/\(.*?\)/g, '').replace(/\.\.\.|…/g, ' ').replace(/[\/]/g, ', ').replace(/\s+/g, ' ').trim().slice(0, 190); }
  function sha1(s) {
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.reject();
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  var voz = new Audio(); voz.preload = 'auto'; minhaVoz = voz;
  function fala(t, aoFim) {
    var txt = limpa(t), feito = false;
    function fim() { if (feito) return; feito = true; aoFim && aoFim(); }
    var reserva = SB + '/functions/v1/mf-tts?l=' + encodeURIComponent(G.tts) + '&t=' + encodeURIComponent(txt);
    function toca(u, depois) {
      voz.onended = fim; voz.onerror = function () { if (depois) toca(depois, null); else fim(); };
      voz.src = u; var p = voz.play(); if (p && p.catch) p.catch(function () { if (depois) toca(depois, null); else fim(); });
    }
    if (L === 'en' && MF) sha1('en|' + txt).then(function (k) { toca(SB + '/storage/v1/object/public/tts/hq/en/' + k + '.mp3', reserva); }, function () { toca(reserva, null); });
    else toca(reserva, null);
  }
  function para() { try { voz.pause(); } catch (e) {} }
  function norm(s) {
    return String(s).toLowerCase().normalize('NFKC').replace(/\(.*?\)/g, ' ')
      .replace(/[\u064B-\u0652\u0670]/g, '').replace(/[ёЁ]/g, 'е')
      .replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function partes(s) { var n = norm(s); return (L === 'zh' || L === 'ja') ? n.replace(/\s/g, '').split('') : n.split(' ').filter(Boolean); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function nota(alvo, ditos) {
    var A = partes(alvo), melhor = { pct: 0, faltou: A, dito: (ditos && ditos[0]) || '' };
    (ditos || []).forEach(function (dito) {
      var B = partes(dito), ok = 0, faltou = [];
      A.forEach(function (w) { if (B.some(function (x) { return x === w || (w.length > 3 && lev(w, x) <= 1); })) ok++; else faltou.push(w); });
      var pct = A.length ? Math.round(ok * 100 / A.length) : 0;
      if (pct > melhor.pct) melhor = { pct: pct, faltou: faltou, dito: dito };
    });
    return melhor;
  }
  var semMic = false;
  function ouvir(cb) {
    if (!SRN || semMic) { cb(null, 'sem'); return; }
    var r = new SRN(); r.lang = G.sr; r.interimResults = false; r.maxAlternatives = 5; var feito = false;
    falaPropria = true;
    function fim(a, e) { if (feito) return; feito = true; falaPropria = false; if (e === 'not-allowed' || e === 'service-not-allowed') semMic = true; cb(a, e); }
    r.onresult = function (e) { var alts = [], res = e.results[0]; for (var i = 0; i < res.length; i++) alts.push(res[i].transcript); if (S) { dia(); S.hoje.fala++; } fim(alts); };
    r.onerror = function (e) { fim(null, e.error || 'erro'); };
    r.onend = function () { fim([], 'vazio'); };
    try { r.start(); } catch (e) { fim(null, 'erro'); }
    return r;
  }

  /* ================= estilo ================= */
  var css = document.createElement('style');
  css.textContent = [
    '.tb-sec{margin:18px 0 6px}',
    '.tb-card{display:block;width:100%;text-align:left;background:#fff;border:1.5px solid #EDE6DA;border-radius:22px;padding:16px;cursor:pointer;font:inherit;color:#1D2340;box-shadow:0 3px 0 #EDE6DA}',
    '.tb-card:focus-visible,.tb-ov button:focus-visible,.tb-ov a:focus-visible{outline:3px solid #1D2340;outline-offset:2px}',
    '.tb-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}',
    '.tb-chip{display:inline-flex;align-items:center;gap:4px;background:' + COR2 + ';color:#1D2340;border-radius:99px;padding:5px 11px;font-size:15px;font-weight:800}',
    '.tb-chip.fogo{background:#FFE9D6;color:#8A3300}', '.tb-chip.off{background:#F1ECE4;color:#5B6283}',
    '.tb-ct{display:block;font-size:19px;font-weight:800;line-height:1.25}', '.tb-cs{display:block;font-size:15px;color:#4A5175;margin-top:4px;line-height:1.4}',
    '.tb-go{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;background:' + COR + ';color:#fff;border-radius:14px;padding:13px;font-size:16px;font-weight:800}',
    '.tb-bar{height:10px;background:#EFE8DD;border-radius:99px;overflow:hidden;margin:8px 0 2px}', '.tb-bar i{display:block;height:100%;background:' + COR + ';border-radius:99px;transition:width .4s}',
    '.tb-ov{position:fixed;inset:0;z-index:99990;background:#FFF7EC;overflow:auto;-webkit-overflow-scrolling:touch;color:#1D2340;font-family:inherit}',
    '.tb-top{position:sticky;top:0;background:#FFF7EC;display:flex;align-items:center;gap:10px;padding:12px 16px;padding-top:calc(12px + env(safe-area-inset-top));border-bottom:1px solid #EDE6DA;z-index:2}',
    '.tb-x{flex:none;background:#fff;border:1.5px solid #EDE6DA;border-radius:12px;width:44px;height:44px;font-size:20px;font-weight:700;color:#1D2340;cursor:pointer}',
    '.tb-tt{font-size:19px;font-weight:800;line-height:1.2;flex:1;min-width:0}', '.tb-in{max-width:560px;margin:0 auto;padding:16px 16px calc(110px + env(safe-area-inset-bottom))}',
    '.tb-h{font-size:21px;font-weight:800;margin:20px 0 10px;line-height:1.25}', '.tb-p{font-size:16px;line-height:1.5;color:#3C4366;margin:0 0 12px}',
    '.tb-box{background:#fff;border:1.5px solid #EDE6DA;border-radius:20px;padding:16px;margin:12px 0}',
    '.tb-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;border:0;border-radius:16px;padding:14px;font:inherit;font-size:17px;font-weight:800;cursor:pointer;background:' + COR + ';color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.2);margin:8px 0;text-decoration:none;text-align:center;line-height:1.3}',
    '.tb-btn.wh{background:#fff;color:#1D2340;border:1.5px solid #EDE6DA;box-shadow:0 3px 0 #EDE6DA}', '.tb-btn.nv{background:#1D2340;box-shadow:0 4px 0 #0E1330}', '.tb-btn[disabled]{opacity:.55;cursor:default}',
    '.tb-row{display:flex;gap:10px;align-items:center}', '.tb-row>*{flex:1}',
    '.tb-mis{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid #F1ECE4}', '.tb-mis:first-child{border-top:0}',
    '.tb-mis .ck{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#EFE8DD;color:#5B6283;font-weight:900;font-size:15px}', '.tb-mis .ck.on{background:#127A4B;color:#fff}',
    '.tb-mis b{display:block;font-size:16px;line-height:1.3}', '.tb-mis small{display:block;font-size:14px;color:#4A5175}', '.tb-mis>div{flex:1;min-width:0}',
    '.tb-sem{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:8px}', '.tb-sem span{display:grid;place-items:center;height:40px;border-radius:12px;background:#F1ECE4;font-size:14px;font-weight:800;color:#4A5175}',
    '.tb-sem span.a{background:' + COR + ';color:#fff}', '.tb-sem span.p{background:#DCE7FF;color:#1D3A8A}', '.tb-sem span.h{outline:2px solid #1D2340}',
    '.tb-big{font-size:38px;font-weight:900;line-height:1}', '.tb-mini{font-size:14px;color:#4A5175;text-align:center;margin-top:6px;line-height:1.4}',
    '.tb-aviso{background:#E8F0FF;color:#1D3A8A;border-radius:16px;padding:12px 14px;font-size:15px;line-height:1.45;margin:10px 0}',
    '.tb-alerta{background:#FFE9D6;color:#7A2E00;border-radius:16px;padding:14px;font-size:16px;line-height:1.45;margin:10px 0}',
    '.tb-q{font-size:15px;font-weight:800;color:#4A5175;text-transform:uppercase;letter-spacing:.04em;margin:6px 0 8px}',
    '.tb-alvo{font-size:27px;font-weight:800;line-height:1.3;margin:4px 0}', '.tb-rom{display:block;font-size:16px;font-weight:600;color:#4A5175;margin-top:2px}', '.tb-pt{font-size:17px;color:#3C4366;line-height:1.4}',
    '.tb-ops{display:grid;gap:10px;margin:14px 0}', '.tb-op{display:block;width:100%;text-align:left;background:#fff;border:2px solid #E3DBCD;border-radius:16px;padding:14px 16px;font:inherit;font-size:17px;font-weight:700;color:#1D2340;cursor:pointer;min-height:54px;line-height:1.35;box-shadow:0 3px 0 #E3DBCD}',
    '.tb-op.ok{border-color:#127A4B;background:#E3F6EC;color:#0B4F31;box-shadow:0 3px 0 #127A4B}', '.tb-op.no{border-color:#C0392B;background:#FFE8E4;color:#7E1F14;box-shadow:0 3px 0 #C0392B}', '.tb-op[disabled]{cursor:default}',
    '.tb-ouvir{display:flex;align-items:center;justify-content:center;width:88px;height:88px;margin:8px auto;border-radius:24px;border:0;background:' + COR + ';color:#fff;font-size:36px;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.22)}',
    '.tb-fb{border-radius:18px;padding:14px 16px;margin:12px 0;font-size:16px;line-height:1.5}', '.tb-fb.ok{background:#E3F6EC;color:#0B4F31}', '.tb-fb.no{background:#FFE8E4;color:#7E1F14}', '.tb-fb.mid{background:#FFF1D6;color:#6B4200}',
    '.tb-fb b{font-size:17px}', '.tb-dica{display:block;margin-top:8px;padding-top:8px;border-top:1px solid rgba(0,0,0,.1)}',
    '.tb-mic{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:64px;border:0;border-radius:20px;background:#1D2340;color:#fff;font:inherit;font-size:18px;font-weight:800;cursor:pointer;margin:10px 0}',
    '.tb-mic.on{background:#C0392B;animation:tbp 1s infinite}', '@keyframes tbp{50%{transform:scale(.97)}}',
    '@media (prefers-reduced-motion:reduce){.tb-mic.on{animation:none}.tb-bar i{transition:none}}',
    '.tb-chips2{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}', '.tb-chips2 button,.tb-meta button{background:#fff;border:2px solid #E3DBCD;border-radius:14px;min-height:48px;font:inherit;font-size:16px;font-weight:800;color:#1D2340;cursor:pointer}',
    '.tb-chips2 button[aria-pressed=true],.tb-meta button[aria-pressed=true]{border-color:' + COR + ';background:' + COR2 + '}',
    '.tb-meta{display:grid;gap:10px}', '.tb-meta button{text-align:left;padding:12px 14px}', '.tb-meta small{display:block;font-weight:600;color:#4A5175;font-size:14px}',
    '.tb-toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99999;background:#1D2340;color:#fff;border-radius:16px;padding:12px 16px;font-size:15px;font-weight:700;line-height:1.35;max-width:min(92vw,420px);box-shadow:0 8px 24px rgba(0,0,0,.25);text-align:center}',
    '.tb-call{background:linear-gradient(180deg,#1D2340,#2B3266);color:#fff;border-radius:24px;padding:22px 16px;text-align:center}',
    '.tb-av{width:96px;height:96px;border-radius:50%;margin:4px auto 10px;display:grid;place-items:center;font-size:42px;font-weight:900;background:' + COR + ';color:#fff;border:4px solid rgba(255,255,255,.25)}',
    '.tb-av.fala{box-shadow:0 0 0 8px rgba(255,255,255,.12),0 0 0 16px rgba(255,255,255,.06)}',
    '.tb-call .nm{font-size:22px;font-weight:800}', '.tb-call .rl{font-size:15px;color:#D4D8F0}', '.tb-call .tm{font-size:16px;color:#D4D8F0;margin-top:4px;font-variant-numeric:tabular-nums}',
    '.tb-leg{background:rgba(255,255,255,.1);border-radius:16px;padding:12px;margin:14px 0 0;font-size:19px;font-weight:700;line-height:1.4}', '.tb-leg small{display:block;font-size:15px;font-weight:600;color:#D4D8F0;margin-top:4px}',
    '.tb-lnk{background:none;border:0;color:inherit;text-decoration:underline;font:inherit;font-size:15px;font-weight:700;cursor:pointer;padding:10px;min-height:44px}',
    '.tb-tr{border-top:1px solid #F1ECE4;padding:12px 0}', '.tb-tr:first-child{border-top:0}', '.tb-tr .q1{font-size:14px;color:#4A5175;font-weight:700}', '.tb-tr .q2{font-size:17px;font-weight:700;margin:2px 0}',
    '.tb-ponte{display:flex;gap:12px;align-items:flex-start;background:#1D2340;color:#fff;border-radius:20px;padding:16px;margin:14px 0;text-decoration:none}',
    '.tb-ponte .ic{flex:none;width:48px;height:48px;border-radius:14px;background:rgba(255,255,255,.14);display:grid;place-items:center;font-size:26px}',
    '.tb-ponte b{display:block;font-size:17px;line-height:1.3}', '.tb-ponte span{display:block;font-size:15px;color:#D4D8F0;line-height:1.4;margin-top:3px}', '.tb-ponte em{display:inline-block;margin-top:8px;font-style:normal;background:#FFD84D;color:#1D2340;border-radius:10px;padding:7px 12px;font-weight:800;font-size:15px}',
    '[dir=rtl].tb-t{display:block;text-align:right}', '.tb-ov [hidden]{display:none!important}', '.tb-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function divide(t) { var m = String(t).match(/^(.*?)\s*\(([^)]*)\)\s*$/); return m && m[1] ? [m[1], m[2]] : [String(t), '']; }
  function alvoHtml(t, cls) { var d = divide(t); return '<span class="tb-t ' + (cls || '') + '" lang="' + L + '"' + (RTL ? ' dir="rtl"' : '') + '>' + esc(d[0]) + (d[1] ? '<span class="tb-rom">' + esc(d[1]) + '</span>' : '') + '</span>'; }
  var tToast = 0, toastEl = null;
  function toast(msg) {
    try {
      if (!toastEl) { toastEl = el('div', 'tb-toast'); toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); }
      toastEl.textContent = msg; if (!toastEl.parentNode) document.body.appendChild(toastEl);
      clearTimeout(tToast); tToast = setTimeout(function () { if (toastEl.parentNode) toastEl.remove(); }, 3800);
    } catch (e) {}
  }

  /* ================= telas por cima do app ================= */
  var pilha = [];
  function abre(titulo, montar) {
    var ov = el('div', 'tb-ov'), top = el('div', 'tb-top'), x = el('button', 'tb-x', '←'), idt = 'tbt' + Date.now();
    x.setAttribute('aria-label', 'Voltar'); x.type = 'button';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', idt);
    var tt = el('h2', 'tb-tt', esc(titulo)); tt.id = idt; tt.style.margin = '0';
    top.appendChild(x); top.appendChild(tt); ov.appendChild(top);
    var inn = el('div', 'tb-in'); ov.appendChild(inn); document.body.appendChild(ov);
    pilha.push(ov); history.pushState({ tb: pilha.length }, '');
    x.onclick = function () { history.back(); };
    try { montar(inn, ov); } catch (e) { inn.innerHTML = '<p class="tb-p">Não deu para abrir agora. Volte e tente de novo.</p>'; }
    setTimeout(function () { try { x.focus({ preventScroll: true }); } catch (e) {} }, 30);
    return inn;
  }
  function fechaTopo() { var ov = pilha.pop(); if (ov) { para(); if (ov.__fim) try { ov.__fim(); } catch (e) {} ov.remove(); } atualizaCartao(); }
  window.addEventListener('popstate', function () { if (pilha.length) fechaTopo(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pilha.length) history.back(); });
  function troca(titulo, montar) { if (pilha.length) { var ov = pilha[pilha.length - 1]; ov.querySelector('.tb-tt').textContent = titulo; var inn = ov.querySelector('.tb-in'); inn.innerHTML = ''; ov.scrollTop = 0; montar(inn, ov); } else abre(titulo, montar); }

  /* ================= conteúdo → itens ================= */
  function linhasPrincipais(cont) {
    var ids = NIV.map(function (n) { return n[0]; });
    return (cont || []).filter(function (r) { return ids.indexOf(r.id) >= 0 && Array.isArray(r.data); })
      .sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); });
  }
  function k(t) { return semente(norm(t)).toString(36); }
  function itensDe(unid) {
    var out = [];
    if (MF) (unid.b || []).forEach(function (s) { (s.i || []).forEach(function (p) { if (p && p[0] && p[1] && String(p[0]).length <= 70) out.push({ a: String(p[0]), p: String(p[1]), c: (unid.t || '') + (s.h ? ' · ' + s.h : ''), u: unid.id }); }); });
    else (unid.turns || []).forEach(function (tu) {
      if (tu.n && tu.n[0]) out.push({ a: tu.n[0], p: tu.n[1] || '', c: unid.t || '', d: tu.tip || '', u: unid.id });
      (tu.o || []).forEach(function (o) { if (o && o[0]) out.push({ a: o[0], p: o[1] || '', c: unid.t || '', d: tu.tip || '', u: unid.id }); });
    });
    out.forEach(function (x) { x.k = k(x.a); });
    return out;
  }
  function feitosApp() { return (DADOS && DADOS.done) || {}; }
  function nivelAtual(linhas) {
    var done = feitosApp(), atual = null;
    if (MF && DADOS && DADOS.lvl) atual = linhas.filter(function (r) { return r.id === DADOS.lvl; })[0];
    if (!atual) atual = linhas.filter(function (r) { return r.data.some(function (u) { return !done[u.id]; }); })[0] || linhas[linhas.length - 1];
    return atual;
  }
  function poolItens(linhas) {
    var done = feitosApp(), atual = nivelAtual(linhas), pool = [], vistos = {};
    if (!atual) return pool;
    var unids = [];
    linhas.forEach(function (r) { r.data.forEach(function (u) { if (done[u.id]) unids.push(u); }); });
    var prox = atual.data.filter(function (u) { return !done[u.id]; }).slice(0, 2);
    unids = prox.concat(unids);
    if (!unids.length) unids = atual.data.slice(0, 2);
    unids.forEach(function (u) { itensDe(u).forEach(function (x) { if (!vistos[x.k]) { vistos[x.k] = 1; pool.push(x); } }); });
    return pool;
  }
  function todosItens(linhas) { var t = []; linhas.forEach(function (r) { r.data.forEach(function (u) { t = t.concat(itensDe(u)); }); }); return t; }
  function embaralha(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var INT = [1, 1, 3, 7, 14, 30];
  function montaLicao(linhas) {
    var h = hoje(), srs = S.srs;
    var devidos = Object.keys(srs).filter(function (x) { return srs[x][1] <= h; })
      .sort(function (a, b) { return srs[a][1] < srs[b][1] ? -1 : srs[a][1] > srs[b][1] ? 1 : srs[a][0] - srs[b][0]; })
      .slice(0, 5).map(function (x) { var s = srs[x]; return { a: s[3], p: s[4], c: s[5] || '', d: s[6] || '', k: x, rev: 1 }; });
    var pool = poolItens(linhas).filter(function (x) { return !srs[x.k]; });
    var novos = pool.slice(0, Math.max(3, 8 - devidos.length));
    var itens = devidos.concat(novos).slice(0, 8);
    if (itens.length < 4) {
      var extra = embaralha(Object.keys(srs)).slice(0, 8 - itens.length).map(function (x) { var s = srs[x]; return { a: s[3], p: s[4], c: s[5] || '', d: s[6] || '', k: x, rev: 1 }; });
      extra.forEach(function (e) { if (!itens.some(function (i) { return i.k === e.k; })) itens.push(e); });
    }
    var falas = 0, tipos = itens.map(function (it, i) {
      if (SRN && !semMic && falas < 2 && i % 3 === 2 && (it.rev || i >= 4) && limpa(it.a).length <= 60) { falas++; return 'falar'; }
      return i % 2 ? 'traduzir' : 'ouvir';
    });
    return itens.map(function (it, i) { return { it: it, tipo: tipos[i] }; });
  }
  function opcoes(item, todos, campo) {
    var vis = {}; vis[norm(item[campo])] = 1; vis['k' + item.k] = 1;
    var outro = campo === 'a' ? 'p' : 'a', proibido = norm(item[outro]);
    var mesmos = todos.filter(function (x) { return x.c === item.c; }), resto = todos;
    var out = [];
    [embaralha(mesmos.slice()), embaralha(resto.slice())].forEach(function (lista) {
      lista.forEach(function (x) { if (out.length >= 3) return; var n = norm(x[campo]); if (!n || vis[n] || vis['k' + x.k] || norm(x[outro]) === proibido) return; vis[n] = 1; vis['k' + x.k] = 1; out.push(x); });
    });
    return embaralha(out.concat([item]));
  }
  function registra(item, certo) {
    var s = S.srs[item.k], n = s ? s[0] : 0, e = s ? s[2] : 0;
    if (certo) n = Math.min(5, (s ? n + 1 : 1)); else { n = 0; e++; }
    S.srs[item.k] = [n, soma(hoje(), INT[n]), e, item.a, item.p, item.c || '', item.d || ''];
    if (item.rev) S.hoje.rev++;
    var ks = Object.keys(S.srs); if (ks.length > 1500) ks.sort(function (a, b) { return S.srs[b][1] < S.srs[a][1] ? -1 : 1; }).slice(1500).forEach(function (x) { delete S.srs[x]; });
  }
  function devidosAmanha() { var a = soma(hoje(), 1), n = 0; Object.keys(S.srs).forEach(function (x) { if (S.srs[x][1] <= a) n++; }); return n; }
  function devidosHoje() { var a = hoje(), n = 0; Object.keys(S.srs).forEach(function (x) { if (S.srs[x][1] <= a) n++; }); return n; }

  /* ================= medidor de nível ================= */
  function medidor(linhas) {
    var done = feitosApp(), out = [];
    NIV.forEach(function (n) {
      var r = linhas.filter(function (x) { return x.id === n[0]; })[0];
      if (!r) { out.push({ id: n[0], cod: n[1], nome: n[2], tem: false, pct: 0, falta: 0, tot: 0 }); return; }
      var tot = r.data.length, f = r.data.filter(function (u) { return done[u.id]; }).length;
      out.push({ id: n[0], cod: n[1], nome: n[2], tem: true, pct: tot ? Math.round(f * 100 / tot) : 0, f: f, tot: tot, falta: Math.max(0, Math.ceil(tot * 0.8) - f) });
    });
    return out;
  }
  var UN = MF ? ['mapa', 'mapas'] : ['conversa', 'conversas'];

  /* ================= certificado ================= */
  function certificado(nv) {
    var c = document.createElement('canvas'); c.width = 1600; c.height = 1130;
    var x = c.getContext('2d');
    x.fillStyle = '#FFF7EC'; x.fillRect(0, 0, 1600, 1130);
    x.strokeStyle = COR; x.lineWidth = 14; x.strokeRect(40, 40, 1520, 1050);
    x.strokeStyle = '#1D2340'; x.lineWidth = 3; x.strokeRect(70, 70, 1460, 990);
    x.textAlign = 'center'; x.fillStyle = '#1D2340';
    x.font = '800 44px system-ui, sans-serif'; x.fillText(NOME.toUpperCase() + ' · ' + G.N.toUpperCase(), 800, 190);
    x.font = '900 92px Georgia, serif'; x.fillText('Certificado de Progresso', 800, 330);
    x.font = '500 38px system-ui, sans-serif'; x.fillStyle = '#3C4366'; x.fillText('Este certificado reconhece que', 800, 440);
    x.font = '800 78px Georgia, serif'; x.fillStyle = COR; x.fillText(nomeCompleto(), 800, 560);
    x.fillStyle = '#1D2340'; x.font = '600 40px system-ui, sans-serif';
    x.fillText('concluiu ' + nv.pct + '% do nível ' + nv.cod + ' · ' + nv.nome, 800, 670);
    x.fillText('de ' + G.n + ' no app ' + NOME + ' (' + nv.f + ' de ' + nv.tot + ' ' + UN[1] + ').', 800, 730);
    x.font = '500 32px system-ui, sans-serif'; x.fillStyle = '#4A5175';
    var dt = new Date(); x.fillText('Emitido em ' + pad(dt.getDate()) + '/' + pad(dt.getMonth() + 1) + '/' + dt.getFullYear(), 800, 860);
    x.fillText((MF ? HOST_MF : HOST_PG).replace('https://', ''), 800, 910);
    x.font = '500 24px system-ui, sans-serif'; x.fillText('Certificado de progresso dentro do app. Não substitui diploma ou exame oficial.', 800, 1000);
    return c;
  }
  function baixaCert(nv) {
    var c = certificado(nv), nome = 'certificado-' + NOME.toLowerCase().replace(/\s+/g, '-') + '-' + G.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '-' + nv.id + '.png';
    S.cert[nv.id] = hoje(); salva();
    c.toBlob(function (b) {
      if (!b) return;
      try {
        var f = window.File ? new File([b], nome, { type: 'image/png' }) : null;
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Meu certificado ' + nv.cod }).catch(function () { baixaArq(b, nome); }); return; }
      } catch (e) {}
      baixaArq(b, nome);
    }, 'image/png');
  }
  function baixaArq(b, nome) { var u = URL.createObjectURL(b), a = el('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000); }

  /* ================= ponte entre os apps ================= */
  function ponte() {
    var m = meta(), temIrmao = MF ? !!m[PLANO_PG] : !!m[PLANO_MF];
    var host = MF ? HOST_PG : HOST_MF;
    var a = el('a', 'tb-ponte');
    if (temIrmao) {
      a.href = host + '/app';
      a.innerHTML = '<span class="ic" aria-hidden="true">' + (MF ? '🗣️' : '🗺️') + '</span><div><b>Continue no ' + IRMAO + '</b><span>' + (MF ? 'Use as palavras de hoje numa conversa por voz.' : 'Reforce o vocabulário com os mapas de palavras.') + '</span><em>Abrir o ' + IRMAO + ' →</em></div>';
    } else {
      a.href = host + '/?src=' + APP + '-app-turbo&utm_source=' + (MF ? 'mapafalante' : 'papogringo') + '&utm_medium=app&utm_campaign=ponte-turbo';
      a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = MF
        ? '<span class="ic" aria-hidden="true">🗣️</span><div><b>Você já aprendeu as palavras. Agora é hora de falar.</b><span>No Papo Gringo você conversa por voz com personagens em ' + G.n + ', atende ligações e recebe a correção na hora.</span><em>Conhecer o Papo Gringo →</em></div>'
        : '<span class="ic" aria-hidden="true">🗺️</span><div><b>Trave na hora de responder? Falta vocabulário.</b><span>O Mapa Falante organiza milhares de palavras e frases de ' + G.n + ' em mapas com áudio, do A1 ao C2.</span><em>Conhecer o Mapa Falante →</em></div>';
    }
    return a;
  }

  /* ================= lembrete (calendário) ================= */
  var HORAS = ['07:00', '08:00', '12:00', '13:00', '18:00', '19:00', '20:00', '21:00'];
  function telaInicio(depois) {
    abre('Monte seu hábito', function (inn) {
      inn.appendChild(el('p', 'tb-p', 'Quem estuda um pouco <b>todo dia</b> aprende mais do que quem estuda muito de vez em quando. Escolha sua meta e o horário do lembrete.'));
      inn.appendChild(el('h3', 'tb-h', 'Sua meta diária'));
      var mt = el('div', 'tb-meta'); mt.setAttribute('role', 'group'); mt.setAttribute('aria-label', 'Meta diária');
      [[5, 'Leve · 5 min por dia', 'Para dias corridos'], [10, 'Firme · 10 min por dia', 'O ritmo que mais dá resultado'], [15, 'Intensa · 15 min por dia', 'Para avançar rápido']].forEach(function (o) {
        var b = el('button', '', esc(o[1]) + '<small>' + esc(o[2]) + '</small>'); b.type = 'button';
        b.setAttribute('aria-pressed', String(S.meta === o[0]));
        b.onclick = function () { S.meta = o[0]; Array.prototype.forEach.call(mt.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); salva(); };
        mt.appendChild(b);
      });
      inn.appendChild(mt);
      inn.appendChild(el('h3', 'tb-h', 'Lembrete no seu calendário'));
      inn.appendChild(el('p', 'tb-p', 'Escolha a hora. O lembrete aparece todo dia no calendário do seu celular.'));
      var ch = el('div', 'tb-chips2'); ch.setAttribute('role', 'group'); ch.setAttribute('aria-label', 'Horário do lembrete');
      var lk = el('a', 'tb-btn nv', '⏰ Adicionar lembrete ao calendário');
      function poeLink() { lk.href = '/app/lembrete/' + (S.hora || '19:00').replace(':', '') + '.ics'; }
      HORAS.forEach(function (hh) {
        var b = el('button', '', hh); b.type = 'button'; b.setAttribute('aria-pressed', String((S.hora || '19:00') === hh));
        b.onclick = function () { S.hora = hh; Array.prototype.forEach.call(ch.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); poeLink(); salva(); };
        ch.appendChild(b);
      });
      inn.appendChild(ch); poeLink();
      lk.onclick = function () { if (!S.hora) S.hora = '19:00'; salva(); toast('Abra o arquivo e toque em “Adicionar” no calendário.'); };
      inn.appendChild(lk);
      var ok = el('button', 'tb-btn', 'Começar agora'); ok.type = 'button';
      ok.onclick = function () { S.ob = 1; salva(); history.back(); setTimeout(depois || telaDia, 250); };
      inn.appendChild(ok);
    });
  }

  /* ================= tela "Seu dia" ================= */
  function telaDia() {
    if (!carrega()) return;
    if (!S.ob) { telaInicio(telaDia); return; }
    abre('Seu dia de ' + G.n, function (inn) {
      inn.appendChild(el('p', 'tb-p', 'Carregando…'));
      Promise.all([dadosApp(), conteudo(), atualizaMeta()]).then(function (r) {
        juntaDiasApp(r[0]); processaFalhas(); dia(); confereDia(); confereMissoes(); salva();
        montaDia(inn, linhasPrincipais(r[1]));
      });
    });
  }
  function semana() {
    var w = el('div', 'tb-sem'), h = hoje(), nomes = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    for (var i = 6; i >= 0; i--) {
      var d = soma(h, -i), p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]), st = S.dias[d];
      var s = el('span', (st === 'a' ? 'a' : st === 'p' ? 'p' : '') + (i === 0 ? ' h' : ''), st === 'p' ? '🛡️' : nomes[dt.getDay()]);
      s.setAttribute('aria-label', (i === 0 ? 'Hoje' : pad(dt.getDate()) + '/' + pad(dt.getMonth() + 1)) + ': ' + (st === 'a' ? 'praticou' : st === 'p' ? 'protegido' : 'sem prática'));
      w.appendChild(s);
    }
    return w;
  }
  function montaDia(inn, linhas) {
    inn.innerHTML = '';
    var st = ofensiva(), h = S.hoje, minHoje = Math.floor(h.seg / 60);
    var top = el('div', 'tb-box');
    top.innerHTML = '<div class="tb-row" style="text-align:center"><div><div class="tb-big" aria-hidden="true">🔥 ' + st + '</div><div class="tb-mini">' + (st === 1 ? 'dia seguido' : 'dias seguidos') + '</div></div>' +
      '<div><div class="tb-big" aria-hidden="true">⚡ ' + h.xp + '</div><div class="tb-mini">XP hoje</div></div>' +
      '<div><div class="tb-big" aria-hidden="true">🛡️ ' + (S.prot || 0) + '</div><div class="tb-mini">proteções</div></div></div>' +
      '<p class="tb-sr">Ofensiva de ' + st + ' dias, ' + h.xp + ' XP hoje, ' + (S.prot || 0) + ' proteções.</p>';
    top.appendChild(semana());
    inn.appendChild(top);
    if (S.aviso) { inn.appendChild(el('div', 'tb-aviso', esc(S.aviso))); S.aviso = ''; salva(); }
    if (S.rev) {
      inn.appendChild(el('div', 'tb-alerta', '<b>Sua ofensiva de ' + S.rev.de + ' dias quebrou.</b> Dá para recuperar: faça <b>3 lições</b> até amanhã. Progresso: <b>' + S.rev.feitas + ' de 3</b>.'));
    } else if (!S.dias[hoje()]) {
      inn.appendChild(el('div', 'tb-alerta', st ? '<b>Não perca seus ' + st + ' dias seguidos!</b> Uma lição de 3 minutos já garante o dia de hoje.' : '<b>Comece sua ofensiva hoje.</b> Uma lição de 3 minutos já conta. A cada 7 dias seguidos você ganha 1 proteção 🛡️.'));
    }
    var mb = el('div', 'tb-box');
    mb.innerHTML = '<div class="tb-row"><b style="font-size:17px">Meta de hoje</b><span style="text-align:right;font-weight:800">' + Math.min(minHoje, S.meta) + ' de ' + S.meta + ' min</span></div>' +
      '<div class="tb-bar" role="progressbar" aria-label="Meta de hoje" aria-valuemin="0" aria-valuemax="' + S.meta + '" aria-valuenow="' + Math.min(minHoje, S.meta) + '"><i style="width:' + Math.min(100, Math.round(h.seg * 100 / (S.meta * 60))) + '%"></i></div>';
    inn.appendChild(mb);
    var dv = devidosHoje();
    var go = el('button', 'tb-btn', h.lic ? '⚡ Fazer mais uma lição' : '⚡ Começar a lição do dia'); go.type = 'button';
    go.onclick = function () { licao(linhas); };
    inn.appendChild(go);
    inn.appendChild(el('p', 'tb-mini', '8 exercícios · ' + (dv ? dv + (dv === 1 ? ' palavra para revisar' : ' palavras para revisar') + ' hoje' : 'palavras novas + revisão na hora certa')));
    if (!MF) {
      var lg = el('button', 'tb-btn nv', '📞 Modo Ligação: atenda e responda falando'); lg.type = 'button';
      lg.onclick = function () { ligacao(linhas); };
      inn.appendChild(lg);
    }
    inn.appendChild(el('h3', 'tb-h', 'Missões de hoje'));
    var mbx = el('div', 'tb-box');
    missoesHoje().forEach(function (id) {
      var m = MISS[id], alvo = val(m.a), v = Math.min(alvo, m.m(h)), ok = v >= alvo;
      var txt = m.min ? Math.floor(v / 60) + ' de ' + Math.round(alvo / 60) + ' min' : v + ' de ' + alvo;
      var r = el('div', 'tb-mis', '<span class="ck' + (ok ? ' on' : '') + '" aria-hidden="true">' + (ok ? '✓' : '') + '</span><div><b>' + esc(val(m.t)) + '</b><div class="tb-bar" aria-hidden="true"><i style="width:' + Math.round(v * 100 / alvo) + '%"></i></div><small>' + (ok ? 'Feita! +15 XP' : txt + ' · vale 15 XP') + '</small></div>');
      r.setAttribute('aria-label', val(m.t) + ': ' + (ok ? 'feita' : txt));
      mbx.appendChild(r);
    });
    inn.appendChild(mbx);
    var ym = hoje().slice(0, 7), md = S.mes[ym] || 0, mesN = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+ym.slice(5) - 1];
    inn.appendChild(el('div', 'tb-box', '<div class="tb-row"><b style="font-size:17px">' + (md >= 20 ? '🏅 Medalha de ' + mesN + ' conquistada!' : '🏅 Medalha de ' + mesN) + '</b><span style="text-align:right;font-weight:800">' + Math.min(md, 20) + ' de 20 dias</span></div><div class="tb-bar" role="progressbar" aria-label="Medalha do mês" aria-valuemin="0" aria-valuemax="20" aria-valuenow="' + Math.min(md, 20) + '"><i style="width:' + Math.min(100, md * 5) + '%"></i></div><small class="tb-mini" style="display:block;text-align:left">Complete as 3 missões em 20 dias do mês.</small>'));
    // nível
    var med = medidor(linhas), at = med.filter(function (x) { return x.tem && x.pct < 100; })[0] || med.filter(function (x) { return x.tem; }).slice(-1)[0];
    inn.appendChild(el('h3', 'tb-h', MF ? 'Seu nível' : 'Seu progresso'));
    if (at) {
      var prox = med[med.indexOf(at) + 1];
      var nb = el('div', 'tb-box');
      nb.innerHTML = '<div class="tb-row"><b style="font-size:18px">' + esc(at.cod + ' · ' + at.nome) + '</b><span style="text-align:right;font-weight:900;font-size:20px">' + at.pct + '%</span></div>' +
        '<div class="tb-bar" role="progressbar" aria-label="Progresso no nível ' + esc(at.cod) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + at.pct + '"><i style="width:' + at.pct + '%"></i></div>' +
        '<p class="tb-p" style="margin:8px 0 0">' + (at.falta ? 'Faltam <b>' + at.falta + ' ' + (at.falta === 1 ? UN[0] : UN[1]) + '</b> para liberar seu certificado ' + esc(at.cod) + (prox ? ' e chegar ao ' + esc(prox.cod) : '') + '.' : 'Você liberou o certificado do ' + esc(at.cod) + '! 🎉') + '</p>';
      med.filter(function (x) { return x.tem && x.pct >= 80; }).forEach(function (x) {
        var b = el('button', 'tb-btn wh', '🎓 Baixar certificado ' + esc(x.cod)); b.type = 'button'; b.onclick = function () { baixaCert(x); }; nb.appendChild(b);
      });
      var trancados = med.filter(function (x) { return !x.tem; });
      if (trancados.length) nb.appendChild(el('p', 'tb-mini', '🔒 ' + trancados.map(function (x) { return x.cod; }).join(', ') + (MF ? ' fazem parte do plano Completo.' : ' fazem parte do plano Completo.')));
      inn.appendChild(nb);
    } else inn.appendChild(el('p', 'tb-p', 'Abra seu primeiro ' + UN[0] + ' para começar a medir seu nível.'));
    inn.appendChild(ponte());
    var lb = el('button', 'tb-btn wh', '⏰ ' + (S.hora ? 'Lembrete às ' + S.hora + ' · Meta de ' + S.meta + ' min · trocar' : 'Escolher meta e lembrete diário')); lb.type = 'button';
    lb.onclick = function () { history.back(); setTimeout(function () { telaInicio(telaDia); }, 250); };
    inn.appendChild(lb);
  }

  /* ================= lição do dia ================= */
  function licao(linhas) {
    var plano = montaLicao(linhas);
    if (!plano.length) { toast('Abra um ' + UN[0] + ' no app primeiro e volte aqui para treinar.'); return; }
    var todos = todosItens(linhas);
    var i = 0, acertos = 0, xp = 0, seq = 0, erros = [], fila = plano.slice(), extra = {};
    troca('Lição do dia', function (inn, ov) {
      var bar = el('div', 'tb-bar', '<i style="width:0%"></i>'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Progresso da lição'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(fila.length));
      inn.appendChild(bar);
      var area = el('div'); inn.appendChild(area);
      var live = el('div'); live.setAttribute('aria-live', 'polite'); live.className = 'tb-sr'; inn.appendChild(live);
      function prog() { bar.firstChild.style.width = Math.round(i * 100 / fila.length) + '%'; bar.setAttribute('aria-valuemax', String(fila.length)); bar.setAttribute('aria-valuenow', String(i)); }
      function proximo() {
        prog(); area.innerHTML = ''; ov.scrollTop = 0;
        if (i >= fila.length) { fim(); return; }
        var e = fila[i];
        if (e.tipo === 'falar' && (semMic || !SRN)) e.tipo = 'traduzir';
        if (e.tipo === 'ouvir') exOuvir(e); else if (e.tipo === 'traduzir') exTraduzir(e); else exFalar(e);
      }
      function resposta(e, certo, escolhido, extraHtml, neutro) {
        var it = e.it, segunda = !!e.seg || !!neutro;
        if (!segunda) registra(it, certo);
        if (certo) { acertos++; seq++; S.hoje.acertos++; if (seq > S.hoje.maxSeq) S.hoje.maxSeq = seq; xp += 10; ganhaXp(10); }
        else { seq = 0; if (!segunda && !extra[it.k]) { extra[it.k] = 1; fila.push({ it: it, tipo: e.tipo === 'falar' ? 'traduzir' : e.tipo, seg: 1 }); } erros.push(it); }
        var fb = el('div', 'tb-fb ' + (certo ? 'ok' : 'no'));
        var h = certo ? '<b>' + (seq >= 3 ? '🔥 ' + seq + ' seguidas!' : 'Isso aí!') + '</b> +10 XP' : '<b>Quase!</b> A resposta certa é: ' + alvoHtml(it.a) + ' <span>= ' + esc(it.p) + '</span>';
        if (!certo) {
          var dica = '';
          if (escolhido && escolhido.k !== it.k) dica += 'Você escolheu “' + esc(divide(escolhido.a)[0]) + '”, que quer dizer “' + esc(escolhido.p) + '”. ';
          if (it.d) dica += esc(it.d);
          else if (it.c) dica += 'Essa ' + (MF ? 'expressão está no mapa' : 'frase está na conversa') + ' “' + esc(it.c) + '”. Ela volta amanhã para você fixar.';
          if (dica) h += '<span class="tb-dica">💡 ' + dica + '</span>';
        }
        if (extraHtml) h += extraHtml;
        fb.innerHTML = h; area.appendChild(fb);
        live.textContent = certo ? 'Certo!' : 'Errado. A resposta certa é ' + divide(it.a)[0] + ', ' + it.p;
        var c = el('button', 'tb-btn', 'Continuar'); c.type = 'button';
        c.onclick = function () { i++; salva(); proximo(); };
        area.appendChild(c); setTimeout(function () { try { c.focus(); } catch (er) {} }, 30);
        if (!certo) fala(it.a);
      }
      function exOuvir(e) {
        var it = e.it, ops = opcoes(it, todos, 'p');
        area.appendChild(el('div', 'tb-q', e.it.rev ? 'Revisão · O que você ouviu?' : 'Palavra nova · Ouça e escolha o significado'));
        var b = el('button', 'tb-ouvir', '🔊'); b.type = 'button'; b.setAttribute('aria-label', 'Ouvir de novo'); b.onclick = function () { fala(it.a); };
        area.appendChild(b);
        var mostra = el('button', 'tb-lnk', 'Mostrar o texto'); mostra.type = 'button'; mostra.style.display = 'block'; mostra.style.margin = '0 auto';
        mostra.onclick = function () { mostra.outerHTML = '<div class="tb-alvo" style="text-align:center">' + alvoHtml(it.a) + '</div>'; };
        area.appendChild(mostra);
        var box = el('div', 'tb-ops'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Escolha o significado');
        ops.forEach(function (o) {
          var bt = el('button', 'tb-op', esc(o.p)); bt.type = 'button';
          bt.onclick = function () {
            Array.prototype.forEach.call(box.children, function (x) { x.disabled = true; });
            var certo = o.k === it.k; bt.classList.add(certo ? 'ok' : 'no');
            if (!certo) Array.prototype.forEach.call(box.children, function (x, j) { if (ops[j].k === it.k) x.classList.add('ok'); });
            var t = area.querySelector('.tb-lnk'); if (t) t.outerHTML = '<div class="tb-alvo" style="text-align:center">' + alvoHtml(it.a) + '</div>';
            resposta(e, certo, o);
          };
          box.appendChild(bt);
        });
        area.appendChild(box);
        setTimeout(function () { fala(it.a); }, 250);
      }
      function exTraduzir(e) {
        var it = e.it, ops = opcoes(it, todos, 'a');
        area.appendChild(el('div', 'tb-q', 'Como se diz em ' + G.n + '?'));
        area.appendChild(el('div', 'tb-alvo', esc(it.p)));
        var box = el('div', 'tb-ops'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Escolha a frase em ' + G.n);
        ops.forEach(function (o) {
          var bt = el('button', 'tb-op', alvoHtml(o.a)); bt.type = 'button';
          bt.onclick = function () {
            Array.prototype.forEach.call(box.children, function (x) { x.disabled = true; });
            var certo = o.k === it.k; bt.classList.add(certo ? 'ok' : 'no');
            if (!certo) Array.prototype.forEach.call(box.children, function (x, j) { if (ops[j].k === it.k) x.classList.add('ok'); });
            if (certo) fala(it.a);
            resposta(e, certo, o);
          };
          box.appendChild(bt);
        });
        area.appendChild(box);
      }
      function exFalar(e) {
        var it = e.it, tent = 0;
        area.appendChild(el('div', 'tb-q', 'Fale em voz alta'));
        var bx = el('div', 'tb-box', '<div class="tb-alvo">' + alvoHtml(it.a) + '</div><div class="tb-pt">' + esc(it.p) + '</div>');
        var ou = el('button', 'tb-btn wh', '🔊 Ouvir antes'); ou.type = 'button'; ou.onclick = function () { fala(it.a); };
        bx.appendChild(ou); area.appendChild(bx);
        var mic = el('button', 'tb-mic', '🎤 Toque e fale'); mic.type = 'button';
        var res = el('div'); res.setAttribute('aria-live', 'polite');
        var pula = el('button', 'tb-lnk', 'Não posso falar agora'); pula.type = 'button';
        pula.onclick = function () { e.tipo = 'traduzir'; proximo(); };
        mic.onclick = function () {
          para(); mic.classList.add('on'); mic.textContent = '🎙️ Ouvindo… fale agora'; mic.disabled = true;
          ouvir(function (alts, err) {
            mic.classList.remove('on'); mic.disabled = false; mic.textContent = '🎤 Tentar de novo';
            if (!alts) {
              if (semMic) { res.innerHTML = '<div class="tb-fb mid">O microfone está bloqueado. Vamos seguir sem falar por enquanto.</div>'; setTimeout(function () { e.tipo = 'traduzir'; proximo(); }, 1600); }
              else res.innerHTML = '<div class="tb-fb mid">Não consegui ouvir. Fale um pouco mais perto do celular.</div>';
              return;
            }
            var r = nota(it.a, alts); tent++;
            if (r.pct >= 70) { mic.remove(); pula.remove(); res.innerHTML = ''; resposta(e, true, null, '<span class="tb-dica">Você disse: “' + esc(r.dito) + '” · ' + r.pct + '% de acerto</span>'); return; }
            if (tent >= 2) { mic.remove(); pula.remove(); res.innerHTML = ''; resposta(e, false, null, (r.faltou.length ? '<span class="tb-dica">Faltou: ' + esc(r.faltou.slice(0, 6).join(' ')) + '. Ouça e repita devagar.</span>' : '') + '<span class="tb-dica">Treino de fala não tira pontos da sua revisão. Continue praticando!</span>', true); return; }
            res.innerHTML = '<div class="tb-fb mid"><b>' + r.pct + '%.</b> Quase! ' + (r.faltou.length ? 'Faltou: <b>' + esc(r.faltou.slice(0, 6).join(' ')) + '</b>.' : '') + ' Ouça e tente de novo.</div>';
            fala(it.a);
          });
        };
        area.appendChild(mic); area.appendChild(res); area.appendChild(pula);
      }
      function fim() {
        S.hoje.lic++;
        if (S.rev) { S.rev.feitas++; if (S.rev.feitas >= 3) { S.rev.dias.forEach(function (d) { S.dias[d] = 'p'; }); toast('🔥 Ofensiva de ' + S.rev.de + ' dias recuperada!'); S.rev = null; } }
        ganhaXp(20); xp += 20; confereDia(); confereMissoes(); salva(true);
        var total = plano.length, pct = Math.round(acertos * 100 / Math.max(1, fila.length));
        area.innerHTML = '';
        area.appendChild(el('div', 'tb-box', '<div style="text-align:center"><div style="font-size:56px" aria-hidden="true">🏆</div><h3 class="tb-h" style="margin-top:4px">Lição concluída!</h3>' +
          '<div class="tb-row" style="text-align:center;margin-top:8px"><div><div class="tb-big">+' + xp + '</div><div class="tb-mini">XP</div></div><div><div class="tb-big">' + pct + '%</div><div class="tb-mini">de acerto</div></div><div><div class="tb-big">🔥 ' + ofensiva() + '</div><div class="tb-mini">dias</div></div></div></div>'));
        var am = devidosAmanha();
        area.appendChild(el('p', 'tb-p', '📅 ' + (am ? '<b>' + am + (am === 1 ? ' palavra volta' : ' palavras voltam') + ' amanhã</b> para revisão, no momento certo para não esquecer.' : 'Volte amanhã para manter a ofensiva.') + (S.rev ? ' Faltam <b>' + (3 - S.rev.feitas) + ' lições</b> para recuperar sua ofensiva.' : '')));
        if (erros.length) {
          var eb = el('div', 'tb-box', '<b style="font-size:17px">Para revisar com calma</b>');
          var vis = {};
          erros.forEach(function (x) { if (vis[x.k]) return; vis[x.k] = 1; var r = el('div', 'tb-tr', '<div class="q2">' + alvoHtml(x.a) + '</div><div class="q1">' + esc(x.p) + '</div>'); var b = el('button', 'tb-lnk', '🔊 Ouvir'); b.type = 'button'; b.onclick = function () { fala(x.a); }; r.appendChild(b); eb.appendChild(r); });
          area.appendChild(eb);
        }
        area.appendChild(ponte());
        var mais = el('button', 'tb-btn', '⚡ Mais uma lição'); mais.type = 'button'; mais.onclick = function () { licao(linhas); };
        var volta = el('button', 'tb-btn wh', 'Voltar para o seu dia'); volta.type = 'button'; volta.onclick = function () { troca('Seu dia de ' + G.n, function (inn2) { montaDia(inn2, linhas); }); };
        area.appendChild(mais); area.appendChild(volta);
        prog(); bar.firstChild.style.width = '100%';
      }
      proximo();
    });
  }

  /* ================= Modo Ligação (Papo Gringo) ================= */
  function ligacao(linhas) {
    var done = feitosApp(), convs = [];
    linhas.forEach(function (r) { r.data.forEach(function (c) { if (c.turns && c.turns.length) convs.push(c); }); });
    if (!convs.length) { toast('Nenhuma conversa liberada ainda.'); return; }
    var feitas = convs.filter(function (c) { return done[c.id]; }), novas = convs.filter(function (c) { return !done[c.id]; });
    var c = (feitas.length && Math.random() < 0.5 ? feitas[Math.floor(Math.random() * feitas.length)] : novas[0]) || convs[Math.floor(Math.random() * convs.length)];
    var t0 = Date.now(), timer = 0, ti = 0, auto = false, ativo = true, reg = [], rec = null;
    troca('Modo Ligação', function (inn, ov) {
      ov.__fim = function () { ativo = false; clearInterval(timer); try { rec && rec.abort(); } catch (e) {} };
      var call = el('div', 'tb-call');
      var ini = esc(String(c.who || '?').charAt(0));
      call.innerHTML = '<div class="tb-av" aria-hidden="true">' + ini + '</div><div class="nm">' + esc(c.who || 'Ligação') + '</div><div class="rl">' + esc(c.role || '') + '</div><div class="tm" aria-live="off">00:00</div><div class="tb-leg" aria-live="polite">Chamando…</div>';
      inn.appendChild(call);
      inn.appendChild(el('p', 'tb-mini', esc(c.sc || '') + (c.t ? ' · ' + esc(c.t) : '')));
      var area = el('div'); inn.appendChild(area);
      var av = call.querySelector('.tb-av'), tm = call.querySelector('.tm'), leg = call.querySelector('.tb-leg');
      timer = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); tm.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); }, 1000);
      function personagemFala(txt, pt, depois) {
        if (!ativo) return;
        av.classList.add('fala');
        leg.innerHTML = alvoHtml(txt) + '<small class="tb-trd" hidden>' + esc(pt || '') + '</small>';
        area.innerHTML = '';
        var tr = el('button', 'tb-lnk', 'Mostrar tradução'); tr.type = 'button'; tr.style.color = '#1D2340';
        tr.onclick = function () { var s = leg.querySelector('.tb-trd'); if (s) s.hidden = false; tr.remove(); };
        area.appendChild(tr);
        fala(txt, function () { av.classList.remove('fala'); if (ativo) depois(); });
      }
      function suaVez() {
        var tu = c.turns[ti], ops = (tu.o || []).filter(function (o) { return o && o[0]; });
        var bloco = el('div');
        if (!ops.length) {
          var tchau = el('button', 'tb-btn', ti >= c.turns.length - 1 ? '👋 Despedir e encerrar a ligação' : 'Continuar a ligação'); tchau.type = 'button';
          tchau.onclick = function () { tchau.disabled = true; avanca({ dito: '', pct: null, faltou: [], tocou: 1 }); };
          bloco.appendChild(tchau); area.appendChild(bloco); setTimeout(function () { try { tchau.focus(); } catch (e) {} }, 30);
          return;
        }
        var mic = el('button', 'tb-mic', '🎤 Sua vez: responda falando'); mic.type = 'button';
        var res = el('div'); res.setAttribute('aria-live', 'polite');
        var sug = el('button', 'tb-lnk', 'Ver sugestões de resposta'); sug.type = 'button'; sug.style.color = '#1D2340';
        var opsBox = el('div', 'tb-ops'); opsBox.hidden = true;
        ops.forEach(function (o) {
          var b = el('button', 'tb-op', alvoHtml(o[0]) + '<span style="display:block;font-size:15px;font-weight:600;color:#4A5175">' + esc(o[1] || '') + '</span>'); b.type = 'button';
          b.onclick = function () { fala(o[0], function () { avanca({ dito: o[0], pct: null, faltou: [], tocou: 1 }); }); Array.prototype.forEach.call(opsBox.children, function (x) { x.disabled = true; }); };
          opsBox.appendChild(b);
        });
        sug.onclick = function () { opsBox.hidden = false; sug.remove(); };
        var tent = 0;
        function escuta() {
          if (!ativo) return;
          mic.classList.add('on'); mic.disabled = true; mic.textContent = '🎙️ Ouvindo… pode falar';
          rec = ouvir(function (alts) {
            rec = null; if (!ativo) return;
            mic.classList.remove('on'); mic.disabled = false; mic.textContent = '🎤 Falar de novo';
            if (!alts || !alts.length) {
              if (semMic || !SRN) { mic.remove(); opsBox.hidden = false; sug.remove(); res.innerHTML = '<div class="tb-fb mid">Sem microfone agora. Toque numa resposta para seguir a ligação.</div>'; }
              else res.innerHTML = '<div class="tb-fb mid">Não ouvi. Toque no microfone e fale.</div>';
              return;
            }
            var melhor = { pct: -1 };
            ops.forEach(function (o) { var r = nota(o[0], alts); if (r.pct > melhor.pct) { melhor = r; melhor.alvo = o; } });
            tent++;
            if (melhor.pct >= 60 || tent >= 2) { auto = true; avanca(melhor); return; }
            res.innerHTML = '<div class="tb-fb mid">Entendi “' + esc(alts[0]) + '”. Tente de novo, ou veja as sugestões.</div>';
          });
        }
        mic.onclick = escuta;
        if (!SRN || semMic) { opsBox.hidden = false; bloco.appendChild(el('div', 'tb-fb mid', 'Seu navegador não ouve a voz. Toque numa resposta para seguir a ligação.')); }
        else bloco.appendChild(mic);
        bloco.appendChild(res); if (SRN && !semMic) bloco.appendChild(sug); bloco.appendChild(opsBox);
        area.appendChild(bloco);
        if (auto && SRN && !semMic) setTimeout(escuta, 300);
      }
      function avanca(r) {
        var tu = c.turns[ti];
        reg.push({ n: tu.n, dito: r.dito || '', pct: r.pct, faltou: r.faltou || [], tip: tu.tip || '', alvo: r.alvo, tocou: r.tocou });
        if (r.pct != null && r.pct >= 60) { ganhaXp(10); S.hoje.acertos++; }
        ti++;
        if (ti >= c.turns.length) { encerra(); return; }
        personagemFala(c.turns[ti].n[0], c.turns[ti].n[1], suaVez);
      }
      function encerra() {
        ativo = false; clearInterval(timer);
        var secs = Math.round((Date.now() - t0) / 1000);
        S.hoje.lig++; ganhaXp(20); confereDia(); confereMissoes(); salva(true);
        var voz = reg.filter(function (x) { return x.pct != null; }), respostas = reg.filter(function (x) { return x.dito; }), media = voz.length ? Math.round(voz.reduce(function (s, x) { return s + x.pct; }, 0) / voz.length) : 0;
        troca('Resumo da ligação', function (inn2) {
          inn2.appendChild(el('div', 'tb-box', '<div style="text-align:center"><div style="font-size:52px" aria-hidden="true">📞</div><h3 class="tb-h" style="margin-top:4px">Ligação com ' + esc(c.who || '') + ' encerrada</h3>' +
            '<div class="tb-row" style="text-align:center"><div><div class="tb-big">' + pad(Math.floor(secs / 60)) + ':' + pad(secs % 60) + '</div><div class="tb-mini">duração</div></div><div><div class="tb-big">' + voz.length + '/' + respostas.length + '</div><div class="tb-mini">respostas faladas</div></div><div><div class="tb-big">' + (voz.length ? media + '%' : '—') + '</div><div class="tb-mini">pronúncia</div></div></div></div>'));
          var tb = el('div', 'tb-box', '<b style="font-size:17px">Como foi, frase por frase</b>');
          reg.forEach(function (x) {
            var r = el('div', 'tb-tr');
            var h = '<div class="q1">' + esc(c.who || '') + ' disse:</div><div class="q2">' + alvoHtml(x.n[0]) + '</div><div class="q1">' + esc(x.n[1] || '') + '</div>';
            if (x.dito) h += '<div class="q1" style="margin-top:6px">Você ' + (x.tocou ? 'escolheu' : 'disse') + ':</div><div class="q2">' + esc(x.dito) + (x.pct != null ? ' <span class="tb-chip ' + (x.pct >= 80 ? '' : 'fogo') + '">' + x.pct + '%</span>' : '') + '</div>';
            else if (x.pct == null) h += '<div class="q1" style="margin-top:6px">Fim da conversa 👋</div>';
            if (x.faltou && x.faltou.length && x.pct != null && x.pct < 100 && x.alvo) h += '<div class="q1">Resposta modelo: <span lang="' + L + '">' + esc(divide(x.alvo[0])[0]) + '</span> · faltou: ' + esc(x.faltou.slice(0, 6).join(' ')) + '</div>';
            if (x.tip) h += '<div class="tb-aviso">💡 ' + esc(x.tip) + '</div>';
            r.innerHTML = h; tb.appendChild(r);
          });
          inn2.appendChild(tb);
          inn2.appendChild(el('p', 'tb-p', 'As frases desta ligação entram na sua revisão inteligente: elas voltam nos próximos dias para ficar na memória.'));
          reg.forEach(function (x) { var it = { a: x.n[0], p: x.n[1] || '', c: c.t || '', d: x.tip || '' }; it.k = k(it.a); if (!S.srs[it.k]) S.srs[it.k] = [0, soma(hoje(), 1), 0, it.a, it.p, it.c, it.d]; });
          salva();
          var de = el('button', 'tb-btn', '📞 Atender outra ligação'); de.type = 'button'; de.onclick = function () { ligacao(linhas); };
          var vo = el('button', 'tb-btn wh', 'Voltar para o seu dia'); vo.type = 'button'; vo.onclick = function () { troca('Seu dia de ' + G.n, function (i3) { montaDia(i3, linhas); }); };
          inn2.appendChild(de); inn2.appendChild(vo);
          inn2.appendChild(ponte());
        });
      }
      var nome = primeiroNome();
      var atende = el('button', 'tb-btn', '📞 Atender a ligação'); atende.type = 'button';
      atende.onclick = function () {
        atende.remove(); t0 = Date.now();
        var comeca = function () { personagemFala(c.turns[0].n[0], c.turns[0].n[1], suaVez); };
        if (nome) { leg.innerHTML = alvoHtml(G.oi.replace('{n}', nome)); av.classList.add('fala'); fala(G.oi.replace('{n}', nome), function () { av.classList.remove('fala'); setTimeout(comeca, 250); }); }
        else comeca();
      };
      area.appendChild(atende);
      area.appendChild(el('p', 'tb-mini', 'Use fone ou deixe o volume alto. Você responde falando, como numa ligação de verdade.'));
    });
  }

  /* ================= cartão na tela inicial ================= */
  var cartaoEl = null;
  function textoCartao() {
    dia();
    var st = ofensiva(), h = S.hoje, mn = Math.floor(h.seg / 60), mis = missoesHoje().filter(function (id) { return h.miss[id]; }).length;
    var tit, sub, cta;
    if (!S.ob) { tit = 'Novo: seu treino diário de ' + G.n; sub = 'Lição de 3 minutos, revisão na hora certa, missões, ofensiva com proteção' + (MF ? ' e certificado de nível.' : ', Modo Ligação e certificado.'); cta = '⚡ Montar meu hábito'; }
    else if (S.rev) { tit = 'Recupere sua ofensiva de ' + S.rev.de + ' dias'; sub = 'Faça 3 lições até amanhã (' + S.rev.feitas + ' de 3).'; cta = '🔥 Recuperar agora'; }
    else if (!S.dias[hoje()]) { tit = st ? 'Proteja seus ' + st + ' dias seguidos' : 'Comece sua ofensiva hoje'; sub = 'Uma lição rápida já garante o dia. Missões: ' + mis + ' de 3.'; cta = '⚡ Fazer a lição do dia'; }
    else { tit = 'Dia garantido! 🔥 ' + st + (st === 1 ? ' dia' : ' dias'); sub = 'Missões: ' + mis + ' de 3 · meta: ' + Math.min(mn, S.meta) + ' de ' + S.meta + ' min.'; cta = mis < 3 ? '🎯 Completar as missões' : '⚡ Treinar mais'; }
    return { st: st, xp: h.xp, prot: S.prot || 0, tit: tit, sub: sub, cta: cta, pct: Math.min(100, Math.round(h.seg * 100 / (S.meta * 60))), mn: Math.min(mn, S.meta) };
  }
  function desenhaCartao(b) {
    var t = textoCartao();
    b.innerHTML = '<span class="tb-chips"><span class="tb-chip fogo">🔥 ' + t.st + '</span><span class="tb-chip">⚡ ' + t.xp + ' XP</span><span class="tb-chip off">🛡️ ' + t.prot + '</span></span>' +
      '<span class="tb-ct">' + esc(t.tit) + '</span><span class="tb-cs">' + esc(t.sub) + '</span>' +
      (S.ob ? '<span class="tb-bar" aria-hidden="true" style="display:block"><i style="width:' + t.pct + '%"></i></span>' : '') +
      '<span class="tb-go">' + esc(t.cta) + '</span>';
    b.setAttribute('aria-label', t.tit + '. ' + t.sub + ' Ofensiva de ' + t.st + ' dias, ' + t.xp + ' XP hoje, ' + t.prot + ' proteções. ' + t.cta.replace(/^\W+\s*/, ''));
  }
  function atualizaCartao() { try { if (cartaoEl && cartaoEl.isConnected && S) desenhaCartao(cartaoEl); } catch (e) {} }
  function achaAncora() {
    var rx = MF ? /^\s*Seu nível\s*$/ : /^\s*Suas trilhas\s*$/;
    return Array.prototype.find.call(document.querySelectorAll('h1,h2,h3,div,span,p'), function (e) { return e.childElementCount === 0 && rx.test(e.textContent) && !e.closest('.tb-ov,.mfx-ov,.tb-sec'); });
  }
  var iniciou = '';
  function cartao() {
    if (pilha.length) return;
    if (!sessao() || !carrega()) return;
    if (document.querySelector('.tb-sec')) { atualizaCartao(); return; }
    var anc = achaAncora(); if (!anc) return;
    var ref = MF ? anc.parentElement : anc;
    if (!ref || !ref.parentElement) return;
    var pai = ref.parentElement, antes = ref;
    var p = ref.previousElementSibling;
    while (p && (p.classList.contains('mfx-sec') || p.classList.contains('pgp-sec'))) { antes = p; p = p.previousElementSibling; }
    var sec = el('section', 'tb-sec'); sec.setAttribute('aria-label', 'Seu treino diário');
    var b = el('button', 'tb-card'); b.type = 'button'; b.onclick = telaDia;
    cartaoEl = b; desenhaCartao(b); sec.appendChild(b);
    pai.insertBefore(sec, antes);
    if (iniciou !== uid()) {
      iniciou = uid();
      baixaNuvem().then(function () { return dadosApp(); }).then(function (d) { juntaDiasApp(d); processaFalhas(); confereDia(); salva(); atualizaCartao(); });
    }
  }
  var agenda = 0;
  try { new MutationObserver(function () { if (agenda) return; agenda = setTimeout(function () { agenda = 0; try { cartao(); } catch (e) {} }, 150); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { try { cartao(); } catch (e) {} });
  setTimeout(function () { try { cartao(); } catch (e) {} }, 800);
  if (/[?&#]turbo\b/.test(location.href)) {
    var tent = 0, it = setInterval(function () { tent++; if (sessao() && document.querySelector('.tb-sec')) { clearInterval(it); telaDia(); } else if (tent > 40) clearInterval(it); }, 500);
  }
})();
