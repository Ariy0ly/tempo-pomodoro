import type { MoodId } from '@/constants/moods';
import type { SessionRecord } from '@/context/session-context';

export interface HourlySlot {
  hour: number;
  minutes: number;
  moodId: MoodId | null;
}

export interface TagStat {
  tag: string;
  minutes: number;
  percentage: number;
}

export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Maps each day of the given month (1..31) to the mood with the most focus minutes on that day.
 */
export function getMonthDayMoodMap(
  sessions: readonly SessionRecord[],
  year: number,
  month: number
): Record<number, MoodId> {
  const dayTotals: Record<number, Partial<Record<MoodId, number>>> = {};

  for (const session of sessions) {
    const dt = new Date(session.startedAt);
    if (dt.getFullYear() !== year || dt.getMonth() !== month) {
      continue;
    }
    const day = dt.getDate();
    if (!dayTotals[day]) {
      dayTotals[day] = {};
    }
    dayTotals[day][session.moodId] =
      (dayTotals[day][session.moodId] ?? 0) + session.durationMinutes;
  }

  const result: Record<number, MoodId> = {};
  for (const [dayStr, moodMap] of Object.entries(dayTotals)) {
    let bestMood: MoodId | null = null;
    let bestMinutes = -1;
    for (const [moodId, mins] of Object.entries(moodMap)) {
      if ((mins ?? 0) > bestMinutes) {
        bestMinutes = mins ?? 0;
        bestMood = moodId as MoodId;
      }
    }
    if (bestMood) {
      result[Number(dayStr)] = bestMood;
    }
  }

  return result;
}

/**
 * Returns 24 hourly bars (00:00..23:00) for a given YYYY-MM-DD local date key.
 */
export function getHourlyDistribution(
  sessions: readonly SessionRecord[],
  dateKey: string
): HourlySlot[] {
  const slots: HourlySlot[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    minutes: 0,
    moodId: null,
  }));
  const slotMoodTotals: Partial<Record<MoodId, number>>[] = Array.from(
    { length: 24 },
    () => ({})
  );

  for (const session of sessions) {
    const dt = new Date(session.startedAt);
    if (formatLocalDateKey(dt) !== dateKey) {
      continue;
    }
    const hour = dt.getHours();
    slots[hour].minutes += session.durationMinutes;
    slotMoodTotals[hour][session.moodId] =
      (slotMoodTotals[hour][session.moodId] ?? 0) + session.durationMinutes;
  }

  for (let h = 0; h < 24; h++) {
    let topMood: MoodId | null = null;
    let topMinutes = 0;
    for (const [moodId, mins] of Object.entries(slotMoodTotals[h])) {
      if ((mins ?? 0) > topMinutes) {
        topMinutes = mins ?? 0;
        topMood = moodId as MoodId;
      }
    }
    slots[h].moodId = topMood;
  }

  return slots;
}

/**
 * Aggregates focus minutes per tag into rounded integer percentages summing to 100%.
 */
export function getTagDistribution(sessions: readonly SessionRecord[]): TagStat[] {
  if (sessions.length === 0) {
    return [];
  }

  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const session of sessions) {
    const next = (totals.get(session.tag) ?? 0) + session.durationMinutes;
    totals.set(session.tag, next);
    grandTotal += session.durationMinutes;
  }

  if (grandTotal <= 0) {
    return [];
  }

  const rawItems = Array.from(totals.entries())
    .map(([tag, minutes]) => {
      const exact = (minutes / grandTotal) * 100;
      const floored = Math.floor(exact);
      return {
        tag,
        minutes,
        floored,
        remainder: exact - floored,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);

  let remaining = 100 - rawItems.reduce((sum, item) => sum + item.floored, 0);
  const byRemainder = [...rawItems].sort((a, b) => b.remainder - a.remainder);
  const extraSet = new Set<string>();
  for (const item of byRemainder) {
    if (remaining <= 0) break;
    extraSet.add(item.tag);
    remaining -= 1;
  }

  return rawItems.map((item) => ({
    tag: item.tag,
    minutes: item.minutes,
    percentage: item.floored + (extraSet.has(item.tag) ? 1 : 0),
  }));
}
