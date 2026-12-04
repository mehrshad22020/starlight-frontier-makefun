// Starlight Frontier — keyboard and mouse input.
// Tracks held keys and the pointer in screen and world space, and hands
// the game discrete "pressed" events (scan, autopilot, pause...) each frame.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseHeld: false,
    clicked: false,
    clickX: 0,
    clickY: 0,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseHeld = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.mouseHeld = true;
    input.clicked = true;
    input.clickX = input.mouseX;
    input.clickY = input.mouseY;
  });
  window.addEventListener('mouseup', () => {
    input.mouseHeld = false;
  });
  return input;
}

export function keyHeld(input, ...keys) {
  return keys.some((k) => input.keys.has(k));
}

export function keyPressed(input, ...keys) {
  return keys.some((k) => input.pressed.has(k));
}

// Call once at the end of each frame: pressed keys and clicks are for one
// frame only, held keys persist.
export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
