// Keyboard and mouse state. One job: turn raw browser events into the small
// set of intents the game reads each frame (move, pass, shoot, sprint, clicks).
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    switchPressed: false,
    restartPressed: false,
    startPressed: false,
    clickX: -1,
    clickY: -1,
    clicked: false,
    mouseX: 0,
    mouseY: 0,
  };

  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key.toLowerCase() === 'z') input.passPressed = true;
    if (e.key.toLowerCase() === 'x') input.shootPressed = true;
    if (e.key.toLowerCase() === 'q' || e.key === 'Tab') { input.switchPressed = true; e.preventDefault(); }
    if (e.key.toLowerCase() === 'r') input.restartPressed = true;
    if (e.key === 'Enter') input.startPressed = true;
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    input.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    input.clicked = true;
  });

  // Read the held keys into a movement vector; call once per frame.
  input.poll = () => {
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    const upKey = keys.has('w') || keys.has('arrowup');
    const downKey = keys.has('s') || keys.has('arrowdown');
    let x = (right ? 1 : 0) - (left ? 1 : 0);
    let y = (downKey ? 1 : 0) - (upKey ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    input.moveX = x;
    input.moveY = y;
    input.sprint = keys.has('shift');
  };

  // Edge-triggered intents are consumed once, so holding a key cannot repeat them.
  input.consume = () => {
    const out = {
      pass: input.passPressed, shoot: input.shootPressed,
      switch: input.switchPressed, restart: input.restartPressed,
      start: input.startPressed, click: input.clicked,
      clickX: input.clickX, clickY: input.clickY,
    };
    input.passPressed = false;
    input.shootPressed = false;
    input.switchPressed = false;
    input.restartPressed = false;
    input.startPressed = false;
    input.clicked = false;
    return out;
  };
  return input;
}
