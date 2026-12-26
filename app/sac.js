/* SAC Infomaker · dúvidas frequentes + chamados dentro de qualquer app.
   Uso: <script src="/app/sac.js?v=1" data-p="SLUG_DO_PRODUTO" defer></script>
   Opcional: data-lado="esquerda" (botão no canto esquerdo) · data-baixo="150" (distância do rodapé, em px) ·
   data-g="grupo1,grupo2" (grupos extras de dúvidas, ex.: mapafalante-idiomas).
   Abre também por link (?suporte ou ?suporte=ID) e por código: window.InfomakerSAC.abrir('duvidas'|'falar'|'meus').
   Os chamados caem na Central (crm_chamados), avisam a equipe por e-mail e o cliente acompanha aqui. */
(function () {
  'use strict';
  if (window.InfomakerSAC) return;
  var me = document.currentScript || document.querySelector('script[src*="sac.js"]');
  var SLUG = (me && me.getAttribute('data-p')) || '';
  if (!SLUG) return;
  var LADO = (me && me.getAttribute('data-lado')) === 'esquerda' ? 'left' : 'right';
  var BAIXO = Number((me && me.getAttribute('data-baixo')) || 0);
  var GRUPOS = String((me && me.getAttribute('data-g')) || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  var FN = 'https://lsqcwfwccaynowirccly.supabase.co/functions/v1/sac';
  var CFG = null, CFG_P = null, ERROS = [], novas = 0, aberto = null;

  window.addEventListener('error', function (e) { try { ERROS.push(String(e.message || e.error || 'erro').slice(0, 160)); if (ERROS.length > 5) ERROS.shift(); } catch (_) {} });
  window.addEventListener('unhandledrejection', function (e) { try { ERROS.push('promessa: ' + String((e.reason && e.reason.message) || e.reason || '').slice(0, 150)); if (ERROS.length > 5) ERROS.shift(); } catch (_) {} });

  /* ---------- sessão do app (mesmo login do Supabase central) ---------- */
  function sessao() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); if (!/auth/i.test(k)) continue;
        var s = JSON.parse(localStorage.getItem(k) || 'null');
        if (s && s.currentSession) s = s.currentSession;
        if (s && s.access_token && s.user && s.user.email) {
          if (s.expires_at && s.expires_at * 1000 < Date.now() - 30000) continue;
          return s;
        }
      }
    } catch (_) {}
    return null;
  }
  function chama(acao, dados) {
    var s = sessao(), h = { 'Content-Type': 'application/json' };
    if (s) h.Authorization = 'Bearer ' + s.access_token;
    var corpo = { acao: acao, produto: SLUG }; for (var k in (dados || {})) corpo[k] = dados[k];
    return fetch(FN, { method: 'POST', headers: h, body: JSON.stringify(corpo) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) { var e = new Error(j.error || 'Não deu certo agora. Tente de novo em instantes.'); e.status = r.status; throw e; } return j; });
    });
  }
  function config() {
    if (CFG) return Promise.resolve(CFG);
    if (!CFG_P) CFG_P = chama('config', { grupos: GRUPOS }).then(function (j) { CFG = j; aplicaCor(); return j; }).catch(function (e) { CFG_P = null; throw e; });
    return CFG_P;
  }

  /* ---------- cor do produto com contraste garantido ---------- */
  var COR = '#1D2340';
  function lum(h) { var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function escurece(h) { var r = [1, 3, 5].map(function (i) { return Math.max(0, Math.round(parseInt(h.substr(i, 2), 16) * 0.88)); }); return '#' + r.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function aplicaCor() {
    var c = CFG && CFG.produto && CFG.produto.cor;
    if (!/^#[0-9a-f]{6}$/i.test(c || '')) return;
    var n = 0; while ((1.05 / (lum(c) + 0.05)) < 4.6 && n++ < 20) c = escurece(c);
    COR = c; document.documentElement.style.setProperty('--sac-cor', COR);
  }

  /* ---------- estilo ---------- */
  var css = document.createElement('style');
  css.textContent = [
    ':root{--sac-cor:#1D2340}',
    '.sac-fab{position:fixed;' + LADO + ':16px;bottom:calc(' + (BAIXO || 150) + 'px + env(safe-area-inset-bottom));z-index:26;display:flex;align-items:center;gap:6px;height:48px;padding:0 16px 0 12px;border-radius:999px;border:2px solid #fff;background:#1D2340;color:#fff;font:700 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer}',
    '.sac-fab .q{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#fff;color:#1D2340;font-weight:900;font-size:16px}',
    '.sac-fab .bd{position:absolute;top:-6px;' + (LADO === 'right' ? 'left' : 'right') + ':-6px;min-width:24px;height:24px;border-radius:12px;background:#C0392B;color:#fff;font-size:14px;display:grid;place-items:center;padding:0 5px;border:2px solid #fff}',
    '.sac-fab:focus-visible,.sac-ov button:focus-visible,.sac-ov a:focus-visible,.sac-ov input:focus-visible,.sac-ov textarea:focus-visible,.sac-ov select:focus-visible,.sac-ov summary:focus-visible{outline:3px solid #1D2340;outline-offset:2px}',
    '.sac-ov{position:fixed;inset:0;z-index:99996;background:rgba(15,20,40,.45);display:flex;justify-content:center;align-items:stretch;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1D2340}',
    '.sac-pn{background:#F7F8FC;width:100%;max-width:560px;height:100%;display:flex;flex-direction:column;box-shadow:0 0 40px rgba(0,0,0,.2)}',
    '@media(min-width:720px){.sac-ov{align-items:center;padding:24px}.sac-pn{height:auto;max-height:calc(100vh - 48px);border-radius:20px;overflow:hidden}}',
    '.sac-top{display:flex;align-items:center;gap:10px;padding:12px 14px;padding-top:calc(12px + env(safe-area-inset-top));background:#fff;border-bottom:1px solid #E4E7F0}',
    '.sac-top h2{flex:1;margin:0;font-size:18px;font-weight:800;line-height:1.25}.sac-top small{display:block;font-size:14px;font-weight:500;color:#4A5175}',
    '.sac-x{flex:none;width:44px;height:44px;border-radius:12px;border:1.5px solid #E4E7F0;background:#fff;font-size:20px;font-weight:700;color:#1D2340;cursor:pointer}',
    '.sac-tabs{display:flex;gap:6px;padding:10px 14px 0;background:#fff;border-bottom:1px solid #E4E7F0;overflow-x:auto}',
    '.sac-tab{flex:1 0 auto;white-space:nowrap;border:0;background:none;padding:12px 6px;font:700 15px system-ui,sans-serif;color:#4A5175;border-bottom:3px solid transparent;cursor:pointer;position:relative}',
    '.sac-tab[aria-selected=true]{color:#1D2340;border-bottom-color:var(--sac-cor)}',
    '.sac-tab .bd{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:11px;background:#C0392B;color:#fff;font-size:14px;margin-left:4px;padding:0 5px}',
    '.sac-in{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:16px 14px calc(24px + env(safe-area-inset-bottom))}',
    '.sac-p{font-size:16px;line-height:1.5;margin:0 0 12px;color:#2E3558}.sac-mini{font-size:14px;line-height:1.45;color:#4A5175;margin:8px 0}',
    '.sac-busca{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid #D5D9E6;border-radius:14px;padding:0 14px;font:16px system-ui,sans-serif;background:#fff;color:#1D2340;margin-bottom:12px}',
    '.sac-fq{background:#fff;border:1.5px solid #E4E7F0;border-radius:14px;margin:0 0 8px;overflow:hidden}',
    '.sac-fq summary{list-style:none;cursor:pointer;padding:14px 44px 14px 14px;font-weight:700;font-size:16px;line-height:1.35;position:relative}',
    '.sac-fq summary::-webkit-details-marker{display:none}.sac-fq summary:after{content:"+";position:absolute;right:16px;top:12px;font-size:22px;color:#4A5175}.sac-fq[open] summary:after{content:"–"}',
    '.sac-fq div{padding:0 14px 14px;font-size:15px;line-height:1.55;color:#2E3558;white-space:pre-line}',
    '.sac-cat{font-size:14px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#4A5175;margin:16px 2px 8px}',
    '.sac-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;border:0;border-radius:14px;background:var(--sac-cor);color:#fff;font:800 16px system-ui,sans-serif;cursor:pointer;margin:10px 0;text-decoration:none;text-align:center;padding:12px}',
    '.sac-btn.cl{background:#fff;color:#1D2340;border:1.5px solid #D5D9E6}.sac-btn[disabled]{opacity:.6;cursor:default}',
    '.sac-lb{display:block;font-size:15px;font-weight:700;margin:14px 0 6px}',
    '.sac-ip{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid #D5D9E6;border-radius:12px;padding:10px 12px;font:16px system-ui,sans-serif;background:#fff;color:#1D2340}',
    'textarea.sac-ip{min-height:120px;resize:vertical;line-height:1.45}',
    '.sac-chips{display:flex;flex-wrap:wrap;gap:8px}.sac-chips button{min-height:44px;border:1.5px solid #D5D9E6;background:#fff;border-radius:999px;padding:0 14px;font:600 15px system-ui,sans-serif;color:#1D2340;cursor:pointer}',
    '.sac-chips button[aria-pressed=true]{border-color:var(--sac-cor);background:#EEF1FB;box-shadow:inset 0 0 0 1px var(--sac-cor)}',
    '.sac-sug{background:#FFF8E6;border:1.5px solid #F2D58A;border-radius:14px;padding:12px;margin:12px 0}.sac-sug b{display:block;font-size:15px;margin-bottom:6px;color:#6B4200}',
    '.sac-ok{background:#E6F6EE;border:1.5px solid #A9DDC2;color:#0B4F31;border-radius:14px;padding:16px;font-size:16px;line-height:1.5}',
    '.sac-err{background:#FFE8E4;border:1.5px solid #F3B8AD;color:#7E1F14;border-radius:12px;padding:12px;font-size:15px;line-height:1.45;margin:10px 0}',
    '.sac-it{display:block;width:100%;text-align:left;background:#fff;border:1.5px solid #E4E7F0;border-radius:14px;padding:14px;margin:0 0 8px;cursor:pointer;font:inherit;color:#1D2340}',
    '.sac-it b{display:block;font-size:16px;line-height:1.35}.sac-it small{display:block;font-size:14px;color:#4A5175;margin-top:4px}',
    '.sac-st{display:inline-block;border-radius:999px;padding:3px 10px;font-size:14px;font-weight:800;margin-right:6px}',
    '.sac-st.aberto,.sac-st.em_andamento,.sac-st.escalado{background:#FFF1D6;color:#6B4200}.sac-st.aguardando_cliente{background:#E8EEFF;color:#1D3A8A}.sac-st.resolvido{background:#E3F6EC;color:#0B4F31}',
    '.sac-nv{display:inline-block;background:#C0392B;color:#fff;border-radius:999px;padding:3px 10px;font-size:14px;font-weight:800}',
    '.sac-msg{max-width:88%;border-radius:16px;padding:10px 12px;margin:8px 0;font-size:15px;line-height:1.5;white-space:pre-wrap;word-wrap:break-word}',
    '.sac-msg.voce{margin-left:auto;background:#1D2340;color:#fff;border-bottom-right-radius:4px}.sac-msg.suporte{background:#fff;border:1.5px solid #E4E7F0;border-bottom-left-radius:4px}',
    '.sac-msg small{display:block;font-size:14px;opacity:.85;margin-bottom:2px}',
    '.sac-stars{display:flex;gap:6px}.sac-stars button{width:48px;height:48px;border-radius:12px;border:1.5px solid #D5D9E6;background:#fff;font-size:24px;cursor:pointer;color:#B7791F}.sac-stars button[aria-pressed=true]{background:#FFF4D6;border-color:#E3B341}',
    '.sac-ov [hidden]{display:none!important}',
    '.sac-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function data(s) { try { var d = new Date(s); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); } catch (_) { return ''; } }
  var STATUS = { aberto: 'Recebido', em_andamento: 'Em atendimento', escalado: 'Em atendimento', aguardando_cliente: 'Respondido', resolvido: 'Resolvido' };
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' '); }
  var VAZIAS = ' a o e de da do das dos que nao no na um uma para com por em meu minha eu ja mas como se ao os as esta isso app '.split(' ');
  function palavras(s) { return norm(s).split(/\s+/).filter(function (w) { return w.length > 2 && VAZIAS.indexOf(w) < 0; }); }
  function parecidas(txt, n) {
    var ws = palavras(txt); if (!ws.length || !CFG) return [];
    return (CFG.faq || []).map(function (f) {
      var alvo = norm(f.pergunta + ' ' + f.resposta), p = 0;
      ws.forEach(function (w) { if (alvo.indexOf(w) >= 0) p += norm(f.pergunta).indexOf(w) >= 0 ? 2 : 1; });
      return { f: f, p: p };
    }).filter(function (x) { return x.p >= 2; }).sort(function (a, b) { return b.p - a.p; }).slice(0, n || 2).map(function (x) { return x.f; });
  }
  function diag() {
    var url = location.origin + location.pathname;
    return { ua: navigator.userAgent, tela: (screen.width || 0) + 'x' + (screen.height || 0), pwa: !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone), idioma: navigator.language, url: url, erros: ERROS.slice() };
  }

  /* ---------- botão flutuante ---------- */
  var fab = el('button', 'sac-fab', '<span class="q" aria-hidden="true">?</span><span>Ajuda</span>');
  fab.type = 'button'; fab.setAttribute('aria-label', 'Ajuda e suporte'); fab.setAttribute('aria-haspopup', 'dialog');
  fab.onclick = function () { abrir(); };
  function poeFab() { if (document.body && !fab.isConnected) document.body.appendChild(fab); }
  function badge() {
    var b = fab.querySelector('.bd'); if (b) b.remove();
    if (novas > 0) { b = el('span', 'bd', String(novas)); fab.appendChild(b); fab.setAttribute('aria-label', 'Ajuda e suporte: ' + novas + (novas === 1 ? ' resposta nova' : ' respostas novas')); }
    else fab.setAttribute('aria-label', 'Ajuda e suporte');
  }

  /* ---------- painel ---------- */
  var ov = null, pn = null, corpo = null, tabs = {}, voltarFoco = null;
  function abrir(aba, id) {
    if (ov) { mostra(aba || 'duvidas', id); return; }
    voltarFoco = document.activeElement;
    ov = el('div', 'sac-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'sac-tt');
    pn = el('div', 'sac-pn'); ov.appendChild(pn);
    var top = el('div', 'sac-top'); var x = el('button', 'sac-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar a ajuda');
    var tt = el('h2', '', 'Ajuda e suporte<small>' + esc((CFG && CFG.produto && CFG.produto.nome) || '') + '</small>'); tt.id = 'sac-tt';
    top.appendChild(tt); top.appendChild(x); pn.appendChild(top);
    var tb = el('div', 'sac-tabs'); tb.setAttribute('role', 'tablist');
    [['duvidas', 'Dúvidas'], ['falar', 'Falar conosco'], ['meus', 'Meus chamados']].forEach(function (t) {
      var b = el('button', 'sac-tab', esc(t[1])); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false');
      b.onclick = function () { mostra(t[0]); }; tabs[t[0]] = b; tb.appendChild(b);
    });
    pn.appendChild(tb);
    corpo = el('div', 'sac-in'); corpo.setAttribute('role', 'tabpanel'); pn.appendChild(corpo);
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) fecha(); });
    x.onclick = fecha;
    try { history.pushState({ sac: 1 }, ''); } catch (_) {}
    marcaBadgeTab();
    corpo.innerHTML = '<p class="sac-p">Carregando…</p>';
    config().then(function () { tt.querySelector('small').textContent = (CFG.produto && CFG.produto.nome) || ''; mostra(aba || 'duvidas', id); })
      .catch(function (e) { corpo.innerHTML = '<div class="sac-err">' + esc(e.message) + '</div>' + whatsLink(); });
    setTimeout(function () { try { x.focus(); } catch (_) {} }, 30);
  }
  function fecha(semHist) {
    if (!ov) return; ov.remove(); ov = null; aberto = null;
    if (!semHist) { try { if (history.state && history.state.sac) history.back(); } catch (_) {} }
    try { voltarFoco && voltarFoco.focus && voltarFoco.focus(); } catch (_) {}
  }
  window.addEventListener('popstate', function () { if (ov) fecha(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov) fecha(); });
  function marcaBadgeTab() { if (!tabs.meus) return; tabs.meus.innerHTML = 'Meus chamados' + (novas ? '<span class="bd" aria-label="' + novas + ' novas">' + novas + '</span>' : ''); }
  function mostra(aba, id) {
    Object.keys(tabs).forEach(function (k) { tabs[k].setAttribute('aria-selected', String(k === aba)); });
    corpo.innerHTML = ''; corpo.scrollTop = 0;
    if (aba === 'falar') telaFalar(); else if (aba === 'meus') telaMeus(id); else telaDuvidas();
  }
  function whatsLink() {
    var w = CFG && CFG.produto && String(CFG.produto.whatsapp || '').replace(/\D/g, '');
    if (!w) return '';
    var t = encodeURIComponent('Olá! Preciso de ajuda com o ' + ((CFG.produto && CFG.produto.nome) || 'app') + '.');
    return '<p class="sac-mini" style="text-align:center">Prefere conversar? <a href="https://wa.me/' + w + '?text=' + t + '" target="_blank" rel="noopener" style="color:#1D2340;font-weight:700">Chamar no WhatsApp do suporte</a></p>';
  }

  function telaDuvidas() {
    var busca = el('input', 'sac-busca'); busca.type = 'search'; busca.placeholder = 'Busque sua dúvida (ex.: senha, áudio, reembolso)'; busca.setAttribute('aria-label', 'Buscar nas dúvidas frequentes');
    var lista = el('div'), vazio = el('p', 'sac-p', 'Não achamos nada com essa busca. Fale com o suporte que a gente resolve.'); vazio.hidden = true;
    corpo.appendChild(busca); corpo.appendChild(lista); corpo.appendChild(vazio);
    var NOMES = { acesso: 'Acesso e login', pagamento: 'Pagamento', reembolso: 'Garantia e reembolso', app: 'Uso do app', conteudo: 'Conteúdo', geral: 'Geral' };
    function desenha() {
      lista.innerHTML = ''; var q = busca.value.trim(), fs = CFG.faq || [];
      if (q) fs = parecidas(q, 8).length ? parecidas(q, 8) : fs.filter(function (f) { return norm(f.pergunta + ' ' + f.resposta).indexOf(norm(q).trim()) >= 0; });
      var cats = []; fs.forEach(function (f) { if (cats.indexOf(f.categoria) < 0) cats.push(f.categoria); });
      cats.forEach(function (c) {
        if (!q) lista.appendChild(el('h3', 'sac-cat', esc(NOMES[c] || c)));
        fs.filter(function (f) { return f.categoria === c; }).forEach(function (f) {
          var d = el('details', 'sac-fq', '<summary>' + esc(f.pergunta) + '</summary><div>' + esc(f.resposta) + '</div>');
          lista.appendChild(d);
        });
      });
      vazio.hidden = !!fs.length;
    }
    busca.oninput = desenha; desenha();
    corpo.appendChild(el('p', 'sac-p', '<b>Não encontrou a resposta?</b> A nossa equipe responde aqui no app e no seu e-mail.'));
    var b = el('button', 'sac-btn', 'Falar com o suporte'); b.type = 'button'; b.onclick = function () { mostra('falar'); }; corpo.appendChild(b);
    corpo.insertAdjacentHTML('beforeend', whatsLink());
  }

  function telaFalar(catIni) {
    var s = sessao(), cats = (CFG.categorias || []), cat = catIni || '';
    corpo.appendChild(el('p', 'sac-p', 'Conte o que aconteceu. ' + esc(CFG.prazo || 'Respondemos em até 1 dia útil.') + ' A resposta aparece aqui e chega no seu e-mail.'));
    var f = el('form'); f.noValidate = true; corpo.appendChild(f);
    f.appendChild(el('span', 'sac-lb', 'Sobre o que é?'));
    var ch = el('div', 'sac-chips'); ch.setAttribute('role', 'group'); ch.setAttribute('aria-label', 'Assunto do chamado');
    cats.forEach(function (c) { var b = el('button', '', esc(c[1])); b.type = 'button'; b.setAttribute('aria-pressed', String(c[0] === cat)); b.onclick = function () { cat = c[0]; Array.prototype.forEach.call(ch.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; ch.appendChild(b); });
    f.appendChild(ch);
    function campo(rot, tipo, nome, extra) { var id = 'sac-' + nome; f.appendChild(el('label', 'sac-lb', esc(rot))).setAttribute('for', id); var i = el(tipo === 'area' ? 'textarea' : 'input', 'sac-ip'); i.id = id; i.name = nome; if (tipo !== 'area') i.type = tipo; for (var k in (extra || {})) i.setAttribute(k, extra[k]); f.appendChild(i); return i; }
    var assunto = campo('Resumo em poucas palavras', 'text', 'assunto', { maxlength: '140', placeholder: 'Ex.: não consigo entrar no app', autocomplete: 'off' });
    var msg = campo('Conte os detalhes', 'area', 'mensagem', { maxlength: '5000', placeholder: 'O que você tentou fazer, o que apareceu na tela e desde quando acontece.' });
    var sug = el('div', 'sac-sug'); sug.hidden = true; sug.setAttribute('aria-live', 'polite'); f.appendChild(sug);
    var email = null, nome = null;
    if (s) f.appendChild(el('p', 'sac-mini', 'Você está logado como <b>' + esc(s.user.email) + '</b>. A resposta vai para este e-mail.'));
    else {
      email = campo('Seu e-mail (o mesmo da compra)', 'email', 'email', { autocomplete: 'email', inputmode: 'email', placeholder: 'seuemail@exemplo.com' });
      nome = campo('Seu nome (opcional)', 'text', 'nome', { autocomplete: 'name', maxlength: '80' });
    }
    var tel = campo('WhatsApp para contato (opcional)', 'tel', 'telefone', { autocomplete: 'tel', inputmode: 'tel', maxlength: '30', placeholder: '(11) 91234-5678' });
    var erro = el('div', 'sac-err'); erro.hidden = true; erro.setAttribute('role', 'alert'); f.appendChild(erro);
    var env = el('button', 'sac-btn', 'Enviar para o suporte'); env.type = 'submit'; f.appendChild(env);
    f.insertAdjacentHTML('beforeend', '<p class="sac-mini">Junto com a mensagem vão, de forma automática, o modelo do aparelho e o navegador, para a gente achar o problema mais rápido.</p>' + whatsLink());
    var tSug = 0;
    function sugere() {
      clearTimeout(tSug); tSug = setTimeout(function () {
        var ps = parecidas(assunto.value + ' ' + msg.value, 2);
        if (!ps.length) { sug.hidden = true; return; }
        sug.hidden = false; sug.innerHTML = '<b>Talvez isso resolva agora:</b>';
        ps.forEach(function (p) { sug.appendChild(el('details', 'sac-fq', '<summary>' + esc(p.pergunta) + '</summary><div>' + esc(p.resposta) + '</div>')); });
      }, 350);
    }
    assunto.oninput = sugere; msg.oninput = sugere;
    f.onsubmit = function (e) {
      e.preventDefault(); erro.hidden = true;
      var a = assunto.value.trim(), m = msg.value.trim(), em = email ? email.value.trim() : '';
      var falta = !cat ? 'Escolha sobre o que é o chamado.' : a.length < 4 ? 'Escreva o resumo em poucas palavras.' : m.length < 10 ? 'Conte um pouco mais nos detalhes (pelo menos 10 letras).' : (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) ? 'Confira o seu e-mail: é por ele que a resposta chega.' : '';
      if (falta) { erro.textContent = falta; erro.hidden = false; return; }
      env.disabled = true; env.textContent = 'Enviando…';
      chama('abrir', { categoria: cat, assunto: a, mensagem: m, email: s ? s.user.email : em, nome: nome ? nome.value.trim() : '', telefone: tel.value.trim(), diag: diag() }).then(function (j) {
        corpo.innerHTML = '';
        corpo.appendChild(el('div', 'sac-ok', '<b style="font-size:18px">Recebemos a sua mensagem! ✅</b><br>Protocolo <b>#' + j.id + '</b>. ' + esc(CFG.prazo || '') + '<br>A resposta aparece aqui, em <b>Meus chamados</b>, e chega no e-mail <b>' + esc(s ? s.user.email : em) + '</b>.'));
        if (j.logado) { var v = el('button', 'sac-btn', 'Ver meus chamados'); v.type = 'button'; v.onclick = function () { mostra('meus', j.id); }; corpo.appendChild(v); }
        var fc = el('button', 'sac-btn cl', 'Voltar para o app'); fc.type = 'button'; fc.onclick = function () { fecha(); }; corpo.appendChild(fc);
      }).catch(function (x) { erro.textContent = x.message; erro.hidden = false; env.disabled = false; env.textContent = 'Enviar para o suporte'; });
    };
  }

  var CACHE = null;
  function telaMeus(id) {
    var s = sessao();
    if (!s) {
      corpo.appendChild(el('p', 'sac-p', 'Entre no app com o e-mail da compra para ver os seus chamados aqui. As respostas também chegam no seu e-mail.'));
      var b = el('button', 'sac-btn', 'Falar com o suporte'); b.type = 'button'; b.onclick = function () { mostra('falar'); }; corpo.appendChild(b);
      return;
    }
    corpo.appendChild(el('p', 'sac-p', 'Carregando seus chamados…'));
    chama('meus').then(function (j) {
      CACHE = j.chamados || []; novas = CACHE.filter(function (c) { return c.nova; }).length; badge(); marcaBadgeTab();
      if (id) { var c = CACHE.filter(function (x) { return String(x.id) === String(id); })[0]; if (c) return conversa(c); }
      corpo.innerHTML = '';
      if (!CACHE.length) { corpo.appendChild(el('p', 'sac-p', 'Você ainda não abriu nenhum chamado.')); var b2 = el('button', 'sac-btn', 'Falar com o suporte'); b2.type = 'button'; b2.onclick = function () { mostra('falar'); }; corpo.appendChild(b2); return; }
      CACHE.forEach(function (c) {
        var it = el('button', 'sac-it', '<b>#' + c.id + ' · ' + esc(c.assunto) + '</b><small><span class="sac-st ' + esc(c.status) + '">' + esc(STATUS[c.status] || c.status) + '</span>' + (c.nova ? '<span class="sac-nv">Resposta nova</span> ' : '') + 'Atualizado em ' + data(c.atualizado_em) + '</small>');
        it.type = 'button'; it.onclick = function () { conversa(c); }; corpo.appendChild(it);
      });
    }).catch(function (e) {
      corpo.innerHTML = '<div class="sac-err">' + esc(e.status === 401 ? 'Sua sessão expirou. Saia e entre de novo no app para ver os chamados.' : e.message) + '</div>';
    });
  }
  function conversa(c) {
    corpo.innerHTML = ''; corpo.scrollTop = 0; aberto = c.id;
    var v = el('button', 'sac-btn cl', '← Todos os chamados'); v.type = 'button'; v.style.minHeight = '44px'; v.onclick = function () { mostra('meus'); }; corpo.appendChild(v);
    corpo.appendChild(el('p', 'sac-p', '<b>#' + c.id + ' · ' + esc(c.assunto) + '</b><br><span class="sac-st ' + esc(c.status) + '">' + esc(STATUS[c.status] || c.status) + '</span>'));
    var th = el('div'); th.setAttribute('aria-live', 'polite'); corpo.appendChild(th);
    (c.mensagens || []).forEach(function (m) { th.appendChild(el('div', 'sac-msg ' + m.de, '<small>' + (m.de === 'voce' ? 'Você' : 'Equipe de suporte') + ' · ' + data(m.em) + '</small>' + esc(m.texto))); });
    if (!(c.mensagens || []).some(function (m) { return m.de === 'suporte'; })) corpo.appendChild(el('p', 'sac-mini', 'Recebemos o seu chamado. ' + esc((CFG && CFG.prazo) || '')));
    if (c.nova) { chama('visto', { id: c.id }).then(function () { c.nova = false; novas = Math.max(0, novas - 1); badge(); marcaBadgeTab(); }).catch(function () {}); }
    if (c.status === 'resolvido' && !c.avaliacao) {
      var av = el('div', 'sac-sug', '<b>Como foi o atendimento?</b>'); var nota = 0;
      var st = el('div', 'sac-stars'); st.setAttribute('role', 'group'); st.setAttribute('aria-label', 'Nota de 1 a 5');
      [1, 2, 3, 4, 5].forEach(function (n) { var b = el('button', '', '★'); b.type = 'button'; b.setAttribute('aria-label', n + (n === 1 ? ' estrela' : ' estrelas')); b.setAttribute('aria-pressed', 'false'); b.onclick = function () { nota = n; Array.prototype.forEach.call(st.children, function (x, i) { x.setAttribute('aria-pressed', String(i < n)); }); }; st.appendChild(b); });
      av.appendChild(st);
      var com = el('textarea', 'sac-ip'); com.placeholder = 'Quer deixar um comentário? (opcional)'; com.setAttribute('aria-label', 'Comentário sobre o atendimento'); com.style.marginTop = '10px'; com.style.minHeight = '80px'; av.appendChild(com);
      var ea = el('button', 'sac-btn', 'Enviar avaliação'); ea.type = 'button'; av.appendChild(ea);
      ea.onclick = function () { if (!nota) { ea.textContent = 'Escolha de 1 a 5 estrelas'; return; } ea.disabled = true; chama('avaliar', { id: c.id, nota: nota, comentario: com.value.trim() }).then(function () { c.avaliacao = nota; av.innerHTML = '<b>Obrigado pela avaliação! 💛</b>'; }).catch(function (e) { ea.disabled = false; ea.textContent = e.message; }); };
      corpo.appendChild(av);
    }
    corpo.appendChild(el('label', 'sac-lb', c.status === 'resolvido' ? 'Ainda precisa de ajuda? Escreva aqui que o chamado reabre' : 'Responder')).setAttribute('for', 'sac-resp');
    var r = el('textarea', 'sac-ip'); r.id = 'sac-resp'; r.maxLength = 5000; r.placeholder = 'Escreva a sua mensagem…'; corpo.appendChild(r);
    var erro = el('div', 'sac-err'); erro.hidden = true; erro.setAttribute('role', 'alert'); corpo.appendChild(erro);
    var b = el('button', 'sac-btn', 'Enviar mensagem'); b.type = 'button'; corpo.appendChild(b);
    b.onclick = function () {
      var t = r.value.trim(); if (t.length < 2) { erro.textContent = 'Escreva a sua mensagem.'; erro.hidden = false; return; }
      b.disabled = true; erro.hidden = true;
      chama('responder', { id: c.id, mensagem: t }).then(function () {
        (c.mensagens = c.mensagens || []).push({ de: 'voce', texto: t, em: new Date().toISOString() });
        if (c.status === 'resolvido' || c.status === 'aguardando_cliente') c.status = 'aberto';
        conversa(c); setTimeout(function () { corpo.scrollTop = corpo.scrollHeight; }, 30);
      }).catch(function (e) { erro.textContent = e.message; erro.hidden = false; b.disabled = false; });
    };
  }

  /* ---------- início ---------- */
  function inicia() {
    poeFab();
    setInterval(poeFab, 3000);
    var m = /[?&#]suporte(?:=(\d+))?/.exec(location.href);
    if (m) setTimeout(function () { abrir(m[1] ? 'meus' : 'duvidas', m[1]); }, 900);
    setTimeout(function () {
      if (!sessao()) return;
      chama('meus').then(function (j) { novas = (j.chamados || []).filter(function (c) { return c.nova; }).length; badge(); }).catch(function () {});
    }, 4000);
    config().catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicia); else inicia();
  window.InfomakerSAC = { abrir: function (aba, id) { abrir(aba, id); }, fechar: function () { fecha(); } };
})();
