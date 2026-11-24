import { html, raw } from '../lib/html.mjs';
import { icon, button, linkArrow, verify, tag, stageChip, proofCard } from './components.mjs';
import { offerPanels } from './offer.mjs';
import { caseChart } from './charts.mjs';
import * as drawings from './drawings.mjs';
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

// Featured-proof figures beside the chart: the headline ROI, new writers and TRx per Digital Rep
// Equivalent. Reach (99%) is left to the chart so it is not shown twice, and the cumulative ROI is left
// to the case page, where its approximation and context are shown. Each figure is read from content;
// a figure that cannot be found is simply not shown.
const homeFigures = (k, lead) => {
  const writers = k.headline.find((h) => /new writers/i.test(h.label));
  const dre = (k.results || []).map((t) => String(t).match(/^(\d+(?:\.\d+)?) (TRx generated per Digital Rep Equivalent)/)).find(Boolean);
  return [lead, writers, dre && { value: dre[1], label: dre[2] }].filter(Boolean);
};

export function home(c) {
  // Featured proof: a case without the virtual-support (V) flag (SEO P1-6, compliance P1-1).
  const proof = c.caseMap['urology-whitespace-primary-care'];
  const m = proof.headline.find((h) => h.value === '1.9x') || proof.headline[0];
  const pad = (n) => String(n).padStart(2, '0');
  const chart = caseChart(proof);
  return {
    title: 'Campaign, event and media operations',
    description: 'Indegene runs omnichannel campaign, event and media operations for pharma, biotech and medtech, from strategy and activation to marketing operations.',
    body: html`
<section class="hero hero--video" aria-labelledby="hero-h">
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
  <div class="container home-narrow">
    <p class="kicker">What’s changing</p>
    <h2 id="shift-h" class="home-h2">The shifts shaping marketing and media operations.</h2>
    <div class="shifts">${SHIFTS.map(([t, what, us], i) => html`
      <details class="shift" name="shifts"${i === 0 ? raw(' open') : ''}>
        <summary><span class="shift__n">${pad(i + 1)}</span><span class="shift__t">${t}</span><span class="shift__i" aria-hidden="true"></span></summary>
        <div class="shift__body"><p>${what}</p><p class="shift__us">${us}</p></div>
      </details>`)}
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

${(c.credentials.whyOmmo || []).length ? html`<section class="band home-band" aria-labelledby="diff-h">
  <div class="container">
    <p class="kicker">Why teams choose us</p>
    <h2 id="diff-h" class="home-h2">Four differences, each shown in a published case.</h2>
    <div class="grid grid--2 home-diff">${c.credentials.whyOmmo.map((d) => html`
      <article class="card home-diff__card">
        <span class="icon-tile">${icon(d.icon || 'check')}</span>
        <h3>${d.name}</h3>
        <p>${d.text}</p>
        ${d.case && c.caseMap[d.case] ? html`<p class="home-diff__proof"><a href="/case-studies/${d.case}/" data-track="case_card_click" data-case="${d.case}">${d.proof || c.caseMap[d.case].cardTitle}</a></p>` : ''}
      </article>`)}</div>
  </div>
</section>` : ''}

<section class="band band--midnight home-band" aria-labelledby="run-h">
  <div class="container home-narrow">
    <p class="kicker">How it runs</p>
    <h2 id="run-h" class="home-h2">Always on, with every release approved.</h2>
    ${typeof drawings.homeRun === 'function' ? html`<div class="home-run__fig">${drawings.homeRun(c)}</div>` : ''}
    <ul class="run-lines">
      <li>Every release goes through the same defined checks.</li>
      <li>People approve content and journeys before they reach an HCP or patient.</li>
      <li>Indegene Cortex helps draft and route the work. <span>Your teams decide.</span></li>
    </ul>
    <p class="run-plat"><span class="visually-hidden">Platforms we work in: </span>Salesforce · Adobe · Microsoft · Infobip · Cvent · Zoom · Microsoft Teams · ON24 · SpotMe</p>
    <p class="run-plat run-plat--tm">Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.</p>
    <div class="actions">${button({ href: '/how-we-work/', label: 'See how we work', variant: 'secondary', iconName: '', track: 'home_how' })}${linkArrow('/how-we-work/#team', 'Your engagement manager, orchestrators and liaisons', 'home_team')}</div>
  </div>
</section>

<section class="band home-band" aria-labelledby="ev-h">
  <div class="container home-narrow">
    <p class="kicker">EventOps</p>
    <h2 id="ev-h" class="home-h2">Events that keep working after the session ends.</h2>
    <p class="home-body">Webinars, virtual and hybrid events, congress support and speaker programs, with the follow-up that turns attendance into engagement.</p>
    <div>${linkArrow('/eventops/', 'Explore EventOps', 'home_eventops')}</div>
  </div>
</section>

<section class="band band--mist home-band" aria-labelledby="proof-h">
  <div class="container">
    <p class="kicker">Proof</p>
    <h2 id="proof-h" class="visually-hidden">A featured result</h2>
    <div class="home-proof${chart ? ' home-proof--chart' : ''}">
      ${proofCard(proof, {
        figures: chart ? homeFigures(proof, m) : [m, ...proof.headline.filter((h) => h !== m).slice(0, 3)],
        title: 'A urology brand moves beyond its sales-force list into primary care',
        line: 'A urology brand reached mainly through its sales force needed a broader primary-care audience. We activated one journey across email, programmatic, social and EHR, with messaging kept unified across every channel.',
        flags: [proof.flags?.publicity],
        extra: html`<ul class="proof__chips" aria-label="Channels used">${[['email', 'Email'], ['paid', 'Programmatic'], ['audience', 'Social'], ['web', 'EHR']].map(([i, t]) => html`<li>${icon(i)}${t}</li>`)}</ul>`,
      })}
      ${chart}
    </div>
    <div class="actions home-proof__actions">${button({ href: `/case-studies/${proof.slug}/`, label: 'Read the case', track: 'home_case' })}${button({ href: '/case-studies/', label: 'All case studies', variant: 'secondary', iconName: '', track: 'home_cases' })}</div>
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
