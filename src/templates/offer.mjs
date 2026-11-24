// What we do: the operations map (fix round, Nov 2026). Replaces the pinned accordion panels,
// which were too close to indegene.com's "What We Offer" module and scroll-jacked 2,354 px.
//
// Our own visual language (diagram kit v2, docs/visual-review/style-frame/): each offer group is a
// tinted lane (a kit zone) with a square junction node, and each item is a kit node card: icon tile,
// eyebrow, title and arrow, with the group tint on its leading edge. Everything is visible at every
// width with or without JS; the only interaction is CSS (hover, focus and :target light up a lane,
// with the gradient on the active indicator only). Anchors #<prefix>-<group> are the lane ids, so the
// nav and the mega menu land on them natively; offer.js only maps the older hash forms.
//
// Optional nine-stage spine (What we do only): pass { spine: { stages, map } } with the lifecycle
// stages and the service map. Each service card then shows the stages it runs at, straight from
// services.json (no invented mapping); a service that runs alongside every stage says so instead.
// groups: [{ id, name, intro, items: [{ eyebrow, title, href, slug, kind?, external? }] }]
import { html, raw } from '../lib/html.mjs';
import { verify, icon } from './components.mjs';

// Lane tints, in offer order (kit zone tints: build cyan, plan blue, run violet; a fourth, green,
// keeps magenta free for approvals). Classes only (strict CSP).
const TINTS = ['cyan', 'blue', 'violet', 'green'];
// Offering icons: the same names as the mega menu (layout.mjs OFFER_ICON).
const ICON = { 'campaign-operations': 'release', 'event-operations': 'presenter', 'omnichannel-strategy-orchestration': 'orchestrate', 'omnichannel-activation': 'golive', 'media-planning-operations': 'megaphone', 'marketing-operations': 'ops', 'lifecycle-optimization': 'secondcurve', 'ai-search-optimization': 'aisearch' };
const KIND_ICON = { proof: 'trend', context: 'route' };
const ARROW = raw('<svg class="offer-card__arrow" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>');
// External cells (indegene.com) get an arrow up-right, so the hand-off to another site is visible.
const ARROW_EXT = raw('<svg class="offer-card__arrow offer-card__arrow--ext" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>');
const pad = (n) => String(n).padStart(2, '0');

// Nine cells, the covered ones filled with the lane tint. The cells are decoration; the text beside
// them (visually hidden) names the stages, so the card link reads them out.
const spineFor = (it, spine) => {
  const s = spine && spine.map[it.slug];
  if (!s || it.kind) return '';
  if (s.stageAll) return html`<span class="omap__spine omap__spine--all"><span class="omap__rail" aria-hidden="true"></span><span class="omap__spine-t">Alongside every stage</span></span>`;
  const on = new Set(s.stages || []);
  const names = spine.stages.filter((st) => on.has(st.id)).map((st) => `${st.n} ${st.short || st.name}`);
  if (!names.length) return '';
  return html`<span class="omap__spine"><span class="omap__cells" aria-hidden="true">${spine.stages.map((st) => html`<i class="${on.has(st.id) ? 'is-on' : ''}"></i>`)}</span><span class="visually-hidden">Runs at stage${names.length > 1 ? 's' : ''} ${names.join(', ')} of ${spine.stages.length}</span></span>`;
};

const card = (it, spine) => html`
          <li><a class="offer-card omap__card${it.kind ? ` offer-card--${it.kind}` : ''}" href="${it.href}"${it.external ? raw(' rel="noopener" data-track="outbound_click"') : html` data-track="solution_tile_click" data-solution="${it.slug || ''}"`}><span class="omap__ic" aria-hidden="true">${icon(ICON[it.slug] || KIND_ICON[it.kind] || 'arrow')}</span><span class="offer-card__eyebrow">${it.eyebrow}</span><span class="offer-card__title">${it.title}${it.verify ? verify(it.verify) : ''}</span>${spineFor(it, spine)}${it.external ? html`<span class="visually-hidden"> (indegene.com)</span>` : ''}${it.external ? ARROW_EXT : ARROW}</a></li>`;

export const offerPanels = (groups, { prefix = 'offer', spine = null } = {}) => html`
  <div class="omap${spine ? ' omap--spine' : ''}" data-offer data-offer-prefix="${prefix}">
  ${spine ? html`<p class="omap__legend"><span class="omap__cells" aria-hidden="true">${spine.stages.map(() => html`<i class="is-on"></i>`)}</span><span>The squares under each service mark where it runs in our ${spine.stages.length}-stage lifecycle, from ${spine.stages[0].short || spine.stages[0].name} to ${spine.stages[spine.stages.length - 1].short || spine.stages[spine.stages.length - 1].name}. <a href="/how-we-work/#workflow" data-track="cta_click" data-cta="${prefix}_offer_lifecycle">See the stages</a></span></p>` : ''}
  <div class="omap__lanes">${groups.map((g, i) => {
    const id = `${prefix}-${g.id}`;
    return html`
    <section class="offer__item omap__lane omap__lane--${TINTS[i % TINTS.length]}" id="${id}" data-group="${g.id}" aria-labelledby="${id}-btn">
      <div class="omap__head">
        <p class="omap__n"><span class="omap__node" aria-hidden="true"></span>Group ${pad(i + 1)}</p>
        <h3 class="offer__h omap__h"><span class="offer__trigger" id="${id}-btn">${g.name}</span></h3>
        ${g.intro ? html`<p class="omap__intro">${g.intro}</p>` : ''}
      </div>
      <div class="offer__panel omap__body" id="${id}-panel">
        <ul class="offer__cards omap__cards">${g.items.map((it) => card(it, spine))}
        </ul>
      </div>
    </section>`; })}
  </div>
  </div>`;
