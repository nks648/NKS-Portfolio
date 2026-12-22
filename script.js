// A refresh starts at the top. Links from elsewhere to a section still open at that section.
const dropHash = () => history.replaceState(null, '', location.pathname + location.search);
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.scrollRestoration = 'manual';
  dropHash();
  const toTop = () => scrollTo({ top: 0, behavior: 'instant' });
  toTop();
  addEventListener('load', () => {
    toTop();
    requestAnimationFrame(() => { toTop(); history.scrollRestoration = 'auto'; });
  });
}
addEventListener('hashchange', dropHash);

const address = ['nagarjun.sathyanarayana', 'proton.me'].join('@');
const form = document.getElementById('call');
const copy = document.getElementById('copy');

form.addEventListener('submit', event => {
  event.preventDefault();
  const lines = [...form.querySelectorAll('[name]')]
    .filter(field => field.value.trim())
    .map(field => `${field.dataset.label}: ${field.value.trim()}`);
  const subject = `${form.dataset.subject}: ${form.elements.role.value.trim()}, ${form.elements.company.value.trim()}`;
  location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`;
  document.getElementById('sent').textContent = `${form.dataset.sent} ${address}`;
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(address);
    copy.textContent = copy.dataset.done;
  } catch {
    copy.textContent = address;
  }
});

// The page is the resume: printing it gives a compact PDF in the language being read
document.getElementById('mail').textContent = address;
const save = document.getElementById('save');
save.hidden = false;
save.addEventListener('click', () => print());

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Sections settle into place once, as they arrive
if (!calm.matches && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    seen.unobserve(entry.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.tile, .band > h2, .agent, .pills, .steps, .phases, .big, .job, .strip, .cols, .two > div').forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('rise');
    seen.observe(el);
  });
}

// Disconnected to integrated. Every chip sits on its own x, y and rotation springs, which always start
// from the current position and speed, so the switch and the drag can interrupt each other.
const stage = document.getElementById('stage');
const toggle = document.querySelector('.switch');
// across, down, tilt, and the order in the single column used on phones
const SPOTS = [[.02, .1, -7, 5], [.35, .52, 8, 1], [.97, .08, 9, 8], [.66, .9, -6, 3], [.68, .04, -5, 10], [.03, .92, 7, 0], [.34, 0, 6, 6], [.98, .62, -9, 11], [.33, .97, -8, 2], [0, .5, 8, 9], [.67, .46, 7, 4], [.99, .98, 6, 7]];
const chips = [...stage.querySelectorAll('.chip')].map((el, i) => ({
  el, i, held: false, bounce: false,
  axes: ['x', 'y', 'r'].map(() => ({ at: 0, speed: 0, goal: 0 })),
}));
let chaos = false;
let touched = false;
let frame = 0;
let last = 0;

function draw(chip) {
  const [x, y, r] = chip.axes;
  chip.el.style.transform = `translate3d(${x.at}px, ${y.at}px, 0) rotate(${r.at}deg)`;
}

function tick(now) {
  const dt = Math.min((now - last) / 1000, .032);
  last = now;
  let moving = false;
  for (const chip of chips) {
    if (!chip.held) {
      const response = .5 + chip.i * .03;
      const damping = chip.bounce ? .78 : 1;
      const k = (2 * Math.PI / response) ** 2;
      const c = 4 * Math.PI * damping / response;
      for (const a of chip.axes) {
        for (let n = 0; n < 4; n++) {
          a.speed += (k * (a.goal - a.at) - c * a.speed) * dt / 4;
          a.at += a.speed * dt / 4;
        }
        if (Math.abs(a.goal - a.at) < .05 && Math.abs(a.speed) < .5) { a.at = a.goal; a.speed = 0; } else moving = true;
      }
    }
    draw(chip);
  }
  frame = moving ? requestAnimationFrame(tick) : 0;
}

function run() {
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

function aim() {
  const box = stage.getBoundingClientRect();
  for (const chip of chips) {
    const [x, y, r] = chip.axes;
    if (!chaos) { x.goal = y.goal = r.goal = 0; continue; }
    const { offsetWidth: w, offsetHeight: h, offsetParent: list } = chip.el;
    const left = list.offsetLeft + chip.el.offsetLeft;
    const top = list.offsetTop + chip.el.offsetTop;
    const [u, v, turn, row] = SPOTS[chip.i];
    const narrow = box.width < 600;
    const pad = narrow ? 10 : 26;
    // measured from the stage: the chip sits in its list, and the list in the stage
    x.goal = pad + u * (box.width - w - pad * 2) - left;
    y.goal = pad + 12 + (narrow ? row / 11 : v) * (box.height - h - pad * 2 - 24) - top;
    r.goal = narrow ? turn * .7 : turn;
  }
}

function show(next, jump) {
  chaos = next;
  stage.classList.toggle('chaos', chaos);
  toggle.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.to === 'chaos') === chaos)));
  aim();
  if (calm.matches) {
    // No flying around: only the labels cross-fade
    chips.forEach(chip => { chip.axes.forEach(a => { a.at = a.goal = a.speed = 0; }); draw(chip); });
  } else if (jump) {
    chips.forEach(chip => { chip.axes.forEach(a => { a.at = a.goal; a.speed = 0; }); draw(chip); });
  } else {
    chips.forEach(chip => { chip.bounce = false; });
    run();
  }
}

toggle.hidden = false;
toggle.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  touched = true;
  show(button.dataset.to === 'chaos');
});

if (!calm.matches) {
  stage.classList.add('live');
  show(true, true);
  new ResizeObserver(() => { if (!frame) show(chaos, true); }).observe(stage);

  // Tidy up by itself the first time the section reaches the middle of the screen
  const middle = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    middle.disconnect();
    setTimeout(() => { if (!touched) show(false); }, 1100);
  }, { rootMargin: '-45% 0px -45% 0px' });
  middle.observe(stage);

  for (const chip of chips) {
    const { el, axes: [x, y] } = chip;
    let trail = [];
    let grab;
    el.addEventListener('pointerdown', event => {
      if (event.button) return;
      touched = true;
      el.setPointerCapture(event.pointerId);
      chip.held = true;
      el.classList.add('held');
      grab = { x: event.clientX - x.at, y: event.clientY - y.at };
      trail = [[event.timeStamp, event.clientX, event.clientY]];
    });
    el.addEventListener('pointermove', event => {
      if (!chip.held) return;
      x.at = event.clientX - grab.x;
      y.at = event.clientY - grab.y;
      trail.push([event.timeStamp, event.clientX, event.clientY]);
      trail = trail.filter(p => event.timeStamp - p[0] < 100);
      draw(chip);
    });
    const release = event => {
      if (!chip.held) return;
      chip.held = false;
      chip.bounce = true;
      el.classList.remove('held');
      const [t, px, py] = trail[0];
      const span = (event.timeStamp - t) / 1000;
      const flick = event.type === 'pointerup' && span > .01;
      x.speed = flick ? (event.clientX - px) / span : 0;
      y.speed = flick ? (event.clientY - py) / span : 0;
      run();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }
}

// Method: the numbers follow the cards, and clicking one glides to its card
const phases = document.getElementById('phases');
const cards = [...phases.children];
const steps = [...document.querySelectorAll('.steps a')];
const reach = card => Math.min(card.offsetLeft - cards[0].offsetLeft, phases.scrollWidth - phases.clientWidth);
const mark = now => steps.forEach((step, i) => i === now ? step.setAttribute('aria-current', 'step') : step.removeAttribute('aria-current'));

phases.addEventListener('scroll', () => {
  const gaps = cards.map(card => Math.abs(reach(card) - phases.scrollLeft));
  mark(gaps.indexOf(Math.min(...gaps)));
}, { passive: true });
steps.forEach((step, i) => step.addEventListener('click', event => {
  event.preventDefault();
  phases.scrollTo({ left: reach(cards[i]), behavior: calm.matches ? 'auto' : 'smooth' });
}));

// AI agent: each value lifts out of the email and lands in the table, then the difference is flagged
if (!calm.matches && 'IntersectionObserver' in window) {
  const agent = document.getElementById('agent');
  const again = document.getElementById('again');
  const does = agent.querySelectorAll('.does li');
  let timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  const play = () => {
    timers.forEach(clearTimeout);
    timers = [];
    agent.classList.add('play');
    agent.classList.remove('flag');
    agent.querySelectorAll('.on').forEach(el => el.classList.remove('on'));
    does[0].classList.add('on');
    [...agent.querySelectorAll('mark')].forEach((mark, i) => later(500 + i * 650, () => {
      const cell = agent.querySelector(`.check [data-v="${mark.dataset.v}"]`);
      const from = mark.getBoundingClientRect();
      const to = cell.getBoundingClientRect();
      mark.classList.add('on');
      cell.classList.add('on');
      cell.animate([
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, opacity: .3 },
        { opacity: 1, offset: .3 },
        { transform: 'none' },
      ], { duration: 900, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }));
    later(3300, () => does[1].classList.add('on'));
    later(4300, () => { does[2].classList.add('on'); agent.classList.add('flag'); });
  };

  agent.classList.add('play');
  again.hidden = false;
  again.addEventListener('click', play);
  const arrive = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    arrive.disconnect();
    play();
  }, { rootMargin: '0px 0px -35% 0px' });
  arrive.observe(agent);
}
