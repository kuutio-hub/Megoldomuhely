export const levels = ['Alap', 'Közepes', 'Kihívás', 'Profi'];
export const topics = {
  fractions: 'Törtek és műveleti sorrend',
  numbers: 'Oszthatóság és számelmélet',
  powers: 'Hatványok és előjelek',
  statistics: 'Átlag, medián és módusz',
  proportion: 'Törtrész és százalék',
  equations: 'Egyenlet és műveleti szabály',
  geometry: 'Geometriai alapfogalmak'
};

const int = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = values => values[int(0, values.length - 1)];
export function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = int(0, i);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : Math.abs(a);
}

function fraction(n, d) {
  const divisor = gcd(n, d);
  return d === divisor ? String(n / divisor) : `${n / divisor}/${d / divisor}`;
}

const format = value => String(Math.round(value * 1e8) / 1e8).replace('.', ',');
const sign = value => value < 0 ? `(${value})` : String(value);
const paren = value => String(value).startsWith('-') || String(value).includes('/') ? `(${value})` : value;

function exercise(prompt, value, hint, solution, mistakes, display = format(value)) {
  return {prompt, value, display, hint, solution, mistakes};
}

const families = {
  fractions(level) {
    const k = level > 1 ? pick([2, 3]) : 2;
    const d = pick(k === 3 ? [6, 9, 12, 15, 18, 21, 24] : [6, 8, 10, 12, 14, 16, 18, 20]);
    const a = int(Math.ceil(d / 3), d - 1);
    const b = int(1, Math.floor(d / 3));
    const op = pick([1, -1]);
    const operator = op < 0 ? '−' : '+';
    const offset = level > 2 ? int(1, 3) : 0;
    const targets = offset ? [offset * d, -offset * d] : [0];
    const shift = pick(targets);
    const n = a + op * b * k + shift;
    const left = `${a}/${d}`;
    const right = `${b}/${d / k}`;
    const expression = `${left} ${operator} ${right}${shift ? ` ${shift > 0 ? '+' : '−'} ${offset}` : ''}`;
    const reverse = level === 4 && int(0, 1);
    if (reverse) {
      return exercise(`Mennyi x, ha x ${operator} ${right}${shift ? ` ${shift > 0 ? '+' : '−'} ${offset}` : ''} = ${fraction(n, d)}?`,
        a / d, 'Végezd el az ismert tagokon a fordított műveleteket.',
        `A jobb oldalból visszavonjuk az egész tagot és a törttel végzett műveletet. Így x = ${fraction(a, d)}.`,
        [n + op * b * k - shift, a + op * b * (k - 1), a + op * (k - 1)].map(w => fraction(w, d)), fraction(a, d));
    }
    return exercise(`Számítsd ki: ${expression}.`, n / d, `Írd a törteket ${d} nevezővel.`,
      `${right} = ${b * k}/${d}. Az egész tagot is ilyen nevezővel írva a számláló ${n}, az eredmény ${fraction(n, d)}.`,
      [a + op * b + shift, a - op * b * k + shift, n + op * (k - 1), n - op * (k - 1)].map(w => fraction(w, d)), fraction(n, d));
  },
  numbers(level) {
    if (int(0, 1)) {
      const common = int(2, 9);
      const [a, b] = pick([[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [5, 7]]);
      const first = common * a;
      const second = common * b;
      const useLcm = level > 1 && int(0, 1);
      const lcm = common * a * b;
      if (level > 2 && int(0, 1)) {
        const boundary = lcm * int(2, 5) + int(1, lcm - 1);
        const value = lcm * (Math.floor(boundary / lcm) + 1);
        return exercise(`Mi a legkisebb ${boundary}-nál nagyobb egész szám, amely ${first} és ${second} többszöröse is?`, value,
          'Előbb keresd meg a legkisebb közös többszöröst, aztán lépj tovább a határig.',
          `A legkisebb közös többszörös ${lcm}. Ennek az első, ${boundary}-nál nagyobb többszöröse ${value}.`,
          [value - lcm, value + lcm, Math.ceil(boundary / first) * first, Math.ceil(boundary / second) * second].map(String));
      }
      return exercise(`Mennyi ${first} és ${second} ${useLcm ? 'legkisebb közös többszöröse' : 'legnagyobb közös osztója'}?`,
        useLcm ? lcm : common, useLcm ? 'Olyan számot keress, amely mindkettővel osztható.' : 'Olyan számot keress, amely mindkét adott szám osztója.',
        `${first} = ${common} · ${a} és ${second} = ${common} · ${b}. A ${a} és a ${b} közös osztója csak az 1, így ${useLcm ? `a legkisebb közös többszörös ${lcm}` : `a legnagyobb közös osztó ${common}`}.`,
        (useLcm ? [lcm * 2, lcm - first, lcm - second, first + second] : [b, a, common + 1, common - 1, Math.abs(second - first)]).map(String));
    }
    const step = pick(level < 3 ? [3, 4, 5, 6, 8, 9] : [6, 7, 8, 9, 12, 15]);
    const first = int(3, 18) * step;
    const last = first + int(4, level === 4 ? 25 : 12) * step;
    const low = first - int(0, step - 1);
    const high = last + int(0, step - 1);
    const strict = level > 1 && int(0, 1);
    const start = strict && low === first ? first + step : first;
    const end = strict && high === last ? last - step : last;
    const count = (end - start) / step + 1;
    return exercise(`Hány többszöröse van a(z) ${step} számnak ${low} és ${high} között? A határszámokat ${strict ? 'hagyd ki' : 'is vedd figyelembe'}.`,
      count, 'Keresd meg az első és az utolsó megfelelő többszöröst.',
      `Az első ${start}, az utolsó ${end}. Közöttük ${(end - start) / step} darab ${step} nagyságú lépés van, így ${count} számot kapunk.`,
      [count - 1, count + 1, count + 2, count - 2].map(String));
  },
  powers(level) {
    const base = int(2, level === 1 ? 10 : 19);
    const a = int(2, 8);
    const b = int(2, 8);
    if (level === 1) {
      const exponent = pick([2, 3]);
      const grouped = int(0, 1);
      const power = grouped ? (-base) ** exponent : -(base ** exponent);
      const c = int(2, 50);
      const direction = pick([-1, 1]);
      const value = power + direction * c;
      return exercise(`Mennyi ${grouped ? `(−${base})` : `−${base}`}^${exponent} ${direction > 0 ? '+' : '−'} ${c}?`, value,
        grouped ? 'A zárójel miatt az előjel is a hatvány alapjához tartozik.' : 'A hatványozás megelőzi az előjelváltást.',
        `A hatványos tag ${power}. Ebből ${direction > 0 ? 'hozzáadással' : 'kivonással'} ${value} adódik.`,
        [power - direction * c, -power + direction * c, power + direction * (c - 1), power + direction * (c + 1)].map(String));
    }
    const divide = level > 2;
    const c = divide ? int(1, a) : 0;
    const target = a + b - c;
    const left = `${base}^${a} · ${base}^${b}${divide ? ` : ${base}^${c}` : ''}`;
    const reverse = level === 4 && int(0, 1);
    return exercise(reverse
      ? `Melyik x-re igaz: ${base}^${a} · ${base}^x : ${base}^${c} = ${base}^${target}?`
      : `Mennyi x, ha ${left} = ${base}^x?`, reverse ? b : target,
    'Azonos alapnál a szorzás összeadja, az osztás kivonja a kitevőket.',
    `A kitevők egyenlete ${a} + ${reverse ? 'x' : b}${divide ? ` − ${c}` : ''} = ${target}. Ebből x = ${reverse ? b : target}.`,
    (reverse ? [target - a, target - a - c, target - c, b + 1] : [a * b - c, a + b + c, target - 1, target + 1]).map(String));
  },
  statistics(level) {
    const center = int(7, 21);
    const count = level < 3 ? 5 : pick([6, 7]);
    const sorted = [center - 4, center - 2, center - 2, center, center + 1, center + 4, center + int(6, 10)].slice(0, count);
    const sum = sorted.reduce((total, x) => total + x, 0);
    const average = sum / count;
    const mid = Math.floor(count / 2);
    const median = count % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    const list = shuffle(sorted);
    const mode = center - 2;
    if (level === 4 && int(0, 1)) {
      const missing = list.pop();
      const rest = sum - missing;
      return exercise(`Az adatok átlaga pontosan ${fraction(sum, count)}. Az ismert adatok: ${list.join(', ')}. Mi a hiányzó adat?`,
        missing, 'Számítsd ki az eredeti adatsor összegét az átlagból és a darabszámból.',
        `Az összeg ${sum}, az ismert adatok összege ${rest}. A különbség ${missing}.`,
        [missing - 1, missing + 1, missing - 2, missing + 2, mode, median].map(format));
    }
    const kind = pick(['mediánja', 'módusza', 'átlaga']);
    const value = kind === 'mediánja' ? median : kind === 'módusza' ? mode : average;
    const display = kind === 'átlaga' ? fraction(sum, count) : format(value);
    return exercise(`Mennyi a következő adatok ${kind}? ${list.join(', ')}.`, value,
      'Döntsd el, hogy középértéket, leggyakoribb értéket vagy számtani átlagot keresel.',
      `Rendezve: ${sorted.join(', ')}. A medián ${format(median)}, a módusz ${mode}, az átlag ${sum}/${count} = ${fraction(sum, count)}. A kérdezett érték: ${display}.`,
      [format(median), String(mode), fraction(sum, count), format(sorted[mid]), format((sorted[mid] + sorted[mid + 1]) / 2), format(list[mid])], display);
  },
  proportion(level) {
    const rate = pick(level === 1 ? [20, 25, 50, 75] : [12, 15, 20, 24, 35, 40, 60, 75]);
    const whole = int(3, 30) * (100 / gcd(rate, 100));
    const part = whole * rate / 100;
    if (level === 4) {
      const next = pick([20, 25, 40, 50]);
      const result = (whole - part) * next / 100;
      return exercise(`Egy mennyiségből elvették a ${rate}%-át. Mennyi a maradék ${next}%-a, ha az eredeti érték ${whole}?`,
        result, 'A második százalék alapja az első lépés utáni maradék.',
        `Az első csökkenés ${part}, így ${whole - part} marad. Ennek ${next}%-a ${format(result)}.`,
        [whole * next / 100, part * next / 100, (whole - part) * (100 - next) / 100].map(format));
    }
    const reverse = level >= 2 && int(0, 1);
    const remainder = level === 3 && int(0, 1);
    const actual = remainder ? whole - part : part;
    return exercise(reverse
      ? `Melyik szám ${remainder ? 100 - rate : rate}%-a ${actual}?`
      : `Mennyi marad ${whole}-ból, ha a ${rate}%-át elvesszük?`, reverse ? whole : whole - part,
    reverse ? 'A százalékot írd törtként, és keresd vissza az egészet.' : 'Előbb az elvett részt számold ki.',
    reverse ? `${actual} az egész ${remainder ? 100 - rate : rate}%-a, így az egész ${whole}.`
      : `${whole} · ${rate}/100 = ${part}. A maradék ${whole} − ${part} = ${whole - part}.`,
    (reverse ? [whole - actual, actual / (1 - (remainder ? 100 - rate : rate) / 100), whole + actual, whole - 1] : [part, whole - rate, whole + part, whole - part - 1]).map(format));
  },
  equations(level) {
    const x = int(level > 1 ? -9 : 2, 14);
    const k = int(2, 6);
    const b = int(2, 12);
    const plus = pick([true, false]);
    const shift = plus ? b : -b;
    const operator = plus ? '+' : '−';
    const left = level > 2 ? `${k} · (x ${operator} ${b})` : `${k} · x ${operator} ${b}`;
    const value = level > 2 ? k * (x + shift) : k * x + shift;
    const forward = level < 3 && int(0, 1);
    if (level > 1 && int(0, 2) === 0) {
      const gap = int(2, 8);
      const step = pick([2, 3, 4]);
      const start = level >= 3 ? pick([x, -Math.abs(x)]) : x;
      const middle = start + gap;
      const end = middle * step;
      const missing = level === 4 ? start : middle;
      return {...exercise(level === 4
        ? `Egy nyilas műveletsorban az első lépés +${gap}, a második ×${step}. A végeredmény ${end}. Mi a kezdőszám?`
        : `Egy nyilas műveletsorban az első lépés +${gap}, a második ×${step}. A kezdőszám ${start}. Mi a köztes eredmény?`,
      missing, level === 4 ? 'Jobbról balra haladva fordítsd meg a műveleteket.' : 'A köztes értékhez csak az első nyilat használd.',
      `${sign(start)} + ${gap} = ${middle}, majd ${sign(middle)} · ${step} = ${end}. A keresett érték ${missing}.`,
      (level === 4 ? [middle, middle + gap, (end - gap) / step, end / (step + gap)]
        : [start - gap, end, start * step + gap, start * step]).map(format)),
        diagram: [level === 4 ? '?' : start, `+${gap}`, level === 4 ? '…' : '?', `×${step}`, level === 4 ? end : '…']};
    }
    if (level === 4) {
      const second = int(1, k - 1);
      const right = value - second * x;
      return exercise(`Mennyi x, ha ${left} = ${second} · x ${right < 0 ? '−' : '+'} ${Math.abs(right)}?`, x,
        'Bontsd fel a zárójelet, majd gyűjtsd egy oldalra az x-es tagokat.',
        `A zárójel felbontása és a rendezés után ${k - second} · x = ${right - k * shift}. Így x = ${x}.`,
        [right / (k - second), (right + k * shift) / (k - second), (right - k * shift) / k, x - shift].map(format));
    }
    return exercise(forward ? `Mennyi ${left}, ha x = ${x}?` : `Mennyi x, ha ${left} = ${value}?`, forward ? value : x,
      forward ? 'Helyettesítsd be x értékét, és figyelj a műveleti sorrendre.' : 'Fordított sorrendben vond vissza a műveleteket.',
      forward ? `${k} · ${sign(x)} ${operator} ${b} = ${value}.`
        : level > 2 ? `Először ${k}-val osztunk: x ${operator} ${b} = ${value / k}. Innen x = ${x}.`
          : `Az ismert tag átvitele után ${k} · x = ${value - shift}, tehát x = ${x}.`,
      (forward ? [k * (x + shift), k * x - shift, x + shift, value + 1] : [(value + shift) / k, value / k, x + shift, x - shift]).map(format));
  },
  geometry(level) {
    const a = int(3, 20);
    const b = a + int(1, 8);
    if (level < 3) {
      const perimeter = 2 * (a + b);
      const value = level === 1 ? perimeter : a;
      return exercise(level === 1 ? `Mennyi a ${a} cm és ${b} cm oldalú téglalap kerülete centiméterben?`
        : `Egy téglalap kerülete ${perimeter} cm, egyik oldala ${b} cm. Hány centiméter a másik oldal?`, value,
      'Mindkét oldalméret kétszer szerepel a kerületben.',
      `A félkerület ${a + b} cm, az oldalak összege. ${level === 1 ? `Ezt duplázva ${perimeter} cm.` : `Ebből ${b} cm-t levonva ${a} cm.`}`,
      (level === 1 ? [a + b, a * 2 + b, b * 2 + a, (a + b + 1) * 2] : [a + b, 2 * a, b, a - 1]).map(String));
    }
    if (int(0, 1)) {
      const first = int(24, 85);
      const second = int(25, 85);
      const last = 180 - first - second;
      const outside = level === 4 && int(0, 1);
      return exercise(`Egy háromszög két belső szöge ${first}° és ${second}°. Hány fok a harmadik csúcsnál a${outside ? ' belső szög melletti külső' : ' belső'} szög?`,
        outside ? 180 - last : last, outside ? 'A belső és a mellette fekvő külső szög összege 180°.' : 'A három belső szög összege 180°.',
        `A harmadik belső szög 180° − ${first}° − ${second}° = ${last}°.${outside ? ` A mellette fekvő külső szög ${180 - last}°.` : ''}`,
        (outside ? [last, 180 - first, 180 - second, first + second - 2] : [first + second, 180 - first, 180 - second, last + 2]).map(String));
    }
    const top = 20 + 2 * int(1, 65);
    const bottom = (180 - top) / 2;
    const reverse = level === 4 && int(0, 1);
    return exercise(reverse ? `Egy egyenlő szárú háromszög egyik alapon fekvő szöge ${bottom}°. Hány fok a szárak közti szög?`
      : `Egy egyenlő szárú háromszög szárai ${top}°-os szöget zárnak be. Hány fok egy alapon fekvő szög?`,
    reverse ? top : bottom, 'A két alapon fekvő szög egyenlő, a három szög összege 180°.',
    `${top} + 2 · ${bottom} = 180, ezért a keresett szög ${reverse ? top : bottom}°.`,
    (reverse ? [180 - bottom, bottom, 90 - bottom, top + 2, top - 2] : [180 - top, 90 - top, top, bottom + 2, bottom - 2]).filter(x => x > 0).map(String));
  }
};

function raw(topic, level, used) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const item = families[topic](level);
    if (!item || used.has(item.prompt)) continue;
    return {...item, topic};
  }
  return null;
}

export function numberValue(input) {
  const parts = input.trim().replaceAll('−', '-').replaceAll(',', '.').split('/');
  if (parts.length > 2 || parts.some(part => !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(part.trim()))) return NaN;
  return Number(parts[0]) / (parts.length === 2 ? Number(parts[1]) : 1);
}

const sameValue = (a, b) => Number.isFinite(a) && Math.abs(a - b) < 1e-10;
function wrongValues(item) {
  const choices = [];
  for (const text of item.mistakes) {
    const value = numberValue(text);
    if (!Number.isFinite(value) || sameValue(value, item.value)
      || choices.some(choice => sameValue(choice.value, value))) continue;
    choices.push({text, value});
  }
  return choices.sort((a, b) => Math.abs(a.value - item.value) - Math.abs(b.value - item.value))
    .map(choice => choice.text);
}

function statement(item, value) {
  return `${item.prompt} A javasolt eredmény: ${value}.`;
}

function makePart(topic, level, mode, used) {
  if (mode === 'exclude') {
    // Each statement has its own generated question, solution and decision.
    const statements = [];
    for (let i = 0; i < 4; i++) {
      let item, wrong;
      for (let attempt = 0; attempt < 20; attempt++) {
        item = raw(topic, level, used);
        if (!item) break;
        const plausible = wrongValues(item);
        wrong = plausible.length ? pick(plausible.slice(0, 2)) : undefined;
        if (i || wrong !== undefined) break;
        used.add(item.prompt);
      }
      if (!item || (!i && wrong === undefined)) return null;
      used.add(item.prompt);
      statements.push({text: statement(item, i ? item.display : wrong), correct: !i, solution: item.solution});
    }
    const options = shuffle(statements);
    return {topic, mode, prompt: 'Melyik javasolt eredmény hibás?', options,
      hint: 'Számítsd ki a javasolt eredményeket külön-külön, majd ellenőrizd az állításokat.',
      display: options.find(option => option.correct).text, solution: options.find(option => option.correct).solution};
  }
  for (let attempt = 0; attempt < 25; attempt++) {
    const item = raw(topic, level, used);
    if (!item) break;
    used.add(item.prompt);
    if (mode === 'input') return {...item, mode};
    const values = wrongValues(item);
    if (values.length < 2) continue;
    const limit = Math.max(2, Math.abs(item.value) * .45);
    const close = values.filter(text => Math.abs(numberValue(text) - item.value) <= limit);
    const distractors = close.length >= 2 ? close.slice(0, 3) : values.slice(0, 2);
    const options = shuffle([{text: item.display, correct: true}, ...distractors.map(text => ({text, correct: false}))]);
    return {...item, mode, options};
  }
  return null;
}

function digitsPart(level, used) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const prefix = int(12, 997);
    const suffix = level > 2 ? String(int(10, 99)) : '';
    const modulus = pick(level > 2 ? [4, 6, 9, 12] : [3, 4]);
    const pattern = `${prefix}□${suffix}`;
    const prompt = `Jelöld meg az összes számjegyet, amellyel ${pattern} osztható ${modulus}-cal!`.replace('-cal', ({3:'-mal',4:'-gyel',6:'-tal',9:'-cel',12:'-vel'})[modulus]);
    if (used.has(prompt)) continue;
    const entries = Array.from({length: 10}, (_, digit) => ({
      text: String(digit), correct: Number(`${prefix}${digit}${suffix}`) % modulus === 0
    }));
    const right = entries.filter(entry => entry.correct);
    if (right.length < 2 || right.length > 5) continue;
    used.add(prompt);
    const display = right.map(entry => entry.text).join(', ');
    return {topic: 'numbers', mode: 'multi', prompt, options: entries, display,
      hint: 'Vedd sorra a számjegyeket, és alkalmazd az oszthatósági szabályt.',
      solution: `A megfelelő számok: ${right.map(entry => `${prefix}${entry.text}${suffix}`).join(', ')}. A beírható számjegyek: ${display}.`};
  }
  return null;
}

function chain(parts, level, used) {
  const [a, b] = parts.filter(item => item.mode === 'input' || item.mode === 'choice');
  if (!a || !b) return null;
  const first = String.fromCharCode(65 + parts.indexOf(a));
  const second = String.fromCharCode(65 + parts.indexOf(b));
  const scale = level > 2 ? pick([2, 3, 4]) : 1;
  const operator = pick([1, -1]);
  const value = a.value + operator * scale * b.value;
  const expression = `${first} ${operator === 1 ? '+' : '−'} ${scale > 1 ? `${scale} · ` : ''}${second}`;
  // Compute an exact display from the small rational answers.
  function rational(value) {
    for (let denominator = 1; denominator <= 10000; denominator++) {
      if (Math.abs(value * denominator - Math.round(value * denominator)) < 1e-8) {
        return fraction(Math.round(value * denominator), denominator);
      }
    }
    return format(value);
  }
  const display = rational(value);
  const prompt = `Használd a(z) ${first}. és ${second}. rész eredményét. Számítsd ki: ${expression}.`;
  const key = `${prompt} ${a.display} ${b.display}`;
  if (used.has(key)) return null;
  used.add(key);
  return {topic: 'equations', mode: 'input', prompt, value, display,
    references: [parts.indexOf(a), parts.indexOf(b)],
    hint: 'Írd a betűk helyére a kiszámított értékeket, majd kövesd a műveleti sorrendet.',
    solution: `${paren(a.display)} ${operator === 1 ? '+' : '−'} ${scale > 1 ? `${scale} · ` : ''}${paren(b.display)} = ${display}.`};
}

export function buildBlocks(selected, level, count, used = new Set()) {
  const blocks = [];
  for (let i = 0; i < count; i++) {
    const queue = shuffle(selected);
    const topic = index => queue[index % queue.length];
    const parts = [
      makePart(topic(0), level, 'choice', used),
      makePart(topic(1), level, 'input', used),
      makePart(topic(2), level, 'exclude', used)
    ];
    if (parts.some(part => !part)) throw new RangeError('Elfogytak az új feladatváltozatok.');
    const last = selected.length > 1 && i % 3 === 0 ? chain(parts, level, used)
      : selected.includes('numbers') && i % 3 === 1 ? digitsPart(level, used) : null;
    parts.push(last ?? makePart(topic(3), level, 'input', used));
    if (parts.some(part => !part)) throw new RangeError('Elfogytak az új feladatváltozatok.');
    blocks.push(parts);
  }
  return blocks;
}

export function checkAnswer(item, answers) {
  if (item.mode === 'input') return sameValue(numberValue(answers[0] ?? ''), item.value);
  const selected = answers.map(Number);
  return item.options.every((option, i) => option.correct === selected.includes(i));
}
