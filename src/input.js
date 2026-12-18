// Keyboard state: held keys for movement, one-shot presses for actions.
// Touch overlay (mobile autodetect) feeds the same held/pressed sets, so
// game logic stays identical on desktop and phone.
const held = new Set();
const pressed = new Set();
let wheelDelta = 0;
const vAxes = { x: 0, z: 0 };

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); vAxes.x = 0; vAxes.z = 0; });
  window.addEventListener('wheel', (e) => { wheelDelta += Math.sign(e.deltaY); }, { passive: true });
  window.addEventListener('mousedown', (e) => {
    if (e.__nhTouchCam) return; // camera drag from touch, not a shot
    pressed.add('Mouse0'); held.add('Mouse0');
  });
  window.addEventListener('mouseup', () => held.delete('Mouse0'));
  initTouch();
}
export const down = (code) => held.has(code);
/** True once per physical press; consumes it. */
export function hit(code) {
  if (!pressed.has(code)) return false;
  pressed.delete(code);
  return true;
}
export function takeWheel() {
  const d = wheelDelta;
  wheelDelta = 0;
  return d;
}
/** Movement axes from WASD/arrows or the virtual joystick: {x: strafe, z: forward} in -1..1. */
export function axes() {
  const x = (down('KeyD') || down('ArrowRight') ? 1 : 0) - (down('KeyA') || down('ArrowLeft') ? 1 : 0) + vAxes.x;
  const z = (down('KeyW') || down('ArrowUp') ? 1 : 0) - (down('KeyS') || down('ArrowDown') ? 1 : 0) + vAxes.z;
  return { x: Math.max(-1, Math.min(1, x)), z: Math.max(-1, Math.min(1, z)) };
}

// --- Mobile touch controls, autodetected ---
// Design tokens reuse the game HUD: azul #07293D, espuma #EAF6FF,
// farol #FFB43A, panel rgba(19,36,46,.93), Saira. One bold element:
// the farol-ringed joystick. Everything else stays quiet translucent.
function isMobile() {
  return window.matchMedia('(pointer: coarse)').matches ||
    (('ontouchstart' in window) && Math.min(window.innerWidth, window.innerHeight) <= 1024);
}

function initTouch() {
  const style = document.createElement('style');
  style.textContent = `
    #nhTouch { position: fixed; inset: 0; z-index: 40; pointer-events: none;
      font-family: "Saira", system-ui, sans-serif; color: #EAF6FF;
      -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
    #nhTouch.hidden { display: none; }
    #nhCam { position: absolute; right: 0; top: 0; width: 55%; height: 62%;
      pointer-events: auto; touch-action: none; }
    #nhStick { position: absolute; left: max(18px, env(safe-area-inset-left));
      bottom: max(22px, env(safe-area-inset-bottom)); width: 132px; height: 132px;
      border-radius: 50%; border: 2px solid rgba(255,180,58,.75);
      background: radial-gradient(circle, rgba(19,36,46,.25) 0 58%, rgba(19,36,46,.55) 100%);
      box-shadow: 0 0 18px rgba(255,180,58,.35), inset 0 0 24px rgba(7,41,61,.7);
      pointer-events: auto; touch-action: none; }
    #nhKnob { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px;
      border-radius: 50%; transform: translate(-50%,-50%);
      background: rgba(234,246,255,.16); border: 1px solid rgba(234,246,255,.55); }
    .nhBtn { position: absolute; border-radius: 50%; pointer-events: auto; touch-action: none;
      background: rgba(19,36,46,.62); border: 1px solid rgba(234,246,255,.4);
      color: #EAF6FF; font-family: inherit; font-size: 15px; font-weight: 600;
      display: grid; place-items: center; text-align: center; padding: 0; }
    .nhBtn.on { background: rgba(255,180,58,.55); border-color: #FFB43A; }
    #nhBtnE { right: max(20px, env(safe-area-inset-right)); bottom: 118px; width: 84px; height: 84px; font-size: 17px; }
    #nhBtnFire { right: 116px; bottom: 34px; width: 76px; height: 76px; }
    #nhBtnJump { right: max(20px, env(safe-area-inset-right)); bottom: 24px; width: 76px; height: 76px; }
    #nhBtnRun { right: 122px; bottom: 128px; width: 64px; height: 64px; font-size: 14px; }
    #nhBtnPhone { right: max(16px, env(safe-area-inset-right)); top: 108px; width: 54px; height: 54px; font-size: 13px; }
    #nhHint { position: absolute; left: 50%; top: 64px; transform: translateX(-50%);
      background: rgba(19,36,46,.85); border: 1px solid rgba(234,246,255,.25);
      padding: 4px 14px; font-size: 14px; white-space: nowrap; display: none; }
    @media (orientation: portrait) { #nhHint { display: block; } }
    body.nh-mobile { overscroll-behavior: none; }
    body.nh-mobile #radarWrap { bottom: 172px; transform: scale(.7); transform-origin: bottom left; }
    body.nh-mobile #speedo { bottom: 216px; }
    body.nh-mobile #zoneName { bottom: 268px; }
    body.nh-mobile #subtitle { bottom: 168px; width: 88vw; }
    body.nh-mobile #prompt { bottom: 216px; }
    body.nh-mobile #titleName { font-size: clamp(44px, 15vw, 84px); }
    body.nh-mobile #titleSub { font-size: 16px; text-align: center; padding: 0 20px; }
    body.nh-mobile #help, body.nh-mobile #modmenu, body.nh-mobile #jobcard {
      width: min(400px, 88vw); max-height: 82dvh; overflow-y: auto; box-sizing: border-box; }
    body.nh-mobile #phone { width: min(348px, 88vw); right: 12px; box-sizing: border-box; }
    body.nh-mobile #objective { max-width: 56vw; }
    body.nh-mobile #clock { font-size: 22px; }
    body.nh-mobile #cash { font-size: 18px; }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'nhTouch';
  root.className = 'hidden';
  root.innerHTML = `
    <div id="nhCam" aria-label="Geser untuk kamera"></div>
    <div id="nhHint">Putar HP ke landscape biar lebih lega</div>
    <div id="nhStick"><div id="nhKnob"></div></div>
    <button class="nhBtn" id="nhBtnE" type="button">Aksi</button>
    <button class="nhBtn" id="nhBtnFire" type="button">Tembak</button>
    <button class="nhBtn" id="nhBtnJump" type="button">Lompat</button>
    <button class="nhBtn" id="nhBtnRun" type="button">Lari</button>
    <button class="nhBtn" id="nhBtnPhone" type="button">HP</button>`;
  document.body.appendChild(root);

  const title = document.getElementById('title');
  const refresh = () => {
    const on = isMobile() && (!title || title.classList.contains('hidden'));
    root.classList.toggle('hidden', !on);
    document.body.classList.toggle('nh-mobile', isMobile());
    if (!on) { vAxes.x = 0; vAxes.z = 0; }
  };
  if (title) new MutationObserver(refresh).observe(title, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', refresh);
  window.addEventListener('orientationchange', refresh);
  refresh();

  // Virtual joystick: analog axes, deadzone so resting thumbs do not drift.
  const stick = root.querySelector('#nhStick');
  const knob = root.querySelector('#nhKnob');
  let stickId = null;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; };
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 8;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    setKnob(dx, dy);
    const nx = dx / max, nz = -dy / max;
    vAxes.x = Math.abs(nx) < 0.15 ? 0 : nx;
    vAxes.z = Math.abs(nz) < 0.15 ? 0 : nz;
  };
  stick.addEventListener('pointerdown', (e) => {
    stickId = e.pointerId; stick.setPointerCapture(stickId); stickMove(e); e.preventDefault();
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
  const stickEnd = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null; vAxes.x = 0; vAxes.z = 0; setKnob(0, 0);
  };
  stick.addEventListener('pointerup', stickEnd);
  stick.addEventListener('pointercancel', stickEnd);

  // Action buttons feed the same codes the keyboard uses.
  const bind = (id, code) => {
    const el = root.querySelector(id);
    const press = (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      el.classList.add('on'); held.add(code); pressed.add(code);
    };
    const release = () => { el.classList.remove('on'); held.delete(code); };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  bind('#nhBtnE', 'KeyE');       // enter/exit car, interact
  bind('#nhBtnFire', 'Mouse0');  // shoot
  bind('#nhBtnJump', 'Space');   // jump on foot, brake in car
  bind('#nhBtnRun', 'ShiftLeft');// sprint, handbrake drift
  bind('#nhBtnPhone', 'KeyT');   // phone menu

  // Camera drag on the right side: reuse the mouse-drag look in main.js,
  // flagged so it never counts as a shot.
  const cam = root.querySelector('#nhCam');
  let camId = null;
  const sendMouse = (type, e) => {
    const ev = new MouseEvent(type, { clientX: e.clientX, clientY: e.clientY, bubbles: true });
    ev.__nhTouchCam = true;
    window.dispatchEvent(ev);
  };
  cam.addEventListener('pointerdown', (e) => {
    camId = e.pointerId; cam.setPointerCapture(camId); sendMouse('mousedown', e); e.preventDefault();
  });
  cam.addEventListener('pointermove', (e) => { if (e.pointerId === camId) sendMouse('mousemove', e); });
  const camEnd = (e) => { if (e.pointerId === camId) { camId = null; sendMouse('mouseup', e); } };
  cam.addEventListener('pointerup', camEnd);
  cam.addEventListener('pointercancel', camEnd);
}
