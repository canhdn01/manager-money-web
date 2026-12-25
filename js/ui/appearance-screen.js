import { html } from '../../vendor/preact-htm.js';
import { EditHeader, Icon } from './components.js';
import { LOOKS, currentLook, setLook } from './look.js';
import { MoneyPouch } from './pouch.js';

export function AppearanceScreen({ close }) {
  return html`
    <${EditHeader} onClose=${() => close()}><h1 class="title-medium">Giao diện</h1><//>
    <div class="form">
      <div class="looks" role="radiogroup" aria-label="Màu giao diện">
        ${Object.entries(LOOKS).map(([name, label]) => html`
          <button class=${`look look-${name}`} role="radio" aria-checked=${name === currentLook()}
            onClick=${(event) => setLook(name, event)}>
            <span class="look-screen" aria-hidden="true">
              <span class="look-hero"><${MoneyPouch} fraction=${0.7} size=${64} still /></span>
              <span class="look-line" /><span class="look-line" />
              <span class="look-bar"><i /><i /><i /><b /></span>
            </span>
            <span class="look-name title-small">
              <span class="look-check"><${Icon} name="check" size=${16} /></span>${label}
            </span>
          </button>`)}
      </div>
    </div>`;
}
