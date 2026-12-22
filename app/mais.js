/* Mapa Falante (idiomas) · Passaporte: Conversação em 30 dias no idioma + os outros 9 idiomas + Braille e Libras.
   Fica por cima do app, sem mexer no código dele. O idioma vem do atributo data-l do <script>. */
(function () {
  'use strict';
  if (window.__mfxP) return; window.__mfxP = 1;
  var me = document.currentScript || document.querySelector('script[src*="/app/mais.js"]');
  var L = (me && me.getAttribute('data-l')) || '';
  var CFG = {
    fr: { n: 'Francês', p: 'mfr', meta: 'mapafalante_fr', tts: 'fr', sr: 'fr-FR', ck: '5wisb7f_1523586', cor: '#E0344B', host: 'mapafalante-frances' },
    it: { n: 'Italiano', p: 'mfi', meta: 'mapafalante_it', tts: 'it', sr: 'it-IT', ck: 'j3n6dhr_1523587', cor: '#1F7A4D', host: 'mapafalante-italiano' },
    de: { n: 'Alemão', p: 'mfd', meta: 'mapafalante_de', tts: 'de', sr: 'de-DE', ck: '39dfx5h_1523588', cor: '#0E7C6B', host: 'mapafalante-alemao' },
    ru: { n: 'Russo', p: 'mfru', meta: 'mapafalante_ru', tts: 'ru', sr: 'ru-RU', ck: 'baaqfd9_1523589', cor: '#1565C0', host: 'mapafalante-russo' },
    zh: { n: 'Mandarim', p: 'mfz', meta: 'mapafalante_zh', tts: 'zh-CN', sr: 'zh-CN', ck: '99k6s4m_1523590', cor: '#C62828', host: 'mapafalante-mandarim' },
    ar: { n: 'Árabe', p: 'mfar', meta: 'mapafalante_ar', tts: 'ar', sr: 'ar-SA', ck: '33iqoge_1523591', cor: '#00897B', host: 'mapafalante-arabe' }
  };
  var C = CFG[L]; if (!C) return;
  var SB = 'https://lsqcwfwccaynowirccly.supabase.co';
  var KEY = 'sb_publishable_P6MmapWQ3-Hb8KGnpR-E8Q_ttvB-r3c';
  var CHECKOUT = 'https://pay.cakto.com.br/' + C.ck;
  var TODOS = [
    ['Inglês', 'mapafalante', '🇺🇸'], ['Espanhol', 'mapafalante-espanhol', '🇪🇸'], ['Francês', 'mapafalante-frances', '🇫🇷'], ['Italiano', 'mapafalante-italiano', '🇮🇹'],
    ['Alemão', 'mapafalante-alemao', '🇩🇪'], ['Russo', 'mapafalante-russo', '🇷🇺'], ['Japonês', 'mapafalante-japones', '🇯🇵'],
    ['Coreano', 'mapafalante-coreano', '🇰🇷'], ['Mandarim', 'mapafalante-mandarim', '🇨🇳'], ['Árabe', 'mapafalante-arabe', '🇸🇦']
  ];
  var SINAIS = [['Braille', 'mapafalante-braille', '⠃'], ['Libras', 'mapafalante-libras', '🤟']];
  var OUTROS = TODOS.filter(function (x) { return x[1] !== C.host; });
  var RTL = L === 'ar';
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* ---------- sessão (procura a sessão do Supabase guardada pelo app) ---------- */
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
  var META = null;
  function meta() { if (META) return META; var s = sessao(); return (s && s.user && s.user.app_metadata) || {}; }
  function atualizaMeta() {
    var s = sessao(); if (!s) return Promise.resolve(meta());
    return fetch(SB + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (u) { if (u && u.app_metadata) META = u.app_metadata; return meta(); })
      .catch(function () { return meta(); });
  }
  function temPassaporte() { return meta()[C.p + '_passaporte'] === 'ativo'; }
  function uid() { var s = sessao(); return (s && s.user && s.user.id) || 'anon'; }
  function rest(caminho) {
    var s = sessao();
    return fetch(SB + '/rest/v1/' + caminho, { headers: { apikey: KEY, Authorization: 'Bearer ' + (s ? s.access_token : KEY) } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function guarda(k, v) { try { localStorage.setItem('mfx:' + L + ':' + uid() + ':' + k, JSON.stringify(v)); } catch (e) {} }
  function le(k, d) { try { var v = JSON.parse(localStorage.getItem('mfx:' + L + ':' + uid() + ':' + k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }

  /* ---------- voz ---------- */
  function limpa(t) { return String(t).replace(/\(.*?\)/g, '').replace(/\.\.\.|…/g, ' ').replace(/[\/]/g, ', ').replace(/\s+/g, ' ').trim().slice(0, 190); }
  var audio = new Audio(); audio.preload = 'auto';
  function fala(t, aoFim) {
    var u = SB + '/functions/v1/mf-tts?l=' + encodeURIComponent(C.tts) + '&t=' + encodeURIComponent(limpa(t));
    audio.onended = function () { aoFim && aoFim(); };
    audio.onerror = function () { aoFim && aoFim(); };
    audio.src = u; var pr = audio.play(); if (pr && pr.catch) pr.catch(function () { aoFim && aoFim(); });
  }

  /* ---------- comparação da fala ---------- */
  function norm(s) {
    return String(s).toLowerCase().normalize('NFKC')
      .replace(/[\u064B-\u0652\u0670]/g, '').replace(/[ёЁ]/g, 'е')
      .replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function partes(s) { var n = norm(s); return L === 'zh' ? n.replace(/\s/g, '').split('') : n.split(' ').filter(Boolean); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function nota(alvo, ditos) {
    var A = partes(alvo), melhor = { pct: 0, faltou: A };
    (ditos || []).forEach(function (dito) {
      var B = partes(dito), ok = 0, faltou = [];
      A.forEach(function (w) { if (B.some(function (x) { return x === w || (w.length > 3 && lev(w, x) <= 1); })) ok++; else faltou.push(w); });
      var pct = A.length ? Math.round(ok * 100 / A.length) : 0;
      if (pct > melhor.pct) melhor = { pct: pct, faltou: faltou };
    });
    return melhor;
  }
  function ouvir(cb) {
    if (!SR) { cb(null, 'sem'); return; }
    var r = new SR(); r.lang = C.sr; r.interimResults = false; r.maxAlternatives = 5; var feito = false;
    r.onresult = function (e) { feito = true; var alts = [], res = e.results[0]; for (var i = 0; i < res.length; i++) alts.push(res[i].transcript); cb(alts); };
    r.onerror = function (e) { if (!feito) { feito = true; cb(null, e.error || 'erro'); } };
    r.onend = function () { if (!feito) { feito = true; cb([], 'vazio'); } };
    try { r.start(); } catch (e) { cb(null, 'erro'); }
  }

  /* ---------- estilo ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.mfx-sec{margin:22px 0 6px}', '.mfx-h{font:800 22px "Bricolage Grotesque",Figtree,system-ui,sans-serif;color:#1D2340;margin:0 0 12px}',
    '.mfx-card{display:flex;gap:14px;align-items:center;background:#fff;border:1.5px solid #EDE6DA;border-radius:22px;padding:16px;text-align:left;width:100%;cursor:pointer;font:inherit;color:#1D2340;box-shadow:0 2px 0 #EDE6DA}',
    '.mfx-card .ic{flex:none;width:54px;height:54px;border-radius:16px;display:grid;place-items:center;font-size:28px;background:#E6ECFF}',
    '.mfx-card b{display:block;font:800 18px Figtree,system-ui,sans-serif}', '.mfx-card .tx>span{display:block;font:500 15px Figtree,system-ui,sans-serif;color:#5B6283;margin-top:2px;line-height:1.35}',
    '.mfx-tag{display:inline-block;background:#1D2340;color:#fff;font:800 11px Figtree,sans-serif;letter-spacing:.06em;border-radius:99px;padding:3px 8px;margin-left:6px;vertical-align:2px}',
    '.mfx-ov{position:fixed;inset:0;z-index:9000;background:#FFF6EC;overflow:auto;-webkit-overflow-scrolling:touch;font-family:Figtree,system-ui,sans-serif;color:#1D2340}',
    '.mfx-top{position:sticky;top:0;background:#FFF6EC;display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #EDE6DA;z-index:2}',
    '.mfx-x{background:#fff;border:1.5px solid #EDE6DA;border-radius:12px;width:44px;height:44px;font:700 20px Figtree,system-ui,sans-serif;color:#1D2340;cursor:pointer}',
    '.mfx-tt{font:800 19px "Bricolage Grotesque",Figtree,system-ui,sans-serif}', '.mfx-in{max-width:560px;margin:0 auto;padding:18px 16px 120px}',
    '.mfx-p{font-size:17px;line-height:1.5;color:#3C4366;margin:0 0 14px}',
    '.mfx-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:16px;padding:16px;font:800 17px Figtree,system-ui,sans-serif;cursor:pointer;background:' + C.cor + ';color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.22);margin:8px 0;text-decoration:none}',
    '.mfx-btn.wh{background:#fff;color:#1D2340;border:1.5px solid #EDE6DA;box-shadow:0 3px 0 #EDE6DA}', '.mfx-btn.nv{background:#1D2340;box-shadow:0 4px 0 #0E1330}', '.mfx-btn[disabled]{opacity:.6}',
    '.mfx-box{background:#fff;border:1.5px solid #EDE6DA;border-radius:20px;padding:18px;margin:12px 0}',
    '.mfx-en{font:800 26px "Bricolage Grotesque",Figtree,system-ui,sans-serif;line-height:1.25;margin:4px 0 6px}', '.mfx-pt{font-size:16px;color:#5B6283}', '.mfx-r{font-size:15px;color:#6B7194;font-style:italic;margin:2px 0 6px}',
    '.mfx-res{border-radius:16px;padding:14px 16px;margin:10px 0;font-size:16px;line-height:1.45}', '.mfx-res.ok{background:#E3F6EC;color:#0F5B36}', '.mfx-res.mid{background:#FFF1D6;color:#7A4B00}', '.mfx-res.no{background:#FFE6E0;color:#8A2410}',
    '.mfx-bar{height:10px;background:#EDE6DA;border-radius:99px;overflow:hidden;margin:10px 0 4px}', '.mfx-bar i{display:block;height:100%;background:' + C.cor + ';border-radius:99px}',
    '.mfx-list{display:grid;gap:10px}', '.mfx-it{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#fff;border:1.5px solid #EDE6DA;border-radius:16px;padding:14px 16px;cursor:pointer;font:600 16px Figtree,system-ui,sans-serif;color:#1D2340;text-align:left;width:100%}',
    '.mfx-it small{display:block;font-weight:500;color:#5B6283;margin-top:2px}', '.mfx-ck{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#EDE6DA;color:#fff;font-weight:800}', '.mfx-ck.on{background:#1FA36B}',
    '.mfx-ln{display:flex;gap:10px;align-items:flex-start;margin:10px 0}', '.mfx-ln .q{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:800 14px Figtree,system-ui,sans-serif;color:#fff;background:#3C6CF0}', '.mfx-ln.b .q{background:' + C.cor + '}',
    '.mfx-ln .bb{flex:1;background:#fff;border:1.5px solid #EDE6DA;border-radius:16px;padding:10px 12px}', '.mfx-ln .bb b{display:block;font:700 18px Figtree,"Noto Sans SC","Noto Sans Arabic",system-ui,sans-serif;line-height:1.4}', '.mfx-ln .bb i{display:block;font-size:14px;color:#6B7194;margin:2px 0}', '.mfx-ln .bb span{font-size:15px;color:#5B6283}',
    '.mfx-ln button{flex:none;border:0;background:#1D2340;color:#fff;border-radius:12px;width:44px;height:44px;font-size:18px;cursor:pointer}',
    '.mfx-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}', '.mfx-lang{display:flex;align-items:center;gap:8px;background:#fff;border:1.5px solid #EDE6DA;border-radius:14px;padding:12px;font:700 16px Figtree,system-ui,sans-serif;color:#1D2340;text-decoration:none}',
    '.mfx-ul{margin:10px 0 0;padding:0;list-style:none}', '.mfx-ul li{padding:8px 0 8px 30px;position:relative;font-size:16px;line-height:1.4}', '.mfx-ul li:before{content:"✓";position:absolute;left:4px;top:7px;color:#1FA36B;font-weight:900}',
    '.mfx-preco{font:800 34px "Bricolage Grotesque",Figtree,system-ui,sans-serif;margin:6px 0 2px}', '.mfx-mini{font-size:14px;color:#5B6283;text-align:center;margin-top:6px}',
    '.mfx-t[dir=rtl]{display:block;text-align:right}'
  ].join('');
  document.head.appendChild(css);

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function alvo(t) { return '<span class="mfx-t"' + (RTL ? ' dir="rtl"' : '') + '>' + esc(t) + '</span>'; }

  /* ---------- telas por cima do app ---------- */
  var pilha = [];
  function abre(titulo, montar) {
    var ov = el('div', 'mfx-ov'), top = el('div', 'mfx-top'), x = el('button', 'mfx-x', '←'); x.setAttribute('aria-label', 'Voltar');
    top.appendChild(x); top.appendChild(el('div', 'mfx-tt', esc(titulo))); ov.appendChild(top);
    var inn = el('div', 'mfx-in'); ov.appendChild(inn); document.body.appendChild(ov);
    pilha.push(ov); history.pushState({ mfx: pilha.length }, '');
    x.onclick = function () { history.back(); };
    montar(inn); return inn;
  }
  function fechaTopo() { var ov = pilha.pop(); if (ov) { try { audio.pause(); } catch (e) {} ov.remove(); } }
  window.addEventListener('popstate', function () { if (pilha.length) fechaTopo(); });

  function sessaoTreino(nome, itens, aoTerminar) {
    abre(nome, function (inn) {
      var i = 0, bons = 0;
      var barra = el('div', 'mfx-bar', '<i style="width:0%"></i>'); inn.appendChild(barra);
      var cont = el('div', 'mfx-mini'); inn.appendChild(cont);
      var box = el('div', 'mfx-box'); inn.appendChild(box);
      function mostra() {
        if (i >= itens.length) {
          box.innerHTML = '<div class="mfx-en">Treino concluído! 🎉</div><p class="mfx-p">Você falou ' + bons + ' de ' + itens.length + ' frases com 80% ou mais.</p>';
          var v = el('button', 'mfx-btn', 'Voltar'); v.onclick = function () { history.back(); }; box.appendChild(v);
          aoTerminar && aoTerminar(bons, itens.length); return;
        }
        barra.firstChild.style.width = Math.round(i * 100 / itens.length) + '%'; cont.textContent = 'Frase ' + (i + 1) + ' de ' + itens.length;
        var it = itens[i];
        box.innerHTML = '<div class="mfx-pt">Fale em ' + C.n.toLowerCase() + ':</div><div class="mfx-en">' + alvo(it.t) + '</div>' + (it.r ? '<div class="mfx-r">' + esc(it.r) + '</div>' : '') + '<div class="mfx-pt">' + esc(it.pt) + '</div>';
        var bOuv = el('button', 'mfx-btn wh', '🔊 Ouvir a pronúncia'); bOuv.onclick = function () { fala(it.t); };
        var bFal = el('button', 'mfx-btn', '🎤 Toque e fale'), res = el('div'), bProx = el('button', 'mfx-btn wh', 'Pular esta frase →');
        bProx.onclick = function () { i++; mostra(); };
        bFal.onclick = function () {
          if (!SR) { res.innerHTML = '<div class="mfx-res mid">Para falar, abra no Chrome (Android) ou Safari (iPhone). Toque em “Próxima frase” para seguir ouvindo.</div>'; bProx.textContent = 'Próxima frase →'; return; }
          bFal.disabled = true; bFal.textContent = '🎙️ Ouvindo… fale agora';
          ouvir(function (alts, erro) {
            bFal.disabled = false; bFal.textContent = '🎤 Falar de novo';
            if (!alts) { res.innerHTML = '<div class="mfx-res no">' + (erro === 'not-allowed' || erro === 'service-not-allowed' ? 'O microfone está bloqueado. Libere o microfone para este site nas configurações do navegador.' : 'Não consegui ouvir. Fale mais perto do celular e tente de novo.') + '</div>'; bProx.textContent = 'Próxima frase →'; bProx.className = 'mfx-btn nv'; return; }
            if (!alts.length) { res.innerHTML = '<div class="mfx-res no">Não ouvi nada. Toque em “Falar de novo” e fale em voz alta.</div>'; bProx.textContent = 'Próxima frase →'; bProx.className = 'mfx-btn nv'; return; }
            var n = nota(it.t, alts);
            if (n.pct >= 80 && !it._ok) { it._ok = 1; bons++; }
            var cls = n.pct >= 80 ? 'ok' : n.pct >= 50 ? 'mid' : 'no', sep = L === 'zh' ? ' ' : ', ';
            var msg = n.pct >= 80 ? '<b>Muito bem! ' + n.pct + '%</b> 👏 Deu para entender tudo.' : n.pct >= 50 ? '<b>Quase lá: ' + n.pct + '%</b>. Ouça de novo e capriche em: <b>' + esc(n.faltou.join(sep)) + '</b>' : '<b>' + n.pct + '%</b>. Ouça a pronúncia e tente de novo, devagar. Treine: <b>' + esc(n.faltou.join(sep)) + '</b>';
            res.innerHTML = '<div class="mfx-res ' + cls + '">' + msg + '<br><small>O app entendeu: “' + esc(alts[0]) + '”</small></div>';
            bProx.textContent = 'Próxima frase →'; bProx.className = 'mfx-btn nv';
          });
        };
        box.appendChild(bOuv); box.appendChild(bFal); box.appendChild(res); box.appendChild(bProx);
      }
      mostra();
    });
  }

  /* ---------- Passaporte ---------- */
  function passaporte() {
    abre('Passaporte Mapa Falante', function (inn) {
      var carregando = el('p', 'mfx-p', 'Conferindo o seu acesso…'); inn.appendChild(carregando);
      atualizaMeta().then(function () {
        carregando.remove();
        if (!temPassaporte()) return vendaPassaporte(inn);
        inn.appendChild(el('p', 'mfx-p', 'Seu Passaporte está liberado: a <b>Conversação em 30 dias em ' + C.n.toLowerCase() + '</b>, os <b>outros 9 idiomas completos</b> e os apps de <b>Braille</b> e de <b>Libras</b>.'));
        var feitos = le('pp_dias', {}), nf = Object.keys(feitos).length;
        inn.appendChild(el('div', 'mfx-bar', '<i style="width:' + Math.round(nf * 100 / 30) + '%"></i>'));
        inn.appendChild(el('div', 'mfx-mini', nf + ' de 30 conversas concluídas'));
        inn.appendChild(el('h3', 'mfx-h', 'Conversação em 30 dias'));
        var lista = el('div', 'mfx-list'); inn.appendChild(lista); lista.appendChild(el('p', 'mfx-p', 'Carregando…'));
        rest('mfx_passaporte?select=dia,data&lang=eq.' + L + '&order=dia.asc').then(function (rows) {
          lista.innerHTML = '';
          if (!rows.length) { lista.innerHTML = '<div class="mfx-res mid">Seu acesso está sendo atualizado. Feche e abra o app de novo em instantes.</div>'; return; }
          rows.forEach(function (r) {
            var d = r.data, on = !!feitos[d.dia];
            var b = el('button', 'mfx-it', '<div>Dia ' + d.dia + ' · ' + esc(d.titulo) + '<small>' + esc(d.cena) + '</small></div><span class="mfx-ck' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>');
            b.onclick = function () { diaConversa(d); }; lista.appendChild(b);
          });
        }).catch(function () { lista.innerHTML = '<div class="mfx-res no">Não consegui carregar agora. Confira a internet e tente de novo.</div>'; });
        inn.appendChild(el('h3', 'mfx-h', 'Seus outros 9 idiomas'));
        inn.appendChild(el('p', 'mfx-p', 'Entre com o mesmo e-mail e a mesma senha deste app.'));
        var g = el('div', 'mfx-grid'); inn.appendChild(g);
        OUTROS.forEach(function (x) { var a = el('a', 'mfx-lang', '<span style="font-size:22px">' + x[2] + '</span>' + x[0]); a.href = 'https://' + x[1] + '.vercel.app/app'; a.target = '_blank'; a.rel = 'noopener'; g.appendChild(a); });
        inn.appendChild(el('h3', 'mfx-h', 'E mais: Braille e Libras'));
        inn.appendChild(el('p', 'mfx-p', 'Os apps novos do Mapa Falante, completos: o Braille mostra os pontos de cada letra e a Libras mostra o sinal de cada palavra. Mesmo e-mail e mesma senha.'));
        var g2 = el('div', 'mfx-grid'); inn.appendChild(g2);
        SINAIS.forEach(function (x) { var a = el('a', 'mfx-lang', '<span style="font-size:22px">' + x[2] + '</span>' + x[0]); a.href = 'https://' + x[1] + '.vercel.app/app'; a.target = '_blank'; a.rel = 'noopener'; g2.appendChild(a); });
      });
    });
  }
  function diaConversa(d) {
    abre('Dia ' + d.dia + ' · ' + d.titulo, function (inn) {
      inn.appendChild(el('p', 'mfx-p', '<b>Situação:</b> ' + esc(d.cena) + ' Você é a pessoa <b style="color:' + C.cor + '">B</b>.'));
      var todas = el('button', 'mfx-btn wh', '▶ Ouvir a conversa inteira'); inn.appendChild(todas);
      var linhasEl = [];
      d.linhas.forEach(function (l) {
        var ln = el('div', 'mfx-ln' + (l.q === 'B' ? ' b' : ''), '<span class="q">' + l.q + '</span><div class="bb"><b>' + alvo(l.t) + '</b>' + (l.r ? '<i>' + esc(l.r) + '</i>' : '') + '<span>' + esc(l.pt) + '</span></div>');
        var bt = el('button', '', '🔊'); bt.setAttribute('aria-label', 'Ouvir'); bt.onclick = function () { fala(l.t); }; ln.appendChild(bt);
        inn.appendChild(ln); linhasEl.push(ln);
      });
      todas.onclick = function () {
        var k = 0, prox = function () { linhasEl.forEach(function (x) { x.style.opacity = '.55'; }); if (k >= d.linhas.length) { linhasEl.forEach(function (x) { x.style.opacity = ''; }); return; } linhasEl[k].style.opacity = '1'; fala(d.linhas[k].t, function () { k++; setTimeout(prox, 350); }); };
        prox();
      };
      var bx = el('div', 'mfx-box'); inn.appendChild(bx);
      bx.innerHTML = '<div class="mfx-h" style="font-size:19px">Frases-chave do dia</div>' + d.chave.map(function (c) { return '<div style="margin:10px 0"><b style="font-size:17px">' + alvo(c.t) + '</b>' + (c.r ? '<div class="mfx-r">' + esc(c.r) + '</div>' : '<br>') + '<span class="mfx-pt">' + esc(c.pt) + '</span></div>'; }).join('');
      var treinar = el('button', 'mfx-btn', '🎤 Treinar as falas da pessoa B'); inn.appendChild(treinar);
      treinar.onclick = function () {
        var itens = d.linhas.filter(function (l) { return l.q === 'B'; }).map(function (l) { return { t: l.t, r: l.r, pt: l.pt }; });
        sessaoTreino('Dia ' + d.dia + ' · sua parte', itens, function (bons, tot) { if (bons >= Math.ceil(tot * 2 / 3)) { var f = le('pp_dias', {}); f[d.dia] = 1; guarda('pp_dias', f); } });
      };
      var marcar = el('button', 'mfx-btn wh', '✓ Marcar como concluída'); inn.appendChild(marcar);
      marcar.onclick = function () { var f = le('pp_dias', {}); f[d.dia] = 1; guarda('pp_dias', f); marcar.textContent = 'Concluída ✓'; marcar.disabled = true; };
    });
  }
  function vendaPassaporte(inn) {
    inn.appendChild(el('div', 'mfx-en', 'Leve o seu ' + C.n.toLowerCase() + ' para a conversa e ganhe mais 9 idiomas, Braille e Libras'));
    inn.appendChild(el('p', 'mfx-p', 'Os mapas te dão o vocabulário. O Passaporte coloca você para conversar: 30 situações reais em ' + C.n.toLowerCase() + ', uma por dia, com áudio de cada fala e treino da sua parte com o microfone.'));
    var bx = el('div', 'mfx-box'); inn.appendChild(bx);
    bx.innerHTML = '<b>O que vem no Passaporte</b><ul class="mfx-ul">' +
      '<li><b>Conversação em 30 dias em ' + C.n.toLowerCase() + '</b>: aeroporto, hotel, restaurante, entrevista de emprego, reunião, médico e mais</li>' +
      '<li>Cada fala com áudio' + (C.p === 'mfz' || C.p === 'mfru' || C.p === 'mfar' ? ', pronúncia escrita em letras do nosso alfabeto' : '') + ' e tradução, e você treina a sua parte falando</li>' +
      '<li><b>Os outros 9 idiomas completos</b>: ' + OUTROS.map(function (x) { return x[0].toLowerCase(); }).join(', ').replace(/, ([^,]+)$/, ' e $1') + '</li>' +
      '<li><b>Braille e Libras completos</b>: os apps novos do Mapa Falante, com os pontos de cada letra e o sinal de cada palavra</li>' +
      '<li>Mesmo login, acesso para sempre</li></ul>' +
      '<div class="mfx-preco">R$ 67,90</div><div class="mfx-pt">pagamento único · acesso na hora · 7 dias de garantia</div>';
    var c = el('a', 'mfx-btn', 'Quero o Passaporte · R$ 67,90'); c.href = CHECKOUT; c.target = '_blank'; c.rel = 'noopener'; bx.appendChild(c);
    var ja = el('button', 'mfx-btn wh', 'Já comprei: atualizar meu acesso'); inn.appendChild(ja);
    ja.onclick = function () { META = null; history.back(); setTimeout(passaporte, 300); };
    inn.appendChild(el('div', 'mfx-mini', 'Depois de pagar, volte aqui e toque em “Já comprei”. O acesso libera em segundos.'));
  }

  /* ---------- cartão na tela inicial ---------- */
  function cartao() {
    if (document.querySelector('.mfx-sec') || !sessao()) return;
    var ancora = Array.prototype.find.call(document.querySelectorAll('h2,h3,div,span,p'), function (e) { return e.childElementCount === 0 && /^\s*Seu nível\s*$/.test(e.textContent); });
    if (!ancora) return;
    var linha = ancora.parentElement; if (!linha || !linha.parentElement) return;
    var sec = el('section', 'mfx-sec');
    sec.appendChild(el('h3', 'mfx-h', 'Novidade no seu app'));
    var tem = temPassaporte();
    var b = el('button', 'mfx-card', '<span class="ic">🎒</span><div class="tx"><b>Passaporte Mapa Falante' + (tem ? '' : ' <span class="mfx-tag">EXTRA</span>') + '</b><span>' + (tem ? 'Conversação em 30 dias, os seus outros 9 idiomas, Braille e Libras.' : 'Conversação em 30 dias em ' + C.n.toLowerCase() + ' + 9 idiomas, Braille e Libras.') + '</span></div>');
    b.onclick = passaporte; sec.appendChild(b);
    linha.parentElement.insertBefore(sec, linha);
  }
  var agenda = 0;
  new MutationObserver(function () { if (agenda) return; agenda = setTimeout(function () { agenda = 0; cartao(); }, 150); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', cartao);
  if (/[?&#]passaporte\b/.test(location.href)) {
    var tentativas = 0, t = setInterval(function () { tentativas++; if (sessao()) { clearInterval(t); passaporte(); } else if (tentativas > 40) clearInterval(t); }, 500);
  }
})();
