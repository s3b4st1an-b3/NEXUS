export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function moveAxis(
  value: number,
  speed: number,
  target: number,
  seconds: number,
) {
  const wanted = clamp((target - value) * 5, -640, 640);
  const velocity = speed + (wanted - speed) * (1 - Math.exp(-9 * seconds));
  return [value + velocity * seconds, velocity] as const;
}
