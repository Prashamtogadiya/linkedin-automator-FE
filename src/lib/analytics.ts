import type { Post } from "./api";

export interface WeekBucket {
  label: string;
  start: Date;
  total: number;
  published: number;
}

export interface TopicCount {
  topic: string;
  count: number;
}

export interface WeekdayCount {
  /** 0 = Sun … 6 = Sat */
  day: number;
  label: string;
  published: number;
}

export interface AnalyticsSummary {
  total: number;
  published: number;
  scheduled: number;
  drafts: number;
  failed: number;
  /** published / (published + failed); 0 when none attempted. */
  successRate: number;
  postsLast30: number;
  withImage: number;
  totalCostUsd: number;
  costThisMonthUsd: number;
  avgCostPerPostUsd: number;
  weeks: WeekBucket[];
  topTopics: TopicCount[];
  weekdays: WeekdayCount[];
  bestWeekday: WeekdayCount | null;
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Monday-start week containing `d`, at local midnight. */
function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (x.getDay() + 6) % 7; // Mon=0
  x.setDate(x.getDate() - dow);
  return x;
}

function fmtWeek(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** A published post's best-known publish time (updatedAt once PUBLISHED). */
function publishedAt(p: Post): Date {
  return new Date(p.updatedAt || p.createdAt);
}

export function computeAnalytics(posts: Post[], weeks = 8): AnalyticsSummary {
  const now = new Date();
  const published = posts.filter((p) => p.status === "PUBLISHED");
  const failed = posts.filter((p) => p.status === "FAILED");
  const scheduled = posts.filter((p) => p.status === "SCHEDULED");
  const drafts = posts.filter((p) => p.status === "DRAFT");

  // Weekly buckets (oldest → newest)
  const thisWeekStart = startOfWeek(now);
  const buckets: WeekBucket[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(thisWeekStart);
    start.setDate(start.getDate() - i * 7);
    buckets.push({ label: fmtWeek(start), start, total: 0, published: 0 });
  }
  const bucketIndex = (d: Date): number => {
    const ws = startOfWeek(d).getTime();
    return buckets.findIndex((b) => b.start.getTime() === ws);
  };
  for (const p of posts) {
    const i = bucketIndex(new Date(p.createdAt));
    if (i >= 0) buckets[i].total += 1;
  }
  for (const p of published) {
    const i = bucketIndex(publishedAt(p));
    if (i >= 0) buckets[i].published += 1;
  }

  // Top topics by frequency
  const topicMap = new Map<string, number>();
  for (const p of posts) {
    const t = p.topic.trim();
    if (!t) continue;
    topicMap.set(t, (topicMap.get(t) ?? 0) + 1);
  }
  const topTopics = [...topicMap.entries()]
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Published by weekday
  const weekdays: WeekdayCount[] = WEEKDAY_LABELS.map((label, day) => ({
    day,
    label,
    published: 0,
  }));
  for (const p of published) weekdays[publishedAt(p).getDay()].published += 1;
  const bestWeekday =
    published.length > 0
      ? weekdays.reduce((a, b) => (b.published > a.published ? b : a))
      : null;

  // Cost
  const totalCostUsd = posts.reduce((s, p) => s + (p.aiCostUsd || 0), 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const costThisMonthUsd = posts
    .filter((p) => new Date(p.createdAt) >= monthStart)
    .reduce((s, p) => s + (p.aiCostUsd || 0), 0);

  const thirtyAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const postsLast30 = posts.filter((p) => new Date(p.createdAt) >= thirtyAgo).length;

  return {
    total: posts.length,
    published: published.length,
    scheduled: scheduled.length,
    drafts: drafts.length,
    failed: failed.length,
    successRate:
      published.length + failed.length > 0
        ? published.length / (published.length + failed.length)
        : 0,
    postsLast30,
    withImage: posts.filter((p) => p.includeImage && p.imageGoogleDriveId).length,
    totalCostUsd,
    costThisMonthUsd,
    avgCostPerPostUsd: posts.length ? totalCostUsd / posts.length : 0,
    weeks: buckets,
    topTopics,
    weekdays,
    bestWeekday,
  };
}
