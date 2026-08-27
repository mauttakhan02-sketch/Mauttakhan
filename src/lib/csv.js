/**
 * RFC 4180-ish CSV escaping. The original export joined fields with a raw
 * comma, so any guest message containing a comma, quote, or newline would
 * silently corrupt the file (shift columns or merge rows).
 */
export function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(csvEscape).join(',')];
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(','));
  }
  // CRLF is the CSV-spec line ending and what Excel expects.
  return lines.join('\r\n');
}
