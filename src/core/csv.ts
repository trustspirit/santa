import { formatPhone } from './phone';
import { findUnit, type Lang } from './units';
import { formatDay, formatRange } from '../i18n';
import { en, ko } from '../i18n/strings';
import { parseSlotId } from './schedule';

export interface RosterRow {
  slot_id: string; starts_at: string; stake_id: string | null; ward_name: string | null;
  name: string | null; phone: string | null; booked_at: string | null;
}

const quote = (raw: string): string => {
  const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw; // neutralize spreadsheet formulas
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

const kst = (iso: string): string => {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

/** Excel-friendly CSV (BOM + CRLF) of the roster, one row per hour. */
export function toCsv(rows: RosterRow[], lang: Lang): string {
  const s = lang === 'ko' ? ko : en;
  const header = [s.csvSlot, s.csvStake, s.csvWard, s.csvName, s.csvPhone, s.csvBookedAt];
  const body = rows.map(r => {
    const { day, hour } = parseSlotId(r.slot_id);
    const unit = r.stake_id ? findUnit(r.stake_id) : undefined;
    return [
      `${formatDay(day, lang).short} ${formatRange(hour, hour + 1)}`,
      r.stake_id ? (unit ? unit[lang] : r.stake_id) : '',
      r.ward_name ?? '',
      r.name ?? '',
      r.phone ? formatPhone(r.phone) : '',
      r.booked_at ? kst(r.booked_at) : '',
    ].map(quote).join(',');
  });
  return '﻿' + [header.join(','), ...body].join('\r\n');
}
