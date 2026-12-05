// The Google Form's question titles. scripts/import-form.mjs finds answers by
// these titles in the form's CSV export, so keep them in step with the form.

export const FORM_QUESTIONS = {
  city: 'City or town',
  country: 'Country',
  date: 'Date of the reading',
  isp: 'Internet provider',
  otherPings: 'Other servers',
  screenshot: 'Screenshot link',
  notes: 'Anything else?',
};

export const pingQuestion = server => `${server.name} ping (ms)`;
export const OTHER_COUNTRY = 'Other (say which in the last question)';

// Small RFC 4180 parser: quoted fields, doubled quotes, newlines inside quotes.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += char;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(cells => cells.some(cell => cell.trim()));
}

// Google exports dates in the sheet's locale. ISO and day-first dotted dates
// are unambiguous; slashed dates are read as month/day/year (US), which the
// importer reports so a wrong guess can be fixed with --date.
export function parseFormDate(text) {
  const value = String(text || '').trim();
  let match;
  if ((match = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/))) return { date: iso(match[1], match[2], match[3]), guessed: false };
  if ((match = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) return { date: iso(match[3], match[2], match[1]), guessed: false };
  if ((match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return { date: iso(match[3], match[1], match[2]), guessed: Number(match[1]) <= 12 && Number(match[2]) <= 12 };
  return { date: null, guessed: false };
}
const iso = (year, month, day) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

// "Mumbai 151, Tokyo 329" → { Mumbai: 151, Tokyo: 329 }
export function parseOtherPings(text) {
  const result = {};
  for (const part of String(text || '').split(/[,;\n]+/)) {
    const match = part.trim().match(/^(.+?)[\s:=-]+(\d{1,3})\s*(ms)?$/i);
    if (match) result[match[1].trim()] = Number(match[2]);
  }
  return result;
}
