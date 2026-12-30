export const hz = [80, 300, 2000, 4000, 8000];
export function round(lo = -6, hi = 6, flip = Math.random() < 0.5) {
  const mid = (lo + hi) / 2;
  const pair = [(lo + mid) / 2, (mid + hi) / 2];
  if (flip) pair.reverse();
  return {
    pair,
    choose: (i) =>
      i === 2
        ? [(lo + mid) / 2, (mid + hi) / 2]
        : pair[i] < mid
          ? [lo, mid]
          : [mid, hi],
  };
}
export function target(items, base, gains) {
  return hz.map((_, i) => {
    const a = items.map((x) => x.db[i]).sort((a, b) => a - b),
      k = Math.floor(a.length / 2);
    return (
      (items[base]?.db[i] ?? (a[k] + a[a.length - 1 - k]) / 2) + (gains[i] || 0)
    );
  });
}
export function rank(items, goal, ears, budget) {
  return items
    .map((item, id) => {
      const error = Math.sqrt(
        item.db.reduce((s, x, i) => s + (x - goal[i]) ** 2, 0) / hz.length,
      );
      const gap =
        ears.length && item.shellMm
          ? Math.min(
              ...ears.flatMap((e) => item.shellMm.map((d, j) => e[j] - d)),
            )
          : null;
      const over = budget > 0 && item.usd != null && item.usd > budget;
      const tier = budget > 0 ? (item.usd == null ? 1 : over ? 2 : 0) : 0;
      return {
        item,
        id,
        error,
        gap,
        tier,
        score: error + Math.max(0, -gap) * 0.6,
      };
    })
    .sort((a, b) => a.tier - b.tier || a.score - b.score);
}
export function eq(item, goal) {
  const gains = goal.map(
    (g, i) => +Math.max(-6, Math.min(6, g - item.db[i])).toFixed(1),
  );
  const pre = -gains.reduce((s, g) => s + Math.max(0, g), 0);
  return {
    gains,
    text: [
      "Preamp: " + pre.toFixed(1) + " dB",
      ...hz.map(
        (f, i) =>
          "Filter " +
          (i + 1) +
          ": ON PK Fc " +
          f +
          " Hz Gain " +
          gains[i] +
          " dB Q 1.40",
      ),
    ].join("\n"),
  };
}
export function measure(points, diameter) {
  if (points.length !== 7 || !(diameter > 0)) return null;
  const dist = (i) =>
    Math.hypot(...points[i].map((v, j) => v - points[i + 1][j]));
  if ([0, 2, 4].some((i) => dist(i) < 3)) return null;
  const scale = diameter / dist(0);
  return [
    dist(2) * scale,
    dist(4) * scale,
    ...points[6].map((x, i) => (x - points[2][i]) * scale),
  ];
}
export function nearest(subjects, ears) {
  if (!ears.every(Boolean)) return [];
  const mm = ears.flatMap((e) => e.slice(0, 2));
  return subjects
    .map((s) => ({
      ...s,
      distance: Math.sqrt(
        s.mm.reduce((a, x, i) => a + (x - mm[i]) ** 2, 0) / 4,
      ),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3);
}
