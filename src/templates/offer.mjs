// What we do offer panels (moved out of components.mjs so the panel redesign has its own file).
import { html, raw } from '../lib/html.mjs';
import { verify, IMAGE_SLOTS } from './components.mjs';

// ---- offer panels (indegene.com "What We Offer" pattern) ----------------------
// Spec: docs/repositioning/02-offer-component-spec.md. Every group ships open and
// each group title is a plain heading, so the content reads without JS. ui.js
// then picks a mode: desktop scroll-driven unfold (a tall track with a sticky
// frame), desktop click accordion (reduced motion or short viewports, where the
// heading text is upgraded to a button), or stacked and all open below 64em.
// groups: [{ id, name, items: [{ eyebrow, title, href, slug }], image: 'IMG-xx' }]
const ARROW = raw('<svg class="offer-card__arrow" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>');
// External cells (indegene.com) get an arrow up-right, so the hand-off to another site is visible.
const ARROW_EXT = raw('<svg class="offer-card__arrow offer-card__arrow--ext" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>');
// Decorative strip photo per group (CC0; sources in docs/IMAGE-LOG.md). Keyed by group id, so it works for
// both content sources (files and the admin database). A group's IMG-xx slot, if set, takes precedence.
const OFFER_PHOTOS = {
  operations: '/assets/img/offer-operations.webp',
  'strategy-activation': '/assets/img/offer-strategy-activation.webp',
  'marketing-media': '/assets/img/offer-marketing-media.webp',
  growth: '/assets/img/offer-growth.webp',
};
const PLUS = raw('<svg class="offer__plus" aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>');
export const offerPanels = (groups, { prefix = 'offer', track = 'offer_panel_open', open = 0 } = {}) => html`
  <div class="offer__track" data-offer-track><div class="offer__frame">
  <div class="offer__row" data-offer data-track-open="${track}">${groups.map((g, i) => {
    const id = `${prefix}-${g.id}`;
    const label = g.image && IMAGE_SLOTS[g.image];
    return html`
    <div class="offer__item${i === open ? ' is-open' : ''}" id="${id}">
      <h3 class="offer__h"><span class="offer__trigger" id="${id}-btn" data-controls="${id}-panel" data-group="${g.id}"><span class="offer__label">${g.name}</span>${PLUS}</span></h3>
      <div class="offer__panel" id="${id}-panel" role="region" aria-labelledby="${id}-btn">
        ${g.lede ? html`<p class="offer__lede">${g.lede}</p>` : ''}
        <ul class="offer__cards">${g.items.map((it) => html`
          <li><a class="offer-card${it.kind ? ` offer-card--${it.kind}` : ''}" href="${it.href}"${it.external ? raw(' rel="noopener" data-track="outbound_click"') : html` data-track="solution_tile_click" data-solution="${it.slug || ''}"`}><span class="offer-card__eyebrow">${it.eyebrow}</span><span class="offer-card__title">${it.title}${it.verify ? verify(it.verify) : ''}</span>${it.external ? html`<span class="visually-hidden"> (indegene.com)</span>` : ''}${it.external ? ARROW_EXT : ARROW}</a></li>`)}
        </ul>
        ${label ? html`<figure class="img-slot offer__strip" data-placeholder="Photograph ${g.image}: ${label}" data-owner="Brand and creative"><figcaption><span class="img-slot__id">${g.image}</span><span class="img-slot__label">${label}</span><span class="img-slot__note">Photograph to be produced · strip crop 4:1 · see docs/IMAGE-SPECS.md</span></figcaption></figure>` : OFFER_PHOTOS[g.id] ? html`<figure class="offer__strip offer__strip--photo offer__strip--${g.id}"><img src="${OFFER_PHOTOS[g.id]}" alt="" width="1024" height="680" decoding="async"></figure>` : ''}
      </div>
    </div>`; })}
  </div>
  </div></div>`;
