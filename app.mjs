import {buildBlocks, checkAnswer, levels, topics} from './tasks.mjs';

const main = document.querySelector('main');
const routes = ['gyakorlas', 'visszagyakorlas', 'nyomtatas'];
const topicIds = Object.keys(topics);
const storageKey = 'megoldomuhely.v1';
const defaults = {level: 1, count: 4, selected: topicIds};
const settings = Object.fromEntries(routes.map(route => [route, {...defaults}]));
let history = readHistory();
let route;
let session;
let worksheet;

function readHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey)) ?? {};
    return {
      recent: Array.isArray(data.recent) ? data.recent.filter(item => typeof item === 'string') : [],
      mistakes: Object.fromEntries(topicIds.map(topic =>
        [topic, Math.max(0, Number(data.mistakes?.[topic]) || 0)]))
    };
  } catch {
    return {recent: [], mistakes: Object.fromEntries(topicIds.map(topic => [topic, 0]))};
  }
}

function saveHistory() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(history));
  } catch {
    // The current session also works when browser storage is unavailable.
  }
}

const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);
const letter = index => String.fromCharCode(65 + index);
const heading = title => `<header class="page-heading"><h1>${title}</h1></header>`;
const button = (label, action, primary = false) =>
  `<button type="button" class="button${primary ? ' primary' : ''}" data-action="${action}">${label}</button>`;

function levelPicker(value) {
  return `<fieldset><legend>Nehézség</legend><div class="levels">` +
    levels.map((label, index) => `<label class="tile"><input type="radio" name="level"
      value="${index + 1}" ${index + 1 === value ? 'checked' : ''}> ${label}</label>`).join('') + '</div></fieldset>';
}

function focusMain() {
  main.focus({preventScroll: true});
  window.scrollTo(0, 0);
}

function searchTopics() {
  return topicIds.filter(id => history.mistakes[id] > 0)
    .sort((a, b) => history.mistakes[b] - history.mistakes[a])
    .slice(0, 4);
}

function showSettings() {
  const config = settings[route];
  const print = route === 'nyomtatas';
  const review = route === 'visszagyakorlas';
  const reviewTopics = searchTopics();
  main.innerHTML = heading(print ? 'Feladatsor nyomtatása' : review ? 'Visszagyakorlás' : 'Gyakorlás') +
    (review && !reviewTopics.length
      ? `<div class="panel"><p>A gyakorlás során elhibázott témák itt jelennek meg.</p>
        <a class="button primary" href="#gyakorlas">Gyakorlás</a></div>`
      : `<form class="panel settings" id="settings">
        <fieldset><legend>${review ? 'Gyakorlandó témák' : 'Témakörök'}</legend>
        ${review ? `<ul class="review-list">${reviewTopics.map(id => `<li>${topics[id]}</li>`).join('')}</ul>`
        : `<label class="all-topics"><input type="checkbox" name="all"
          ${config.selected.length === topicIds.length ? 'checked' : ''}> Minden témakör</label>
          <div class="topics">${topicIds.map(id => `<label class="tile"><input type="checkbox" name="topic" value="${id}"
            ${config.selected.includes(id) ? 'checked' : ''}> ${topics[id]}</label>`).join('')}</div>`}</fieldset>
        ${levelPicker(config.level)}
        ${print ? `<label class="count">Feladatblokkok száma<input type="number" name="count" min="1" max="12"
          value="${config.count}" required></label>` : ''}
        <p class="error" role="alert"></p>
        <button type="submit" class="button primary">${print ? 'Előnézet készítése' : 'Gyakorlás indítása'}</button>
      </form>`);
}

function generate(selected, level, count) {
  for (const limit of [360, 180, 90, 0]) {
    const previous = limit ? history.recent.slice(-limit) : [];
    const used = new Set(previous);
    try {
      const blocks = buildBlocks(selected, level, count, used);
      const fresh = new Set([...used].slice(previous.length));
      history.recent = [...history.recent.filter(prompt => !fresh.has(prompt)), ...fresh].slice(-360);
      saveHistory();
      return blocks;
    } catch (error) {
      if (!(error instanceof RangeError) || limit === 0) throw error;
    }
  }
}

function answerFields(item) {
  const diagram = diagramMarkup(item);
  const confirm = '<button type="button" class="button" data-action="answer">Ellenőrzés</button>';
  if (item.mode === 'input') {
    return diagram + `<div class="answer-entry"><label class="answer-input"><span>Válasz</span><input type="text"
      inputmode="text" autocomplete="off" spellcheck="false"></label>${confirm}</div>`;
  }
  if (item.mode === 'multi') {
    return `<div class="answers digits">${item.options.map((option, i) =>
      `<label class="answer"><input type="checkbox" value="${i}"> ${escape(option.text)}</label>`)
      .join('')}</div>` + confirm;
  }
  return diagram + `<div class="answers">${item.options.map((option, i) =>
    `<button type="button" class="answer" data-option="${i}">${escape(option.text)}</button>`).join('')}</div>`;
}

function diagramMarkup(item) {
  if (!item.diagram) return '';
  return `<div class="operation-chain" aria-hidden="true">${item.diagram.map((value, i) =>
    i % 2 ? `<span>${escape(value)} →</span>` : `<b>${escape(value)}</b>`).join('')}</div>`;
}

function showBlock() {
  const block = session.blocks[session.index];
  const index = session.partIndex;
  const item = block[index];
  const position = session.blocks.slice(0, session.index).reduce((sum, group) => sum + group.length, 0) + index + 1;
  const total = session.blocks.reduce((sum, group) => sum + group.length, 0);
  const title = route === 'visszagyakorlas' ? 'Visszagyakorlás' : 'Gyakorlás';
  const given = item.references?.map(reference =>
    `${letter(reference)} = ${escape(block[reference].display)}`).join(' · ');
  main.innerHTML = heading(title) +
    `<section class="panel question"><div class="question-top"><span>${levels[session.level - 1]}</span>
      <span>${position}. kérdés / ${total}</span></div>
      <progress aria-label="Haladás" max="${total}" value="${position - 1}"></progress>
      <fieldset class="part" data-part="${index}">
        <legend><span class="part-letter">${letter(index)}</span> ${escape(item.prompt)}</legend>
        ${given ? `<p class="given-values">${given}</p>` : ''}
        <div class="part-controls">${answerFields(item)}
          <details class="hint"><summary>Tipp</summary><p>${escape(item.hint)}</p></details>
        </div>
        <div class="part-feedback" aria-live="polite"></div>
      </fieldset>
      <div class="actions">
        <div class="next-block" hidden>${button(position < total ? 'Következő kérdés' : 'Eredmény', 'next', true)}</div>
        ${button('Vissza a beállításokhoz', 'settings')}
      </div>
    </section>`;
  focusMain();
}

function results(item, entry) {
  const label = entry.correct ? 'Helyes' : 'Hibás';
  const picked = item.mode === 'input' ? entry.answers[0] :
    entry.answers.map(value => item.options[Number(value)]?.text).filter(Boolean).join(' · ');
  const solutions = item.mode === 'exclude'
    ? `<details><summary>Az összes állítás ellenőrzése</summary><ol>${item.options.map(option => `<li>
      ${escape(option.text)} <strong>${option.correct ? 'Hibás.' : 'Helyes.'}</strong> ${escape(option.solution)}</li>`).join('')}</ol></details>`
    : '';
  return `<div class="feedback ${entry.correct ? 'success' : 'incorrect'}">
    <p><strong>${label}</strong> · ${entry.correct ? 1 : 0} / 1 pont</p>
    ${picked ? `<p>A válaszod: ${escape(picked)}</p>` : ''}
    <p><strong>${item.mode === 'exclude' ? 'A hibás állítás' : 'A helyes válasz'}:</strong> ${escape(item.display)}</p>
    <p>${escape(item.solution)}</p>${solutions}</div>`;
}

function showResult() {
  const total = session.blocks.reduce((sum, block) => sum + block.length, 0);
  main.innerHTML = heading('Eredmény') + `<section class="panel result">
    <p class="score"><strong>${session.score} / ${total}</strong> pont</p>
    <div class="actions">${button('Új feladatsor', 'regenerate', true)}
      ${button('Vissza a beállításokhoz', 'settings')}
      ${searchTopics().length && route !== 'visszagyakorlas' ? '<a class="button" href="#visszagyakorlas">Visszagyakorlás</a>' : ''}</div>
    <p class="error" role="alert"></p></section>`;
  focusMain();
}

function printPart(item, index) {
  return `<div class="paper-part"><p><strong>${letter(index)}.</strong> ${escape(item.prompt)}</p>
    ${diagramMarkup(item)}
    ${item.options ? `<ol class="paper-options ${item.mode === 'exclude' ? 'paper-statements' : ''}" type="a">${item.options.map(option =>
      `<li>${escape(option.text)}</li>`).join('')}</ol>` : '<div class="writing-line"></div>'}</div>`;
}

function showWorksheet() {
  main.innerHTML = `<div class="screen-only">${heading('Feladatsor nyomtatása')}<div class="actions paper-actions">
    ${button('Nyomtatás / mentés PDF-be', 'print', true)} ${button('Új feladatsor', 'regenerate')}
    ${button('Vissza a beállításokhoz', 'settings')}</div>
    <label class="all-topics"><input type="checkbox" id="print-key" ${worksheet.key ? 'checked' : ''}> Megoldókulcs nyomtatása</label>
    <p class="error" role="alert"></p></div>
    <article class="panel worksheet ${worksheet.key ? 'include-key' : ''}">
      <h2>Megoldóműhely</h2>
      <p class="print-info">Név: ___________________________ &nbsp; Dátum: ______________</p>
      ${worksheet.blocks.map((block, i) => `<section class="paper-block"><h3>${i + 1}. blokk</h3>
        ${block.map(printPart).join('')}</section>`).join('')}
      <section class="answer-key"><h2>Megoldókulcs</h2>
        ${worksheet.blocks.map((block, i) => `<section class="paper-block"><h3>${i + 1}. blokk</h3>
          ${block.map((item, j) => `<p class="paper-part"><strong>${letter(j)}.</strong> ${escape(item.display)} · ${escape(item.solution)}</p>`).join('')}</section>`).join('')}
      </section>
    </article>`;
  focusMain();
}

function start() {
  const config = settings[route];
  const selected = route === 'visszagyakorlas' ? searchTopics() : config.selected;
  if (!selected.length) {
    if (route === 'visszagyakorlas') showSettings();
    else main.querySelector('.error').textContent = 'Válassz legalább egy témakört!';
    return;
  }
  try {
    if (route === 'nyomtatas') {
      worksheet = {blocks: generate(selected, config.level, config.count), key: worksheet?.key ?? true};
      showWorksheet();
    } else {
      const blockCount = route === 'visszagyakorlas' ? 6 : 10;
      session = {blocks: generate(selected, config.level, blockCount), index: 0, partIndex: 0, level: config.level, score: 0, answered: false};
      showBlock();
    }
  } catch (error) {
    if (!main.querySelector('.error')) showSettings();
    const alert = main.querySelector('.error');
    if (alert) alert.textContent = 'Most nem készült új feladatsor. Próbálj több témakört vagy másik nehézséget!';
    console.error(error);
  }
}

main.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  if (form.id === 'settings') {
    const level = Number(data.get('level'));
    const count = Number(data.get('count') ?? 4);
    if (!Number.isInteger(level) || !levels[level - 1] || !Number.isInteger(count) || count < 1 || count > 12) return;
    settings[route] = {level, count, selected: data.getAll('topic')};
    start();
  }
});

function submitPart(fieldset, optionButton) {
  if (!session || !fieldset || session.answered) return;
  const index = Number(fieldset.dataset.part);
  const block = session.blocks[session.index];
  const item = block[index];
  const input = fieldset.querySelector('input[type="text"]');
  const answers = optionButton ? [optionButton.dataset.option]
    : input ? [input.value.trim()].filter(Boolean)
      : [...fieldset.querySelectorAll('input:checked')].map(box => box.value);
  const feedback = fieldset.querySelector('.part-feedback');
  if (!answers.length) {
    feedback.textContent = input ? 'Írd be a válaszodat!' : 'Jelölj meg legalább egy választ!';
    (input ?? fieldset.querySelector('input')).focus();
    return;
  }

  const correct = checkAnswer(item, answers);
  const entry = {answers, correct};
  session.answered = true;
  if (correct) {
    session.score++;
    if (route === 'visszagyakorlas') history.mistakes[item.topic] = Math.max(0, history.mistakes[item.topic] - 1);
  } else {
    history.mistakes[item.topic]++;
  }
  saveHistory();

  const controls = fieldset.querySelector('.part-controls');
  if (optionButton) {
    controls.querySelectorAll('[data-option]').forEach((option, i) => {
      option.disabled = true;
      if (item.options[i].correct) option.classList.add('right');
      else if (option === optionButton) option.classList.add('wrong');
    });
    controls.querySelector('.hint').hidden = true;
  } else {
    controls.hidden = true;
  }
  feedback.innerHTML = results(item, entry);
  feedback.tabIndex = -1;
  feedback.focus({preventScroll: true});

  main.querySelector('progress').value++;
  main.querySelector('.next-block').hidden = false;
}

main.addEventListener('keydown', event => {
  const input = event.target;
  if (event.key !== 'Enter' || event.isComposing || !input.matches('.part input[type="text"]')) return;
  event.preventDefault();
  submitPart(input.closest('.part'));
});

main.addEventListener('change', event => {
  const input = event.target;
  if (input.id === 'print-key') {
    worksheet.key = input.checked;
    main.querySelector('.worksheet').classList.toggle('include-key', input.checked);
  }
  if (input.name === 'all' || input.name === 'topic') {
    const all = input.form.elements.all;
    const boxes = [...input.form.querySelectorAll('[name="topic"]')];
    if (input === all) boxes.forEach(box => { box.checked = all.checked; });
    else all.checked = boxes.every(box => box.checked);
  }
});

main.addEventListener('click', event => {
  const pressed = event.target.closest('button');
  const action = pressed?.dataset.action;
  if (pressed?.dataset.option !== undefined || action === 'answer') {
    submitPart(pressed.closest('.part'), action === 'answer' ? null : pressed);
    return;
  }
  if (action === 'settings') {
    session = null;
    worksheet = null;
    showSettings();
    focusMain();
  }
  if (action === 'regenerate') start();
  if (action === 'print') window.print();
  if (action === 'next' && session?.answered) {
    session.partIndex++;
    session.answered = false;
    if (session.partIndex === session.blocks[session.index].length) {
      session.index++;
      session.partIndex = 0;
    }
    if (session.index < session.blocks.length) showBlock();
    else showResult();
  }
});

function navigate() {
  const view = location.hash.slice(1);
  route = routes.includes(view) ? view : 'gyakorlas';
  session = null;
  worksheet = null;
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === `#${route}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  showSettings();
  focusMain();
}

document.querySelector('.brand').addEventListener('click', event => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.history.replaceState(window.history.state, '', event.currentTarget.hash);
  window.location.reload();
});

window.addEventListener('hashchange', navigate);
navigate();
