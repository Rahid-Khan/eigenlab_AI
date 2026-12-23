export function readObservations(text: string): string[][] {
  return text.replace(/^\uFEFF/, '').split(/\r\n|[\r\n]/)
    .filter((line) => line.trim())
    .map((line) => {
      const delimiter = [',', '\t', ';'].find((character) => line.includes(character))
        ?? (line.includes('"') ? ',' : undefined);
      if (!delimiter) return line.trim().split(/\s+/);
      const cells: string[] = [];
      let cell = '';
      let quoted = false;
      for (let index = 0; index < line.length; index++) {
        const character = line[index];
        if (character === '"') {
          if (quoted && line[index + 1] === '"') {
            cell += '"';
            index++;
          } else {
            quoted = !quoted;
          }
        } else if (character === delimiter && !quoted) {
          cells.push(cell.trim());
          cell = '';
        } else {
          cell += character;
        }
      }
      if (quoted) throw new Error('A quoted CSV field is missing its closing quote.');
      return [...cells, cell.trim()];
    });
}

export function serializeObservations(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => (!cell && row.length === 1) || /[",\t;]/.test(cell)
    ? '"' + cell.replaceAll('"', '""') + '"'
    : cell).join(', ')).join('\n');
}

export function validateCsv(text: string, includesHeader: boolean) {
  if (text.includes('\0')) throw new Error('Upload a plain-text CSV file.');
  const rows = readObservations(text);
  const featureNames = includesHeader ? rows.shift() : undefined;
  const columns = rows[0]?.length ?? 0;
  if (rows.length < 2 || !columns) throw new Error('A CSV needs at least two observation rows.');
  if (rows.length > 500 || columns > 100 || rows.length * columns > 20_000) {
    throw new Error('Use at most 500 observations, 100 features, and 20,000 values.');
  }
  if (rows.some((row) => row.length !== columns || row.some((cell) => !cell))) {
    throw new Error('Every CSV row needs the same number of values. Fill any missing cells before uploading.');
  }
  if (featureNames && (featureNames.length !== columns || featureNames.some((name) => !name))) {
    throw new Error('The header needs one feature name per column.');
  }
  return { featureNames, text: serializeObservations(rows) };
}
