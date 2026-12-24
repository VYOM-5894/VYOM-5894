function seededRand(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * Deterministic fallback dataset used only when profile/data/github.json is absent.
 * Cards rendered from this dataset display a "Sample data" label.
 */
export function buildSampleData(username) {
  const rand = seededRand(5894);
  const endDate = new Date(Date.UTC(2026, 11, 24));
  const startDate = new Date(endDate);
  startDate.setUTCDate(endDate.getUTCDate() - 363);

  // Align startDate to Sunday so columns match GitHub's Sunday-Saturday calendar
  const offset = startDate.getUTCDay();
  startDate.setUTCDate(startDate.getUTCDate() - offset);

  const days = [];
  const cursor = new Date(startDate);
  let idx = 0;
  while (cursor <= endDate) {
    const iso = cursor.toISOString().slice(0, 10);
    const r = rand();
    // Create a clear 19-day longest streak window near the middle and a 6-day current streak at the end
    const isLongestWindow = idx >= 215 && idx <= 233;
    const isCurrentWindow = idx >= 358;
    let count = 0;
    if (isLongestWindow) {
      count = 3 + Math.floor(rand() * 7);
    } else if (isCurrentWindow) {
      count = 2 + Math.floor(rand() * 5);
    } else if (r > 0.42) {
      count = r > 0.9 ? 7 : r > 0.78 ? 4 : r > 0.62 ? 2 : 1;
    }

    days.push({
      date: iso,
      count,
      weekday: cursor.getUTCDay(),
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    idx += 1;
  }

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const totalContributions = days.reduce((sum, d) => sum + d.count, 0);

  let longest = { count: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const d of days) {
    if (d.count > 0) {
      if (run === 0) runStart = d.date;
      run += 1;
      if (run >= longest.count) longest = { count: run, start: runStart, end: d.date };
    } else {
      run = 0;
      runStart = null;
    }
  }

  let curCount = 0;
  let curStart = null;
  const curEnd = days[days.length - 1]?.date ?? null;
  for (let i = days.length - 1; i >= 0 && days[i].count > 0; i -= 1) {
    curStart = days[i].date;
    curCount += 1;
  }

  return {
    fetchedAt: null,
    username,
    sample: true,
    stats: {
      commits: 418,
      pullRequests: 37,
      issues: 24,
      stars: 46,
      repos: 15,
      followers: 28,
    },
    languages: [
      { name: "Python", color: "#3572A5", size: 540000, percent: 54 },
      { name: "TypeScript", color: "#3178C6", size: 240000, percent: 24 },
      { name: "JavaScript", color: "#F1E05A", size: 130000, percent: 13 },
      { name: "CSS", color: "#563D7C", size: 50000, percent: 5 },
      { name: "Shell", color: "#89E051", size: 40000, percent: 4 },
    ],
    calendar: {
      totalContributions,
      weeks,
      days,
      streaks: {
        current: { count: curCount, start: curStart, end: curEnd },
        longest,
      },
    },
  };
}
