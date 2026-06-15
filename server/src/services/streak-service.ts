/**
 * Streak math: consecutive UTC days with at least one completed test.
 *
 * Rules (server is authoritative):
 *   - First test ever           → current = 1
 *   - Last test was yesterday   → current += 1
 *   - Last test was today       → no change (idempotent)
 *   - Last test was 2+ days ago → current = 1 (streak broken)
 *   - longest = max(longest, current) on every update
 *
 * Freeze tokens let a user keep a streak alive across a missed day. v1
 * just stores the count; the API for spending them is in the streak route.
 */

import { prisma } from '../db/client.js';

export interface StreakSnapshot {
  current: number;
  longest: number;
  lastDate: string | null; // YYYY-MM-DD (UTC) or null
  freezeTokens: number;
}

/** Returns UTC date as YYYY-MM-DD. */
export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function daysBetween(a: Date, b: Date): number {
  const aUtc = startOfUtcDay(a).getTime();
  const bUtc = startOfUtcDay(b).getTime();
  return Math.round((aUtc - bUtc) / 86_400_000);
}

export async function getStreak(userId: string): Promise<StreakSnapshot> {
  const row = await prisma.streak.findUnique({ where: { userId } });
  if (!row) {
    return { current: 0, longest: 0, lastDate: null, freezeTokens: 0 };
  }
  return {
    current: row.current,
    longest: row.longest,
    lastDate: row.lastTestDate ? isoDate(row.lastTestDate) : null,
    freezeTokens: row.freezeTokens,
  };
}

/**
 * Update the user's streak after a test is finalized.
 * Idempotent if multiple tests finalize on the same UTC day.
 */
export async function updateStreakOnTestCompletion(
  userId: string,
  finishedAt: Date,
): Promise<StreakSnapshot> {
  const today = startOfUtcDay(finishedAt);
  const todayIso = isoDate(today);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.streak.findUnique({ where: { userId } });

    if (!existing) {
      await tx.streak.create({
        data: { userId, current: 1, longest: 1, lastTestDate: today },
      });
      return { current: 1, longest: 1, lastDate: todayIso, freezeTokens: 0 };
    }

    if (existing.lastTestDate) {
      const delta = daysBetween(today, existing.lastTestDate);
      if (delta === 0) {
        // Same day → no streak change, but make sure lastDate is set.
        return {
          current: existing.current,
          longest: existing.longest,
          lastDate: isoDate(existing.lastTestDate),
          freezeTokens: existing.freezeTokens,
        };
      }
      // We could spend a freeze token if delta === 2 (skipped exactly one day).
      // v1: don't auto-spend; users will spend it explicitly.
      if (delta === 1) {
        const next = { current: existing.current + 1, longest: Math.max(existing.longest, existing.current + 1) };
        await tx.streak.update({
          where: { userId },
          data: { current: next.current, longest: next.longest, lastTestDate: today },
        });
        return { ...next, lastDate: todayIso, freezeTokens: existing.freezeTokens };
      }
      // delta >= 2: streak broken.
      await tx.streak.update({
        where: { userId },
        data: { current: 1, longest: Math.max(existing.longest, 1), lastTestDate: today },
      });
      return {
        current: 1,
        longest: Math.max(existing.longest, 1),
        lastDate: todayIso,
        freezeTokens: existing.freezeTokens,
      };
    }

    // No last date yet: this is their first test.
    await tx.streak.update({
      where: { userId },
      data: { current: 1, longest: Math.max(existing.longest, 1), lastTestDate: today },
    });
    return {
      current: 1,
      longest: Math.max(existing.longest, 1),
      lastDate: todayIso,
      freezeTokens: existing.freezeTokens,
    };
  });
}

/**
 * Build the 365-day calendar: each day that has ≥1 finished test, plus the
 * user's current streak overlay. Used by the dashboard heatmap.
 */
export async function getCalendar(userId: string, days = 365): Promise<Array<{ date: string; count: number }>> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));

  const rows = await prisma.test.findMany({
    where: { userId, finishedAt: { gte: since } },
    select: { finishedAt: true },
  });
  const counts = new Map<string, number>();
  for (const r of rows) {
    if (!r.finishedAt) continue;
    const k = isoDate(r.finishedAt);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }

  const out: Array<{ date: string; count: number }> = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    out.push({ date: isoDate(d), count: counts.get(isoDate(d)) ?? 0 });
  }
  return out;
}

export async function addFreezeToken(userId: string, n: number): Promise<StreakSnapshot> {
  await prisma.streak.upsert({
    where: { userId },
    create: { userId, freezeTokens: n },
    update: { freezeTokens: { increment: n } },
  });
  return getStreak(userId);
}

/**
 * Spend a freeze token. Backdates lastTestDate by one day so the next
 * consecutive test counts as a continuation.
 */
export async function spendFreezeToken(userId: string): Promise<StreakSnapshot | null> {
  return prisma.$transaction(async (tx) => {
    const s = await tx.streak.findUnique({ where: { userId } });
    if (!s || s.freezeTokens <= 0 || !s.lastTestDate) return null;

    const today = startOfUtcDay(new Date());
    const delta = daysBetween(today, s.lastTestDate);
    if (delta !== 2) return null; // can only freeze a single missed day

    const yesterday = new Date(today);
    yesterday.setUTCDate(today.getUTCDate() - 1);

    await tx.streak.update({
      where: { userId },
      data: { freezeTokens: { decrement: 1 }, lastTestDate: yesterday },
    });
    return getStreak(userId);
  });
}
