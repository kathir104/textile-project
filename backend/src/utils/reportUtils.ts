import { Request } from 'express';

/**
 * Convert array of objects to CSV string.
 * Assumes all objects share the same keys.
 */
export function arrayToCsv(items: any[]): string {
  if (!items || items.length === 0) {
    return '';
  }
  const headers = Object.keys(items[0]);
  const lines = [headers.join(',')];
  items.forEach((item) => {
    const row = headers.map((h) => {
      const val = item[h];
      if (val === null || val === undefined) return '';
      return String(val).replace(/"/g, '""');
    });
    lines.push(row.join(','));
  });
  return lines.join('\n');
}
