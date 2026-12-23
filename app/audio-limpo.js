/* Áudio limpo (tarefa eKyte 11362527): os mp3 da voz nova ficam em /tts/hq2/, já sem o estouro de
   ruído ("clique de foto") que vinha no fim de cada palavra. Troca o endereço antes de tocar e, se
   algum arquivo novo faltar, volta sozinho para o antigo para a palavra nunca ficar muda. */
(function () {
  if (window.__audioLimpo) return; window.__audioLimpo = 1;
  var A = '/storage/v1/object/public/tts/hq/', B = '/storage/v1/object/public/tts/hq2/';
  var M = window.HTMLMediaElement && HTMLMediaElement.prototype; if (!M) return;
  var d = Object.getOwnPropertyDescriptor(M, 'src'); if (!d || !d.set) return;
  function volta() {
    var t = this, s = t.currentSrc || t.src || '';
    if (s.indexOf(B) < 0 || t.__hqVolta === s) return;
    t.__hqVolta = s; d.set.call(t, s.replace(B, A));
    try { var p = t.play(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
  }
  function fx(el, u) {
    if (typeof u !== 'string' || u.indexOf(A) < 0) return u;
    if (!el.__hqVigia) { el.__hqVigia = 1; el.addEventListener('error', volta); }
    return u.replace(A, B);
  }
  Object.defineProperty(M, 'src', { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, fx(this, v)); } });
  var sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) { if (this instanceof HTMLMediaElement && String(n).toLowerCase() === 'src') v = fx(this, v); return sa.call(this, n, v); };
  var OA = window.Audio;
  if (OA) { var NA = function Audio(u) { var a = new OA(); a.preload = 'auto'; if (arguments.length) a.src = u; return a; }; NA.prototype = OA.prototype; window.Audio = NA; }
})();
