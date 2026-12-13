// <sakuga-strike>: the app's action button. Plain ink-and-paper at rest; on use it reacts like a blade being drawn.
// variant="generate" (default): squash on press, ink burst behind it, dry-brush fangs and シャキン on the hit.
// variant="save": a seal stamp, a small burst and ドン.
// variant="quiet": just the spring press, for secondary actions.
// The inner <button> is a real button: Tab, Enter and Space work, and `disabled` / `busy` are passed through.
(() => {
const fx = window.SakugaFX;
if (!fx) return;
const { Spring, at, squashy, inkBurst, dryBrushFangs, burst, ticks, puff, sfx, hollow, later, kira } = fx;

// Ink-and-paper theme with a vermilion accent, matching the app's palette.
fx.tune.theme = 'Manga Ink';
fx.tune.accent = '#b3261e';
fx.tune.fxScale = 0.8;
fx.applyTune();
const root = document.documentElement.style;
root.setProperty('--sk-ink', '#1c1917');
root.setProperty('--sk-card', '#fbf7ef');

class SakugaStrike extends fx.Base {
  static delegates = true;
  static get observedAttributes() { return ['disabled', 'busy']; }
  static css = `
    :host{display:inline-block}
    button{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:44px;padding:.6rem 1.15rem;
      border:2px solid var(--sk-ink);border-radius:12px;background:var(--bg,var(--sk-ink));color:var(--fg,#fbf7ef);
      font:600 14px/1.2 var(--font-ui, "Plus Jakarta Sans", system-ui, sans-serif);letter-spacing:.01em;cursor:pointer;
      box-shadow:3px 3px 0 var(--sh,#b3261e);translate:var(--tx,0px) 0;white-space:nowrap}
    :host([variant=save]) button{--bg:#b3261e;--sh:var(--sk-ink)}
    :host([variant=quiet]) button{--bg:#fbf7ef;--fg:var(--sk-ink);--sh:var(--sk-ink)}
    :host([block]) {display:block} :host([block]) button{width:100%}
    button:disabled{cursor:not-allowed;opacity:.55;box-shadow:none}
    :host([busy]) button{cursor:progress;opacity:1}
    :host([busy]) .dot{display:inline-block}
    .dot{display:none;width:8px;height:8px;border-radius:50%;background:currentColor;animation:p .9s ease-in-out infinite}
    @keyframes p{50%{transform:scale(.4)}}
    @media (prefers-reduced-motion: reduce){.dot{animation:none}}`;
  render() { return '<button type="button" part="button"><span class="dot" aria-hidden="true"></span><slot></slot></button>'; }
  setup() {
    const b = this.b = this.$('button');
    this.press = squashy(b, { low: 0.86, wide: 0.4 });
    this.kick = new Spring(0, 620, 16);
    this.back = this.backLayer();
    this.sync();
    b.addEventListener('click', (e) => {
      if (this.hasAttribute('busy') || this.hasAttribute('disabled')) { e.stopPropagation(); e.preventDefault(); return; }
      this.hit();
    });
  }
  attributeChangedCallback() { if (this.b) this.sync(); }
  sync() {
    const off = this.hasAttribute('disabled');
    this.b.disabled = off;
    this.b.setAttribute('aria-busy', this.hasAttribute('busy') ? 'true' : 'false');
  }
  hit() {
    const v = this.getAttribute('variant') || 'generate';
    const c = at(this.b);
    if (v === 'quiet') { puff(c.x + c.w / 2, c.y, { size: 6, n: 2, life: 0.3 }); return; }
    this.kick.x = v === 'save' ? 5 : -6;
    if (v === 'save') {
      burst(c.x, c.y, { r: Math.max(48, c.w * 0.55), life: 0.3, layer: this.back });
      ticks(c.x, c.y - c.h / 2, { dir: -Math.PI / 2, n: 6, r: c.h * 0.8, len: 14, fan: 0.7, life: 0.42 });
      sfx('don', c.x + c.w * 0.45, c.y - 46, { size: 74, ...hollow() });
      return;
    }
    // anticipation is the press itself; the hit is the release frame
    inkBurst(c.x, c.y, { r: Math.max(70, c.w * 0.62), life: 0.34, layer: this.back });
    dryBrushFangs(c.x + c.w / 2 + 6, c.y, c.h * 1.6, { dir: 1, len: 90, life: 0.22 });
    later(90, () => kira(c.x - c.w / 2 + 8, c.y - c.h / 2 + 4, { r: 9 }));
    sfx('shakin', c.x + c.w * 0.35, c.y - 58, { size: 84 });
  }
  frame(dt) {
    this.press.step(dt);
    const k = this.kick.step(dt);
    this.b.style.setProperty('--tx', k.toFixed(2) + 'px');
  }
}
fx.define('sakuga-strike', SakugaStrike);
})();
