import { inflateRawSync } from 'node:zlib';

/**
 * A minimal .xlsx reader for the workout-bank import: unzips with node:zlib and reads the sheet XML
 * with regexes (the files are machine-written, well-formed Excel output). No dependency for 3 files.
 *
 * Every cell comes back as the text Excel SHOWS: Excel stores "10-12" typed into a cell as a date
 * (serial 46366 with the format "d-m"), so a number with a date format is rendered with that format.
 */

export interface XlsxSheet {
  name: string;
  /** rowNumber → column letter → displayed text (empty cells left out). */
  rows: Map<number, Map<string, string>>;
  /** Merged ranges, e.g. "B6:H6". */
  merges: string[];
}

function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // End of central directory: last 0x06054b50 within the trailing comment window.
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65_557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Not a zip file (no end of central directory).');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('Bad zip central directory.');
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    const data = buffer.subarray(start, start + compressedSize);
    if (method === 0) entries.set(name, data);
    else if (method === 8) entries.set(name, inflateRawSync(data));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function decodeXml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&');
}

function attr(attrs: string, name: string): string | undefined {
  const match = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs);
  return match ? decodeXml(match[1]) : undefined;
}

function runText(xml: string): string {
  const withoutPhonetics = xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '');
  return [...withoutPhonetics.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decodeXml(m[1])).join('');
}

// Built-in date formats (ECMA-376 18.8.30) that matter here.
const BUILTIN_DATE_FORMATS: Record<number, string> = { 14: 'm/d/yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 22: 'm/d/yyyy h:mm' };

function isDateFormat(code: string): boolean {
  const plain = code.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '');
  return /[dmy]/i.test(plain) && !/[#0]/.test(plain);
}

/** Renders a date serial with a d / dd / m / mm / yy / yyyy format (the only parts these files use). */
export function formatDateSerial(serial: number, code: string, date1904 = false): string {
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const date = new Date(epoch + Math.round(serial) * 86_400_000);
  const parts: Record<string, string> = {
    yyyy: String(date.getUTCFullYear()),
    yy: String(date.getUTCFullYear()).slice(-2),
    mm: String(date.getUTCMonth() + 1).padStart(2, '0'),
    m: String(date.getUTCMonth() + 1),
    dd: String(date.getUTCDate()).padStart(2, '0'),
    d: String(date.getUTCDate()),
  };
  const cleaned = code.replace(/\[[^\]]*\]/g, '').replace(/;.*$/, '');
  let out = '';
  for (let i = 0; i < cleaned.length; ) {
    const rest = cleaned.slice(i);
    const quoted = /^"([^"]*)"/.exec(rest);
    if (quoted) {
      out += quoted[1];
      i += quoted[0].length;
      continue;
    }
    if (rest[0] === '\\') {
      out += rest[1] ?? '';
      i += 2;
      continue;
    }
    const token = /^(yyyy|yy|mm|m|dd|d)/i.exec(rest);
    if (token) {
      out += parts[token[1].toLowerCase()];
      i += token[0].length;
      continue;
    }
    out += rest[0];
    i += 1;
  }
  return out;
}

function formatNumber(raw: string): string {
  const value = Number(raw);
  return Number.isFinite(value) ? String(value) : raw;
}

export function readXlsx(buffer: Buffer): XlsxSheet[] {
  const zip = readZipEntries(buffer);
  const text = (name: string) => zip.get(name)?.toString('utf8') ?? '';

  const sharedStrings = [...text('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => runText(m[1]));

  const styles = text('xl/styles.xml');
  const customFormats = new Map<number, string>();
  for (const m of styles.matchAll(/<numFmt\s([^>]*?)\/>/g)) {
    customFormats.set(Number(attr(m[1], 'numFmtId')), attr(m[1], 'formatCode') ?? '');
  }
  const cellXfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? '';
  const styleFormats = [...cellXfs.matchAll(/<xf\s([^>]*?)\/?>/g)].map((m) => Number(attr(m[1], 'numFmtId') ?? 0));

  const workbook = text('xl/workbook.xml');
  const date1904 = /date1904="(1|true)"/.test(workbook);
  const rels = new Map<string, string>();
  for (const m of text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\s([^>]*?)\/>/g)) {
    rels.set(attr(m[1], 'Id') ?? '', attr(m[1], 'Target') ?? '');
  }

  const sheets: XlsxSheet[] = [];
  for (const m of workbook.matchAll(/<sheet\s([^>]*?)\/>/g)) {
    const target = rels.get(attr(m[1], 'r:id') ?? '') ?? '';
    const path = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
    const xml = text(path);
    const rows = new Map<number, Map<string, string>>();
    for (const cell of xml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attr(cell[1], 'r') ?? '';
      const type = attr(cell[1], 't');
      const body = cell[2] ?? '';
      const raw = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let value = '';
      if (type === 's' && raw !== undefined) value = sharedStrings[Number(raw)] ?? '';
      else if (type === 'inlineStr') value = runText(body);
      else if (type === 'str' || type === 'b' || type === 'e') value = raw !== undefined ? decodeXml(raw) : '';
      else if (raw !== undefined) {
        const formatId = styleFormats[Number(attr(cell[1], 's') ?? 0)] ?? 0;
        const code = customFormats.get(formatId) ?? BUILTIN_DATE_FORMATS[formatId];
        value = code && isDateFormat(code) ? formatDateSerial(Number(raw), code, date1904) : formatNumber(raw);
      }
      value = value.trim();
      if (!value) continue;
      const [, column, row] = /^([A-Z]+)(\d+)$/.exec(ref) ?? [];
      if (!column) continue;
      const rowNumber = Number(row);
      if (!rows.has(rowNumber)) rows.set(rowNumber, new Map());
      rows.get(rowNumber)!.set(column, value);
    }
    const merges = [...xml.matchAll(/<mergeCell\s+ref="([^"]+)"/g)].map((mm) => mm[1]);
    sheets.push({ name: attr(m[1], 'name') ?? '', rows, merges });
  }
  return sheets;
}
