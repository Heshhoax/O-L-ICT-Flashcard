import { nextReview, ratings, reviewQueue } from './schedule.js';

const $ = (selector) => document.querySelector(selector);
const view = $('#view');
const status = $('#status');
const filters = ['grade', 'chapter', 'search', 'kind'].map(name => $('#' + name));
const tabs = [...document.querySelectorAll('[data-mode]')];
const key = 'ol-ict-revision-v1';
let storageAvailable = true;
let records = {};
try {
  const raw = JSON.parse(localStorage.getItem(key) || '{}');
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    records = Object.fromEntries(Object.entries(raw).filter(([, item]) =>
      item && Number.isFinite(item.due) && Number.isInteger(item.interval) &&
      item.interval >= 0 && Number.isInteger(item.reviews) && item.reviews > 0));
  }
} catch {
  storageAvailable = false;
}
let cards = [];
let chapters = {};
let mode = 'study';
let exam;
let page = 0;
let revealed = false;
let reviewFocus = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, action, className) {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function heading(text, className) {
  const node = element('h2', text, className);
  node.tabIndex = -1;
  return node;
}

function options() {
  const select = $('#chapter');
  const previous = select.value;
  select.replaceChildren(new Option('All chapters', ''));
  for (const [grade, list] of Object.entries(chapters)) {
    if ($('#grade').value && $('#grade').value !== grade) continue;
    const group = document.createElement('optgroup');
    group.label = 'Grade ' + grade;
    list.forEach(([title], i) => group.append(new Option((i + 1) + '. ' + title, grade + ':' + (i + 1))));
    select.append(group);
  }
  if ([...select.options].some(option => option.value === previous)) select.value = previous;
}

function filtered() {
  const [grade, chapter, term, kind] = filters.map(input => input.value);
  const words = term.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return cards.filter(card => (!grade || Number(grade) === card.grade) &&
    (!chapter || chapter === card.grade + ':' + card.chapter) &&
    (!kind || kind === card.kind) && words.every(word => card.search.includes(word)));
}

function source(card) {
  return element('p', `Grade ${card.grade} textbook · p. ${card.source_page} · PDF page ${card.pdf_page}`, 'source');
}

function cardView(card, showAnswer = false) {
  const panel = element('article', undefined, 'card');
  panel.append(
    element('p', `Grade ${card.grade} · Chapter ${card.chapter} · ${card.topic}`, 'topic'),
    heading(card.question, 'question')
  );
  if (showAnswer) panel.append(element('p', card.answer, 'answer'), source(card));
  return panel;
}

function setStatus(message) {
  status.textContent = message + (storageAvailable ? '' : ' Progress may only last for this session.');
}

function renderReview(matches) {
  const queue = reviewQueue(matches, records);
  if (!queue.length) {
    setStatus('There are no cards ready for review in these filters.');
    view.append(element('p', 'You can revisit cards in Browse or return when your next review is due.'));
    return;
  }
  const card = queue[0];
  setStatus(`${queue.length} available · ${records[card.id] ? 'Scheduled review' : 'New card'}`);
  const panel = cardView(card, revealed);
  const actions = element('div', undefined, 'controls');
  if (!revealed) {
    actions.append(button('Reveal answer', () => {
      revealed = true;
      render();
      view.querySelector('.answer').tabIndex = -1;
      view.querySelector('.answer').focus();
    }, 'primary'));
  } else {
    for (const [index, label] of ratings.entries()) {
      const next = nextReview(records[card.id], index);
      actions.append(button(`${label} · ${next.interval ? next.interval + 'd' : '10m'}`, () => {
        records[card.id] = nextReview(records[card.id], index);
        try { localStorage.setItem(key, JSON.stringify(records)); }
        catch { storageAvailable = false; }
        revealed = false;
        reviewFocus = true;
        render();
      }, index === 2 ? 'primary' : undefined));
    }
  }
  view.append(panel, actions);
  if (reviewFocus) panel.querySelector('h2').focus();
  reviewFocus = false;
}

function renderBrowse(matches) {
  const perPage = 18;
  const start = page * perPage;
  setStatus(`${start + 1}–${Math.min(start + perPage, matches.length)} of ${matches.length} cards`);
  for (const card of matches.slice(start, start + perPage)) {
    const details = element('details');
    details.append(element('summary', card.question), element('p', card.answer, 'answer'), source(card));
    view.append(details);
  }
  const controls = element('div', undefined, 'controls');
  for (const [label, step] of [['Previous page', -1], ['Next page', 1]]) {
    const move = button(label, () => {
      page += step;
      render();
      status.tabIndex = -1;
      status.focus();
    });
    move.disabled = page + step < 0 || (page + step) * perPage >= matches.length;
    controls.append(move);
  }
  view.append(controls);
}

function sample(items, count) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

function renderExam(matches) {
  if (!exam) {
    setStatus('Choose a session length. Write your answer, then mark it against the model answer.');
    const setup = element('div', undefined, 'controls');
    for (const n of [5, 10, 20]) {
      const count = Math.min(n, matches.length);
      if (setup.querySelector(`[data-count="${count}"]`)) continue;
      const start = button(`Start ${count} ${count === 1 ? 'question' : 'questions'}`, () => {
        exam = { cards: sample(matches, count), responses: [], draft: '', shown: false };
        render();
        view.querySelector('h2').focus();
      }, n === 10 ? 'primary' : undefined);
      start.dataset.count = count;
      setup.append(start);
    }
    view.append(setup);
    return;
  }
  const index = exam.responses.length;
  const card = exam.cards[index];
  if (!card) {
    const score = exam.responses.filter(result => result.correct).length;
    setStatus('Practice complete');
    view.append(heading(`${score} / ${exam.cards.length} correct`, 'question'));
    for (const result of exam.responses.filter(item => !item.correct)) {
      const details = element('details');
      details.append(element('summary', result.card.question),
        element('p', 'Your answer · ' + (result.draft.trim() || 'Blank')),
        element('p', result.card.answer, 'answer'), source(result.card));
      view.append(details);
    }
    view.append(button('Start another session', () => { exam = undefined; render(); }, 'primary'));
    return;
  }
  setStatus(`Question ${index + 1} of ${exam.cards.length}`);
  const panel = cardView(card, exam.shown);
  const controls = element('div', undefined, 'controls');
  if (!exam.shown) {
    const field = element('textarea');
    field.rows = 3;
    field.value = exam.draft;
    field.addEventListener('input', () => { exam.draft = field.value; });
    const label = element('label', 'Your answer');
    label.append(field);
    panel.append(label);
    controls.append(button('Check model answer', () => {
      exam.shown = true;
      render();
      view.querySelector('h2').focus();
    }, 'primary'));
  } else {
    panel.append(element('p', 'Your answer · ' + (exam.draft.trim() || 'Blank')));
    for (const correct of [true, false]) {
      controls.append(button(correct ? 'I got it right' : 'I missed it', () => {
        exam.responses.push({ card, correct, draft: exam.draft });
        exam.shown = false;
        exam.draft = '';
        render();
        view.querySelector('h2').focus();
      }, correct ? 'primary' : undefined));
    }
  }
  view.append(panel, controls);
}

function render() {
  const matches = filtered();
  $('#total').textContent = matches.length;
  $('#learned').textContent = matches.filter(card => records[card.id]).length;
  const now = Date.now();
  $('#due').textContent = matches.filter(card => records[card.id]?.due <= now).length;
  view.replaceChildren();
  if (mode === 'exam' && exam) {
    renderExam(matches);
  } else if (!matches.length) {
    setStatus('No matching cards.');
    view.append(element('p', 'Try a different search or clear the filters.'));
  } else if (mode === 'study') renderReview(matches);
  else if (mode === 'browse') renderBrowse(matches);
  else renderExam(matches);
}

function resetFilters() {
  page = 0;
  revealed = false;
  render();
}

async function start() {
  try {
    const [database, index] = await Promise.all(['flashcards', 'chapters'].map(async name => {
      const response = await fetch('./data/' + name + '.json');
      if (!response.ok) throw Error(response.status);
      return response.json();
    }));
    cards = database.map(card => ({ ...card, search: [card.topic, card.question, card.answer].join(' ').toLowerCase() }));
    chapters = index;
    options();
    for (const input of filters) {
      input.addEventListener(input.type === 'search' ? 'input' : 'change', () => {
        if (input.id === 'grade') options();
        resetFilters();
      });
    }
    $('#clear').addEventListener('click', () => {
      filters.forEach(filter => { filter.value = ''; });
      options();
      resetFilters();
    });
    for (const tab of tabs) tab.addEventListener('click', () => {
      mode = tab.dataset.mode;
      for (const item of tabs) item.setAttribute('aria-pressed', String(item === tab));
      resetFilters();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && mode === 'study' && !revealed) render();
    });
    render();
  } catch (error) {
    console.error(error);
    setStatus('The card data could not be loaded.');
    view.replaceChildren(element('p', 'Open the site through a web server and check that the data folder is next to index.html.'));
  } finally {
    view.setAttribute('aria-busy', 'false');
  }
}
start();
