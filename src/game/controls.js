import { el } from './menu.js';

const actions = {
  gas: 'Throttle', brake: 'Brake', left: 'Steer left', right: 'Steer right',
  overtake: 'Overtake · hold', back: 'Look back · hold', camera: 'Camera', rear: 'Mirror',
  up: 'Gear up', down: 'Gear down', aero: 'Straight mode', pit: 'Call pit crew',
  tyre: 'Next tyres', reset: 'Recover car', use: 'Power-up', hud: 'Show HUD', mute: 'Sound',
  time: 'Time of day', tc: 'Traction control', abs: 'ABS', autoGears: 'Auto gears',
  line: 'Racing line', steer: 'Slide control', autoAero: 'Auto aero',
  say0: 'Message 1', say1: 'Message 2', say2: 'Message 3', say3: 'Message 4',
  songBack: 'Previous song', songPlay: 'Play or pause music', songNext: 'Next song',
};
const labels = ['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→'];
const sony = ['×','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3'];
const keyName = k => k.replace(/^(Key|Digit)/,'').replace('Arrow','');
const names = pad => /054c|playstation|dualsense|dualshock|wireless controller/i.test(pad?.id) ? [...sony,...labels.slice(12)] : labels;
export function prompt(input, action) {
  return input.device === 'gamepad' ? names(navigator.getGamepads?.()[input.active])[input.button(action)] : keyName(input.key(action));
}

// Same numbering as the browser's standard layout. The stick and triggers
// remain analog, while digital actions can trade buttons with each other.
const positions = [[294,115],[319,90],[269,90],[294,65],[87,42],[293,42],[87,16],[293,16],[161,87],[219,87],[86,89],[233,142],[146,119],[146,161],[125,140],[167,140]];
export function controller(input, menu, rumble) {
  const pad = input.pad(), keys = names(pad), figure = el('div',{className:'padView'});
  figure.innerHTML = `<svg viewBox="0 0 380 220" aria-label="Controller input monitor">
    <path fill="#353e4e" stroke="#768399" stroke-width="2" d="M54 54Q80 29 133 55H247Q300 29 326 54C352 79 376 204 348 212Q326 221 286 166L265 160Q231 194 201 161H179Q149 191 115 160L94 166Q54 221 32 212C4 204 28 79 54 54Z"/>
    <path fill="#171d28" d="M117 55H263L238 107H142Z"/>
    ${positions.map(([x,y],i) => `<g data-button="${i}" transform="translate(${x} ${y})">
      ${i>=4 && i<=7 ? '<rect x="-28" y="-11" width="56" height="22" rx="9"/>' : `<circle r="${i===10||i===11?23:12}"/>`}
      <text y="5">${keys[i]}</text></g>`).join('')}</svg>`;
  const buttons = [...figure.querySelectorAll('g')];
  figure.paint = p => {
    buttons.forEach((g,i) => {
      const v = p?.buttons[i]?.value || 0;
      g.style.fill = v ? `rgb(30,${90+140*v},145)` : '';
      g.classList.toggle('assigned', document.activeElement?.dataset.pad === String(i));
    });
    const [x,y] = positions[10];
    buttons[10].setAttribute('transform',`translate(${x+11*(p?.axes[0]||0)} ${y+11*(p?.axes[1]||0)})`);
  };
  const rows = Object.entries(actions).filter(([a]) => input.button(a)).map(([a,label]) => ({
    label, get: () => input.button(a),
    values: Object.keys(input.bindings.pad).filter(i => i !== '9').map(i => [i,keys[i]]),
    set: i => input.swap('pad',input.button(a),i), after: () => menu.refresh(), pad: input.button(a),
  }));
  return { title:'Controller', wide:true, sub:pad ? input.nameOf(pad) : 'Connect a controller and press a button.',
    sideFirst:true, side:figure, rows:[{text:`Left stick steers · ${keys[7]} throttle · ${keys[6]} brake · ${keys[9]} pause`},
      ...rows, rumble, { label:'Restore controller defaults', go:() => { input.resetBindings('pad'); menu.refresh(); } },
      {label:'Done',go:()=>menu.back()}], hint:'Left or right swaps assignments. Menu navigation stays fixed.' };
}

export function keyboard(input, menu) {
  const rows = Object.entries(input.bindings.keys).filter(([,a]) => actions[a]).map(([k,a]) => ({
    code:k, label:actions[a], note:keyName(k), go:() => {
      const target = menu.items.find(item => item.dataset.code === k);
      target.focus();
      target.querySelector('small').textContent = 'Press a key · Esc cancels';
      const listen = e => {
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.repeat || e.metaKey || e.altKey || e.ctrlKey) return;
        if (e.code !== 'Escape' && e.code) input.swap('keys',k,e.code);
        cancel();
        target.removeEventListener('blur',cancel);
        menu.refresh();
      };
      const cancel = () => { window.removeEventListener('keydown',listen,true); target.querySelector('small').textContent = keyName(k); };
      target.addEventListener('blur',cancel,{once:true});
      window.addEventListener('keydown',listen,true);
    },
  }));
  return {title:'Keyboard',sub:'Choose a binding, then press its new key. Used keys swap places. Esc opens the menu.',
    rows:[...rows,{label:'Restore keyboard defaults',go:()=>{input.resetBindings('keys'); menu.refresh();}},{label:'Done',go:()=>menu.back()}]};
}
