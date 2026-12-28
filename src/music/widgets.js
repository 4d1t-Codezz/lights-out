// The few controls the music card is made of. Each is a native element, so keys and screen readers work.

/** el('div', { class: 'x', onclick }, child, 'text') */
export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/**
 * Segmented control. Left/Right move the choice when it has focus, so a gamepad d-pad can
 * change it without entering a sub-menu.
 */
export function segmented(options, value, onChange, label) {
  const root = el('div', { class: 'ui-segmented', role: 'radiogroup', 'aria-label': label });
  const buttons = options.map(({ value: optionValue, label: optionLabel }) =>
    el('button', {
      type: 'button',
      class: 'ui-segment',
      role: 'radio',
      'data-value': optionValue,
      text: optionLabel,
      onclick: () => set(optionValue, true),
    }),
  );
  root.append(...buttons);

  function set(next, notify) {
    value = next;
    for (const button of buttons) {
      const on = button.dataset.value === String(next);
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    if (notify) onChange(next);
  }
  set(value, false);

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = options.findIndex((option) => String(option.value) === String(value));
    const nextIndex = Math.min(options.length - 1, Math.max(0, index + (event.key === 'ArrowRight' ? 1 : -1)));
    event.preventDefault();
    if (nextIndex === index) return;
    buttons[nextIndex].focus();
    buttons[nextIndex].click();
  });

  return { element: root, set: (next) => set(next, false) };
}

/**
 * Range slider with a live value read-out; `format` turns the value into the read-out text. An
 * arrow key goes to the next multiple of `stride`: by single steps the way would be too long.
 */
export function slider({ min, max, step, stride = step, value, format, onInput, label }) {
  const input = el('input', { type: 'range', class: 'ui-slider', min, max, step, 'aria-label': label });
  const output = el('output', { class: 'ui-slider-value' });
  function paint() {
    const fraction = (Number(input.value) - min) / (max - min);
    input.style.setProperty('--fill', `${(fraction * 100).toFixed(1)}%`);
    output.textContent = format(Number(input.value));
  }
  input.value = value;
  paint();
  input.addEventListener('input', () => {
    paint();
    onInput(Number(input.value));
  });
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const before = input.value;
    // The small share keeps a multiple that rounding left just short of itself from counting as one step.
    const strides = Number(before) / stride;
    input.value = stride * (event.key === 'ArrowRight' ? Math.floor(strides + 0.001) + 1 : Math.ceil(strides - 0.001) - 1);
    if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return {
    element: el('div', { class: 'ui-slider-wrap' }, input, output),
    set(next) {
      input.value = next;
      paint();
    },
  };
}

export function button(label, onClick, { variant = '', hint, icon, sound } = {}) {
  return el(
    'button',
    { type: 'button', class: `ui-button ${variant}`.trim(), onclick: onClick },
    icon ? el('span', { class: 'ui-button-icon', 'aria-hidden': 'true', text: icon }) : null,
    el('span', { class: 'ui-button-label', text: label }),
    hint ? el('span', { class: 'ui-button-hint', text: hint }) : null,
  );
}
