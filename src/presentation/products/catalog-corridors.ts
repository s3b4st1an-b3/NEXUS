type Crossing = { x: number; y: number; exits: Crossing[] };

type Runner = {
  from: Crossing;
  to: Crossing;
  traveled: number;
  x: number;
  y: number;
};

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export function corridors(grid: HTMLDivElement) {
  const cards = [...grid.querySelectorAll<HTMLElement>(":scope > article")];
  if (!cards.length) return [];
  const boxes = cards.map((card) => ({
    left: card.offsetLeft,
    right: card.offsetLeft + card.offsetWidth,
    top: card.offsetTop,
    bottom: card.offsetTop + card.offsetHeight,
  }));
  const rows = [...new Set(boxes.map((box) => box.top))];
  const firstRow = boxes.filter((box) => box.top === rows[0]);
  const xs = [
    13,
    ...firstRow.slice(1).map((box, i) => (firstRow[i].right + box.left) / 2),
    grid.clientWidth - 13,
  ];
  const ys = [
    13,
    ...rows.slice(1).map((top, i) => {
      const bottom = Math.max(
        ...boxes.filter((box) => box.top === rows[i]).map((box) => box.bottom),
      );
      return (bottom + top) / 2;
    }),
    grid.clientHeight - 13,
  ];
  const cross = ys.map((y) => xs.map((x): Crossing => ({ x, y, exits: [] })));
  const connect = (start: Crossing, end?: Crossing) => {
    if (
      !end ||
      boxes.some(
        (box) =>
          Math.max(start.x, end.x) > box.left - 11 &&
          Math.min(start.x, end.x) < box.right + 11 &&
          Math.max(start.y, end.y) > box.top - 11 &&
          Math.min(start.y, end.y) < box.bottom + 11,
      )
    )
      return;
    start.exits.push(end);
    end.exits.push(start);
  };
  cross.forEach((row, y) =>
    row.forEach((node, x) => {
      connect(node, row[x + 1]);
      connect(node, cross[y + 1]?.[x]);
    }),
  );
  return cross.flat().filter((node) => node.exits.length);
}

export function placeRunners(crossings: Crossing[], count: number): Runner[] {
  const spread = Math.min(2, Math.max(1, Math.floor(crossings.length / count)));
  return Array.from({ length: count }, (_, index) => {
    const from = crossings[(index * spread) % crossings.length];
    return {
      from,
      to: from.exits[index % from.exits.length],
      traveled: 0,
      x: from.x,
      y: from.y,
    };
  });
}

function stepsTo(target: Crossing) {
  const steps = new Map([[target, 0]]);
  const queue = [target];
  for (const node of queue) {
    for (const next of node.exits) {
      if (steps.has(next)) continue;
      steps.set(next, steps.get(node)! + 1);
      queue.push(next);
    }
  }
  return steps;
}

function pickExit(runners: Runner[], i: number) {
  const runner = runners[i];
  const junction = runner.to;
  const hunter = runners[0];
  const nearest = runners
    .slice(1)
    .reduce((best, ghost) =>
      distance(junction, ghost) < distance(junction, best) ? ghost : best,
    );
  const steps = i === 0 ? stepsTo(nearest.to) : null;
  const danger = Math.max(0, 1 - distance(junction, hunter) / 340);
  let best = junction.exits[0];
  let highest = -Infinity;
  for (const exit of junction.exits) {
    const score =
      i === 0
        ? -(steps?.get(exit) ?? 1000) * 18 + Math.random() * 11
        : (distance(exit, hunter) - distance(junction, hunter)) *
            danger *
            0.14 +
          Math.random() * 29;
    const total = score - (exit === runner.from ? 19 : 0);
    if (total > highest) {
      highest = total;
      best = exit;
    }
  }
  return best;
}

export function advance(runners: Runner[], i: number, elapsed: number) {
  const runner = runners[i];
  let edge = distance(runner.from, runner.to);
  runner.traveled += elapsed * (i === 0 ? 0.106 : 0.078 + i * 0.003);
  while (runner.traveled >= edge && edge > 0) {
    runner.traveled -= edge;
    const next = pickExit(runners, i);
    runner.from = runner.to;
    runner.to = next;
    edge = distance(runner.from, runner.to);
  }
  const fraction = edge ? runner.traveled / edge : 0;
  const dx = runner.to.x - runner.from.x;
  const dy = runner.to.y - runner.from.y;
  runner.x = runner.from.x + dx * fraction;
  runner.y = runner.from.y + dy * fraction;
  return { x: runner.x, y: runner.y, angle: Math.atan2(dy, dx), flip: dx < 0 };
}
