const limits = { rows: 500, features: 100, values: 20_000, text: 200_000 };
const separators = [',', '\t', ';'] as const;

export type ColumnMode = 'auto' | 'number' | 'date' | 'category' | 'ignore';
export type MissingPolicy = 'reject' | 'impute';

function detectDelimiter(text: string) {
  const counts = new Map(separators.map((value) => [value, 0]));
  let inQuotes = false;
  for (const character of text) {
    if (character === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (character === '\n' || character === '\r') break;
      if (character === ',' || character === '\t' || character === ';') {
        counts.set(character, (counts.get(character) ?? 0) + 1);
      }
    }
  }
  const ranked = [...counts].sort((left, right) => right[1] - left[1]);
  return ranked[0][1] ? ranked[0][0] : undefined;
}

export function readObservations(text: string, delimitedOnly = false): string[][] {
  const source = text.replace(/^\uFEFF/, '').replace(/^(?:[^\S\t\r\n]*\r?\n)+/, '');
  const delimiter = detectDelimiter(source);
  if (!delimitedOnly && !delimiter && !source.includes('"')) {
    return source.split(/\r\n|[\r\n]/).filter((line) => line.trim()).map((line) => line.trim().split(/\s+/));
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closedQuote = false;
  let rowHasInput = false;
  const pushField = () => { row.push(field.trim()); field = ''; closedQuote = false; };
  const pushRow = () => {
    pushField();
    if (rowHasInput || row.length > 1 || row[0]) rows.push(row);
    row = [];
    rowHasInput = false;
  };
  for (let i = 0; i < source.length; i++) {
    const character = source[i];
    if (quoted) {
      if (character !== '"') field += character;
      else if (source[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closedQuote = true; }
    } else if (character === (delimiter ?? ',')) {
      rowHasInput = true;
      pushField();
    } else if (character === '\r' || character === '\n') {
      pushRow();
      if (character === '\r' && source[i + 1] === '\n') i++;
    } else if (character === '"' && !field.trim() && !closedQuote) {
      quoted = true;
      rowHasInput = true;
      field = '';
    } else {
      if (closedQuote && character.trim()) throw new Error('A quoted field must end at a column or row break.');
      if (character === '"') throw new Error('Use double quotes around a field that contains a quote.');
      field += character;
    }
  }
  if (quoted) throw new Error('A quoted field is missing its closing quote.');
  pushRow();
  return rows;
}

export function serializeObservations(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => (row.length === 1 && (!cell || /\s/.test(cell))) || /[",\t;\r\n]/.test(cell)
    ? '"' + cell.replaceAll('"', '""') + '"'
    : cell).join(', ')).join('\n');
}

const missing = (value: string) => !value.trim() || /^(?:null|nan|\?)$/i.test(value.trim());
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function numberValue(value: string): number | null {
  const normalized = value.trim().replaceAll('−', '-');
  const fraction = normalized.split('/');
  if (fraction.length === 2 && fraction.every((part) => decimal.test(part.trim()))) {
    const ratio = Number(fraction[0]) / Number(fraction[1]);
    return Number.isFinite(ratio) ? ratio : null;
  }
  const unitMatch = normalized.match(/^([$€£])?([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(%)?$/);
  if (unitMatch) {
    const number = Number(unitMatch[2].replaceAll(',', '')) / (unitMatch[3] ? 100 : 1);
    return Number.isFinite(number) ? number : null;
  }
  return decimal.test(normalized) && Number.isFinite(Number(normalized)) ? Number(normalized) : null;
}

function dateValue(value: string): number | null {
  const date = /^(\d{4}-\d{2}-\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(value.trim());
  if (!date) return null;
  const checked = new Date(date[1] + 'T00:00:00Z');
  if (!Number.isFinite(+checked) || checked.toISOString().slice(0, 10) !== date[1]) return null;
  const normalized = value.trim().replace(' ', 'T');
  const utc = normalized.length === 10 || /(?:Z|[+-]\d{2}:?\d{2})$/.test(normalized) ? normalized : normalized + 'Z';
  const time = Date.parse(utc);
  return Number.isFinite(time) ? time / 86_400_000 : null;
}

function identifierName(name: string) {
  const words = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return /\b(?:id|identifier|uuid|guid|index|email|phone|mobile|website|url|address)\b/.test(words)
    || /^(?:first name|last name|full name|name|customerid|customername|username|postal code|zip code)$/.test(words);
}

function looksLikeHeader(rows: string[][]) {
  const header = rows[0];
  if (!header || rows.length < 3 || !header.every((value) => value && numberValue(value) === null && dateValue(value) === null)) return false;
  if (header.some(identifierName)) return true;
  const next = rows.slice(1, 6);
  return header.some((_, col) => next.every((row) => {
    const cell = row[col];
    return cell !== undefined && (numberValue(cell) !== null || dateValue(cell) !== null);
  }));
}

export function validateCsv(text: string, includesHeader: boolean) {
  if (text.includes('\0')) throw new Error('Upload a plain-text CSV or TSV file.');
  const rows = readObservations(text, true);
  const featureNames = includesHeader || looksLikeHeader(rows) ? rows.shift() : undefined;
  const columns = rows[0]?.length ?? 0;
  if (rows.length < 2 || !columns) throw new Error('A dataset needs at least two observation rows.');
  if (rows.length > limits.rows || columns > limits.features || rows.length * columns > limits.values) {
    throw new Error('Use at most 500 observations, 100 columns, and 20,000 cells.');
  }
  if (rows.some((row) => row.length !== columns)) throw new Error('Every row must have the same number of columns.');
  if (featureNames && (featureNames.length !== columns || featureNames.some((name) => !name))) {
    throw new Error('The header needs one name per column.');
  }
  return { featureNames, text: serializeObservations(rows) };
}

export function profileColumns(rows: string[][], names: string[]) {
  return names.map((name, index) => {
    const values = rows.map((row) => row[index] ?? '').filter((value) => !missing(value));
    const distinct = new Set(values).size;
    const numeric = values.every((value) => numberValue(value) !== null);
    const dates = values.every((value) => dateValue(value) !== null);
    let suggested: Exclude<ColumnMode, 'auto'> = 'category';
    if (!values.length || identifierName(name)) suggested = 'ignore';
    else if (numeric) suggested = 'number';
    else if (dates) suggested = 'date';
    else if (distinct < 2 || (distinct > 20 && distinct / values.length >= 0.9)) suggested = 'ignore';
    return { name, suggested };
  });
}

export function prepareDataset(
  rows: string[][],
  profiles: ReturnType<typeof profileColumns>,
  overrides: Partial<Record<number, ColumnMode>>,
  policy: MissingPolicy,
) {
  const names: string[] = [];
  const numericRows = rows.map((): number[] => []);
  let ignored = 0;
  let encoded = false;
  for (const [column, profile] of profiles.entries()) {
    const choice = overrides[column];
    const mode = !choice || choice === 'auto' ? profile.suggested : choice;
    if (mode === 'ignore') { ignored++; continue; }
    const raw = rows.map((row) => row[column]);
    if (policy === 'reject' && raw.some(missing)) {
      throw new Error(`Fill missing values in “${profile.name}” or choose Fill missing values in Data preparation.`);
    }
    if (mode === 'category') {
      encoded = true;
      const levels = Array.from(new Set(raw.map((value) => missing(value) ? null : value)));
      if (names.length + levels.length > limits.features) throw new Error(`“${profile.name}” exceeds the 100-feature limit after encoding. Exclude a high-cardinality column.`);
      levels.forEach((level) => names.push(profile.name + ' = ' + (level ?? '(blank)')));
      raw.forEach((value, index) => {
        for (const level of levels) numericRows[index].push((missing(value) ? null : value) === level ? 1 : 0);
      });
    } else {
      const parse = mode === 'date' ? dateValue : numberValue;
      const values = raw.map((value) => {
        if (missing(value)) return null;
        const parsed = parse(value);
        if (parsed === null) throw new Error(`“${profile.name}” contains a value that is not a valid ${mode === 'date' ? 'ISO date' : 'number'}.`);
        return parsed;
      });
      const observed = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
      if (!observed.length) throw new Error(`“${profile.name}” has no values to fill from.`);
      const high = Math.floor(observed.length / 2);
      const median = observed.length % 2 ? observed[high] : observed[high - 1] / 2 + observed[high] / 2;
      if (mode === 'date') encoded = true;
      names.push(profile.name + (mode === 'date' ? ' (days since 1970)' : ''));
      values.forEach((value, index) => numericRows[index].push(value ?? median));
    }
  }
  if (!names.length) throw new Error('Select at least one numeric, date, or category column in Data preparation.');
  if (rows.length * names.length > limits.values) throw new Error('The prepared dataset exceeds 20,000 values. Exclude some columns.');
  const text = numericRows.map((row) => row.join(',')).join('\n');
  if (text.length > limits.text) throw new Error('The prepared dataset exceeds the input length limit. Exclude some columns.');
  return { names, text, ignored, encoded };
}
