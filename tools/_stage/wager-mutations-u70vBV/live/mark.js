// The title line. Letters drop like stones, then settle by a step.
// The colors are the well's own bone, gold, grave, and linen.

export const MARK = "(c) 2026 Douglas P. Stoothoff";

const INK = ["#c4b49a", "#f3e2a4", "#6e8f78", "#efe6d6"];
const DROP = [-24, -18, -12, -6, 0];

export function markPose(now, i) {
  const t = now - i * 90;
  let y;
  if (t < 0) y = -24;
  else if (t < 360) y = DROP[Math.min(4, Math.floor(t / 90))];
  else y = ((Math.floor((t - 360) / 180) + i) % 2) ? -2 : 0;
  return { y, color: INK[Math.floor(Math.max(0, now) / 220 + i) % INK.length] };
}

export function selfCheckMark() {
  const problems = [];
  const allowed = new Set([-24, -18, -12, -6, 0, -2]);
  if (markPose(0, 0).y !== -24) problems.push("the first letter does not start its drop");
  if (markPose(0, 8).y !== -24) problems.push("a later letter does not wait its turn");
  if (markPose(90, 0).y !== -18) problems.push("a letter does not fall by a step");
  const rest = markPose(1000, 0).y;
  const next = markPose(1180, 0).y;
  if (rest !== -2 && rest !== 0) problems.push("a settled letter leaves the floor");
  if (next === rest) problems.push("a settled letter does not bob");
  if (markPose(0, 0).color === markPose(220, 0).color) problems.push("the line does not change color");
  for (let n = 0; n < 900; n += 30) {
    for (let i = 0; i < MARK.length; i += 3) {
      if (!allowed.has(markPose(n, i).y)) problems.push("a letter left the step grid");
    }
  }
  return problems;
}
