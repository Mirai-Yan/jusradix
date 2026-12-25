import type { QuizItem } from "./quiz";
import { AREA_ORDER, type Area } from "./schema";

export type SrsRating = 1 | 2 | 3 | 4; // 1=重来, 2=模糊, 3=熟练, 4=精通

export type SrsCardState = {
  id: string;
  area?: string;
  reps: number;
  lapses: number;
  /** 记忆稳定性（天） */
  stability: number;
  /** 难度系数 1..10 */
  difficulty: number;
  /** 下次应复习时间戳（ms） */
  due: number;
  lastReview: number;
};

export type SrsStore = Record<string, SrsCardState>;

const SRS_KEY = "fm-srs-v1";
const DAY_MS = 24 * 60 * 60 * 1000;

export function readSrsStore(): SrsStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SRS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function writeSrsStore(store: SrsStore): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SRS_KEY, JSON.stringify(store));
  } catch {
    /* 隐私模式或存储受限时忽略 */
  }
}

/**
 * 轻量 FSRS 风格间隔重复算法：
 * 根据历史稳定性、难度与本次回忆评级计算下一间隔。
 */
export function scheduleSrsCard(
  prev: SrsCardState | undefined,
  id: string,
  rating: SrsRating,
  now = Date.now(),
  area?: string,
): SrsCardState {
  const clampD = (d: number) => Math.max(1, Math.min(10, Number(d.toFixed(2))));

  if (!prev) {
    const initS: Record<SrsRating, number> = { 1: 0.01, 2: 0.5, 3: 2.0, 4: 5.0 };
    const initD: Record<SrsRating, number> = { 1: 7.5, 2: 6.0, 3: 4.8, 4: 3.2 };
    const s = initS[rating];
    return {
      id,
      area,
      reps: rating === 1 ? 0 : 1,
      lapses: rating === 1 ? 1 : 0,
      stability: s,
      difficulty: initD[rating],
      due: now + Math.round(s * DAY_MS),
      lastReview: now,
    };
  }

  const diffDelta: Record<SrsRating, number> = { 1: 1.3, 2: 0.5, 3: -0.25, 4: -0.7 };
  const nextD = clampD(prev.difficulty + diffDelta[rating]);

  if (rating === 1) {
    const s = Math.max(0.01, Number((prev.stability * 0.25).toFixed(3)));
    return {
      id,
      area: area ?? prev.area,
      reps: prev.reps,
      lapses: prev.lapses + 1,
      stability: Math.min(s, 0.2),
      difficulty: nextD,
      due: now + 10 * 60 * 1000, // 10 分钟后重测
      lastReview: now,
    };
  }

  // 难度越低、评级越高，记忆稳定性增长倍率越大
  const factorBase = 1 + (11 - nextD) * 0.16;
  const ratingMult: Record<2 | 3 | 4, number> = { 2: 0.85, 3: 1.35, 4: 1.85 };
  const nextS = Math.min(
    365,
    Math.max(0.5, Number((Math.max(0.6, prev.stability) * factorBase * ratingMult[rating]).toFixed(2))),
  );

  return {
    id,
    area: area ?? prev.area,
    reps: prev.reps + 1,
    lapses: prev.lapses,
    stability: nextS,
    difficulty: nextD,
    due: now + Math.round(nextS * DAY_MS),
    lastReview: now,
  };
}

export function formatIntervalMs(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${Math.max(1, mins)} 分钟`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} 小时`;
  const days = Math.round(ms / DAY_MS);
  if (days < 30) return `${days} 天`;
  const months = Math.round(days / 30);
  return `${months} 个月`;
}

export function previewSrsIntervals(prev: SrsCardState | undefined, id: string, now = Date.now()): Record<SrsRating, string> {
  return {
    1: formatIntervalMs(scheduleSrsCard(prev, id, 1, now).due - now),
    2: formatIntervalMs(scheduleSrsCard(prev, id, 2, now).due - now),
    3: formatIntervalMs(scheduleSrsCard(prev, id, 3, now).due - now),
    4: formatIntervalMs(scheduleSrsCard(prev, id, 4, now).due - now),
  };
}

export function countDue(pool: QuizItem[], store: SrsStore, now = Date.now()): number {
  let n = 0;
  for (const it of pool) {
    const st = store[it.id];
    if (st && st.due <= now) n++;
  }
  return n;
}

export function pickDueQueue(pool: QuizItem[], store: SrsStore, n: number, now = Date.now()): QuizItem[] {
  const due: QuizItem[] = [];
  const unseen: QuizItem[] = [];
  const upcoming: QuizItem[] = [];

  for (const it of pool) {
    const st = store[it.id];
    if (!st) unseen.push(it);
    else if (st.due <= now) due.push(it);
    else upcoming.push(it);
  }

  due.sort((a, b) => (store[a.id]?.due ?? 0) - (store[b.id]?.due ?? 0));
  upcoming.sort((a, b) => (store[a.id]?.due ?? 0) - (store[b.id]?.due ?? 0));

  const out: QuizItem[] = [];
  for (const x of due) {
    if (out.length >= n) break;
    out.push(x);
  }
  for (const x of unseen) {
    if (out.length >= n) break;
    out.push(x);
  }
  for (const x of upcoming) {
    if (out.length >= n) break;
    out.push(x);
  }
  return out;
}

export function pickWeakQueue(pool: QuizItem[], store: SrsStore, n: number): QuizItem[] {
  const scored = pool.map((it) => {
    const st = store[it.id];
    if (!st) return { it, score: 4.5 };
    // 遗忘次数越多、难度越高、稳定性越低，优先级越高
    const score = st.lapses * 6 + st.difficulty - Math.min(st.stability, 15) * 0.25;
    return { it, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, n).map((x) => x.it);
}

export type AreaHeatmapRow = {
  area: Area;
  total: number;
  reviewed: number;
  due: number;
  lapses: number;
  accuracy: number | null;
  mastery: number; // 0..100
};

export function buildAreaHeatmap(
  allItems: QuizItem[],
  store: SrsStore,
  byAreaStats: Record<string, { answered: number; correct: number }>,
  now = Date.now(),
): AreaHeatmapRow[] {
  const byArea = new Map<Area, QuizItem[]>();
  for (const it of allItems) {
    if (!it.area) continue;
    const arr = byArea.get(it.area) ?? [];
    arr.push(it);
    byArea.set(it.area, arr);
  }

  return AREA_ORDER.filter((a) => (byArea.get(a)?.length ?? 0) > 0).map((area) => {
    const list = byArea.get(area) ?? [];
    let reviewed = 0;
    let due = 0;
    let lapses = 0;
    let stabilitySum = 0;

    for (const it of list) {
      const st = store[it.id];
      if (!st) continue;
      reviewed++;
      if (st.due <= now) due++;
      lapses += st.lapses;
      stabilitySum += Math.min(1, st.stability / 14);
    }

    const stArea = byAreaStats[area];
    const accuracy = stArea && stArea.answered > 0 ? Math.round((stArea.correct / stArea.answered) * 100) : null;
    const coverageScore = list.length > 0 ? (stabilitySum / list.length) * 100 : 0;
    const mastery = Math.round(accuracy === null ? coverageScore : coverageScore * 0.5 + accuracy * 0.5);

    return { area, total: list.length, reviewed, due, lapses, accuracy, mastery };
  });
}
