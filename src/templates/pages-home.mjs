import { html, raw } from '../lib/html.mjs';
import { icon, button, linkArrow, verify, tag, stageChip, bandHead } from './components.mjs';
import { offerPanels } from './offer.mjs';
import { homeRun } from './drawings.mjs';
import { leadForm } from './forms.mjs';

export const PARTNER_GROUPS = [
  { label: 'CRM, marketing automation & workflow', names: ['Salesforce', 'Adobe', 'Microsoft', 'Jira'] },
  { label: 'Messaging', names: ['Infobip'] },
  { label: 'Events', names: ['Cvent', 'Zoom', 'Microsoft Teams', 'ON24', 'SpotMe'] },
];
export const partnersByName = (c) => Object.fromEntries(c.site.partners.map((p) => [p.name, p]));

// What's changing: one line on the shift, one on how we respond.
const SHIFTS = [
  ['Always-on replaces the campaign wave', 'Engagement now happens between waves: after a webinar, between rep visits, in a patient’s first weeks on therapy.', 'We run campaigns and events as one continuous operation.'],
  ['Patients matter as much as HCPs', 'Journeys now span physicians, nurses and the patients they treat.', 'One team runs HCP and patient programs on the same controls.'],
  ['AI does more of the work. People still decide.', 'Models can now draft content, suggest timing and route tasks.', 'Indegene Cortex helps draft and route the work. Your teams approve content and journeys before they go live.'],
  ['Compliance moves into the workflow', 'Speed only helps if every asset stays approved and traceable.', 'Checks are built into the build and release workflow, not added at the end.'],
];

// Section headings are solid (council fix 3): the gradient is kept for numbers, gates, active paths and
// 1.5 px borders. The hero headline is unchanged by owner decision.

const NOT_NAMED = 'Clients are not named for confidentiality.';

export function home(c) {
  // Why teams choose us: each whyOmmo difference leads with the headline figure of its case that matches the
  // proof line (the figure the home has always cited), keeping that figure's verify flag and the case's publicity flag.
  const why = (c.credentials.whyOmmo || []).map((d) => {
    const k = d.case && c.caseMap[d.case];
    if (!k) return null;
    const m = k.headline.find((h) => String(d.proof || '').replace(/,/g, '').includes(h.value.replace(/[>,]/g, ''))) || k.headline[0];
    return { d, k, m };
  }).filter(Boolean);
  return {
    title: 'Campaign, event and media operations',
    description: 'Indegene runs omnichannel campaign, event and media operations for pharma, biotech and medtech, from strategy and activation to marketing operations.',
    body: html`
<section class="hero hero--video hero--center" aria-labelledby="hero-h">
  <div class="hero__media" aria-hidden="true"><picture><source media="(min-width: 64em)" srcset="${c.media.heroPoster}" width="1280" height="720"><img class="hero__poster" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" width="1280" height="720" fetchpriority="high" decoding="async"></picture><video class="hero__video" muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback data-hero-video data-webm="${c.media.heroWebm}" data-webm-sd="${c.media.heroWebmSd}" data-mp4-sd="${c.media.heroMp4Sd}" data-mp4="${c.media.heroMp4}"></video></div>
  <button type="button" class="hero__vbtn" data-hero-video-toggle hidden aria-label="Pause background video"><span class="hero__vbtn-i" aria-hidden="true"></span></button>
  <div class="container hero__inner">
    <div class="hero__copy">
      <p class="kicker">Omnichannel Marketing &amp; Media Operations</p>
      <h1 id="hero-h" class="hero__statement"><span class="hero__line">Every campaign,</span> <span class="hero__line hero__soft">every event,</span> <strong class="hero__line grad-text">run well.</strong></h1>
      <p class="lead">For life sciences brands, we plan, run and measure omnichannel campaigns, events and media, with results measured in prescriptions and ROI.</p>
      <div class="actions">
        ${button({ href: '/contact/', label: 'Talk to our team', track: 'hero_expert' })}
        ${button({ href: '/how-we-work/', label: 'See how we work', variant: 'secondary', iconName: '', track: 'hero_workflow' })}
      </div>
    </div>
  </div>
</section>

<section class="band home-band" aria-labelledby="shift-h">
  <div class="container">
    <div class="split split--4-8 split--top home-split">
      <div class="stack"><p class="kicker">What’s changing</p><h2 id="shift-h" class="home-h2">The shifts shaping marketing and media operations.</h2></div>
      <div class="shifts">${SHIFTS.map(([t, what, us], i) => html`
        <details class="shift" name="shifts"${i === 0 ? raw(' open') : ''}>
          <summary><span class="shift__t">${t}</span><span class="shift__i" aria-hidden="true"></span></summary>
          <div class="shift__body"><p>${what}</p><p class="shift__us">${us}</p></div>
        </details>`)}
      </div>
    </div>
  </div>
</section>

<section class="band band--mist home-band" aria-labelledby="do-h">
  <div class="container">
    <p class="kicker">What we do</p>
    <h2 id="do-h" class="home-h2">One team runs the whole operation.</h2>
    <p class="home-body home-entity">Omnichannel Marketing &amp; Media Operations (OMMO) is Indegene’s practice for planning, running and measuring the campaigns, events and media behind life sciences brands, inside the platforms they already use.</p>
    ${offerPanels(c.offer.groups, { prefix: 'home' })}
    <div class="home-foot">${linkArrow('/what-we-do/', 'Explore what we do', 'home_services')}</div>
  </div>
</section>

${why.length ? html`<section class="band home-band" aria-labelledby="diff-h">
  <div class="container">
    ${bandHead({ kicker: 'Why teams choose us', id: 'diff-h', title: 'Four differences, each shown in a published case.', lede: NOT_NAMED, split: true })}
    <ul class="home-why">${why.map(({ d, k, m }) => html`
      <li class="card home-why__card" data-case="${k.slug}">
        <p class="home-why__v">${m.value}</p>
        <p class="home-why__l">${m.label}${verify(m.verify)}${verify(k.flags?.publicity)}</p>
        <h3>${d.name}</h3>
        <p class="home-why__p">${d.text}</p>
        <p class="home-why__src"><a class="link-arrow" href="/case-studies/${k.slug}/" data-track="case_card_click" data-case="${k.slug}">${k.cardTitle || k.title}${icon('arrow')}</a></p>
      </li>`)}</ul>
  </div>
</section>` : ''}

<section class="band band--mist home-band" aria-labelledby="run-h">
  <div class="container">
    ${bandHead({ kicker: 'How it runs', id: 'run-h', title: 'Always on, with every release approved.', lede: 'Every release goes through the same defined checks.', split: true })}
    <div class="home-run__fig">${homeRun(c)}</div>
    <ul class="home-run-lines">
      <li>People approve content and journeys before they reach an HCP or patient.</li>
      <li>Indegene Cortex helps draft and route the work. <span>Your teams decide.</span></li>
      <li class="home-run-lines__plat"><span class="visually-hidden">Platforms we work in: </span>Salesforce · Adobe · Microsoft · Infobip · Cvent · Zoom · Microsoft Teams · ON24 · SpotMe<small>Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.</small></li>
    </ul>
    <div class="actions home-run__acts">${button({ href: '/how-we-work/', label: 'See how we work', variant: 'secondary', iconName: '', track: 'home_how' })}${linkArrow('/how-we-work/#team', 'Your engagement manager, orchestrators and liaisons', 'home_team')}</div>
  </div>
</section>

<section class="cta-band" aria-labelledby="cta-h">
  <div class="container cta-band__inner">
    <h2 id="cta-h">Tell us what you need to run.</h2>
    <div class="actions">${button({ href: '/contact/', label: 'Talk to our team', track: 'home_cta_expert' })}${button({ href: '/rfp/', label: 'Planning an RFP?', variant: 'secondary', iconName: '', track: 'home_cta_rfp' })}</div>
  </div>
</section>`,
    jsonLd: [],
  };
}

export { tag, stageChip, raw, leadForm };
