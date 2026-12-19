const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = (channels: number[]) =>
  "#" + channels.map(c => Math.round(c).toString(16).padStart(2, "0")).join("");

function luminance(color: string) {
  const [r, g, b] = rgb(color).map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const maxTextLuminance = (luminance("#fffbf1") + 0.05) / 4.5 - 0.05;

export function textColor(color: string) {
  const channels = rgb(color);
  for (let scale = 100; scale > 0; scale--) {
    const candidate = hex(channels.map(c => c * scale / 100));
    if (luminance(candidate) <= maxTextLuminance) return candidate;
  }
  return "#000000";
}

export function mapScale(a: string, b: string) {
  const left = rgb(a);
  const right = rgb(b);
  const average = left.map((c, i) => (c + right[i]) / 2);
  // 補色で平均が灰色に近づいたら、色差を広げて無投票の県と区別する。
  const peak = Math.max(...average);
  const range = peak - Math.min(...average);
  const top = Math.min(210, peak * 0.75 + 64);
  const middle = average.map(c =>
    range ? top - (peak - c) * Math.max(0.75, 65 / range) : top - 40
  );
  return (shareA: number) => {
    const end = shareA >= 50 ? left : right;
    const weight = Math.abs(shareA - 50) / 50;
    return hex(middle.map((c, i) => c + (end[i] - c) * weight));
  };
}
