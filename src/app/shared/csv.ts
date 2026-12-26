export type CsvCell = string | number | boolean | null | undefined;

/** One CSV text: quoted where needed. A leading =, +, - or @ in text would run as a formula in Excel, so it is prefixed. */
export function toCsv(headers: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
  const cell = (v: CsvCell): string => {
    if (v === null || v === undefined) return '';
    if (typeof v !== 'string') return String(v);
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

export function saveFile(name: string, content: Blob): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function saveCsv(name: string, headers: readonly string[], rows: readonly (readonly CsvCell[])[]): void {
  // The byte order mark makes Excel read the file as UTF-8 (names in Hindi and other scripts).
  saveFile(name, new Blob(['\uFEFF' + toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' }));
}
