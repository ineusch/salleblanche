/* Sons synthétisés (aucun fichier audio), volume discret, coupables d'un bouton. */
(function () {
  'use strict';
  var KEY = 'salle-blanche-son', ctx = null, off = false, lastAt = {};
  try { off = localStorage.getItem(KEY) === '0'; } catch (e) { /* stockage indisponible */ }
  var NOTES = {
    tick: [[520, 0, 0.035, 'triangle', 0.035]],
    buy: [[420, 0, 0.05, 'triangle', 0.05], [630, 0.05, 0.07, 'triangle', 0.05]],
    good: [[523, 0, 0.09, 'sine', 0.06], [659, 0.08, 0.09, 'sine', 0.06], [784, 0.16, 0.16, 'sine', 0.06]],
    ping: [[880, 0, 0.12, 'sine', 0.06], [1175, 0.1, 0.18, 'sine', 0.05]],
    alert: [[330, 0, 0.18, 'square', 0.035], [247, 0.2, 0.28, 'square', 0.035]]
  };
  function unlock() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!ctx) { try { ctx = new A(); } catch (e) { return; } }
    if (ctx.state !== 'running') ctx.resume();
  }
  // iPhone : le son ne démarre qu'après un premier toucher
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { if (!off) unlock(); }, true); });
  function play(name) {
    if (window.Native) window.Native.haptic(name);
    if (off || !ctx || ctx.state !== 'running' || document.hidden) return;
    var now = ctx.currentTime;
    if (lastAt[name] != null && now - lastAt[name] < (name === 'tick' ? 0.06 : 0.25)) return;
    lastAt[name] = now;
    NOTES[name].forEach(function (n) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = now + n[1];
      o.type = n[3]; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(n[4], t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + n[2] + 0.02);
    });
  }
  window.Sound = {
    play: play,
    muted: function () { return off; },
    toggle: function () {
      off = !off;
      try { localStorage.setItem(KEY, off ? '0' : '1'); } catch (e) { /* stockage indisponible */ }
      if (!off) unlock();
    }
  };
})();
