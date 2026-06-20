// Minimal CSV serializer (no external dep). Escapes quotes/commas/newlines.
function escape(val) {
  const s = val === null || val === undefined ? '' : String(val);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows, columns) {
  if (!rows.length) return columns.map((c) => c.header).join(',') + '\n';
  const header = columns.map((c) => escape(c.header)).join(',');
  const body = rows
    .map((row) => columns.map((c) => escape(row[c.key])).join(','))
    .join('\n');
  return `${header}\n${body}\n`;
}

export default { toCsv };
