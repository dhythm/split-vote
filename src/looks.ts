const looks: Record<string, [string, string, string, string]> = {
  "classic-1": ["#ff5a36", "#0e9f6e", "🍄", "🎋"],
  "classic-2": ["#1871b9", "#ff873a", "🐶", "🐱"],
  "classic-3": ["#ffc892", "#993947", "🌞", "🌙"],
  "classic-4": ["#0e9f6e", "#ffc439", "🌊", "⛰️"],
  "classic-5": ["#ff873a", "#6243a2", "🍚", "🍞"],
  "classic-6": ["#993947", "#76d7df", "🍿", "📺"],
  "classic-7": ["#ffc439", "#3544a5", "📚", "📱"],
  "classic-8": ["#6243a2", "#b4d950", "🚃", "🚗"],
  "classic-9": ["#76d7df", "#442945", "☀️", "❄️"],
  "classic-10": ["#3544a5", "#f596bd", "", ""],
  "classic-11": ["#006358", "#b4d950", "🌅", "🌙"],
  "classic-12": ["#442945", "#ff5a36", "📞", "💬"],
  "classic-13": ["#f596bd", "#1871b9", "💴", "💳"],
  "classic-14": ["#006358", "#ffc892", "🏙️", "🌳"],
  "classic-15": ["#ff5a36", "#3544a5", "🌶️", "🍯"],
  "classic-16": ["#1871b9", "#b4d950", "", ""],
  "classic-17": ["#ffc892", "#442945", "🏠", "🧳"],
  "classic-18": ["#0e9f6e", "#f596bd", "🍊", "🌬️"],
  "classic-19": ["#ff873a", "#006358", "", ""],
  "classic-20": ["#ff5a36", "#993947", "", ""],
  "classic-21": ["#ffc439", "#1871b9", "", ""],
  "classic-22": ["#6243a2", "#ffc892", "🍋", "🍗"],
  "classic-23": ["#76d7df", "#0e9f6e", "🥚", "🫘"],
  "classic-24": ["#3544a5", "#ff873a", "", ""],
  "classic-25": ["#b4d950", "#993947", "☕", "🥛"],
  "classic-26": ["#442945", "#ffc439", "🍺", "🥃"],
  "classic-27": ["#f596bd", "#6243a2", "🏡", "🏢"],
  "classic-28": ["#006358", "#76d7df", "🛍️", "📦"],
  "classic-29": ["#ff5a36", "#1871b9", "🌞", "🧺"],
  "classic-30": ["#1871b9", "#ffc892", "🧹", "🪣"],
  "classic-31": ["#ffc892", "#0e9f6e", "👛", "💳"],
  "classic-32": ["#0e9f6e", "#ff873a", "📝", "📱"],
  "classic-33": ["#ff873a", "#993947", "😴", "👀"],
  "classic-34": ["#993947", "#ffc439", "📰", "📱"],
  "classic-35": ["#ffc439", "#6243a2", "🤝", "💻"],
  "classic-36": ["#6243a2", "#76d7df", "🌅", "🌙"],
  "classic-37": ["#76d7df", "#3544a5", "📖", "📚"],
  "classic-38": ["#3544a5", "#b4d950", "👀", "✍️"],
  "classic-39": ["#b4d950", "#442945", "🪟", "💺"],
  "classic-40": ["#442945", "#f596bd", "🗓️", "🎒"],
  "classic-41": ["#f596bd", "#006358", "⛷️", "🏂"],
  "classic-42": ["#006358", "#ff5a36", "⛺", "🛖"],
  "classic-43": ["#ff5a36", "#6243a2", "🏟️", "📺"],
  "classic-44": ["#1871b9", "#76d7df", "📱", "🎮"],
  "classic-45": ["#ffc892", "#3544a5", "⏪", "⏩"],
  "classic-46": ["#0e9f6e", "#b4d950", "🪽", "👻"],
  "classic-47": ["#ff873a", "#442945", "🎟️", "💼"],
  "classic-48": ["#993947", "#f596bd", "💰", "💴"],
  "classic-49": ["#ffc439", "#006358", "🚀", "🐋"],
  "classic-50": ["#6243a2", "#ff5a36", "🌟", "🏡"],
  "classic-51": ["#ffc439", "#1871b9", "👈", "👉"],
  "classic-52": ["#993947", "#ffc892", "🍲", "🥣"],
  "classic-53": ["#ffc439", "#442945", "🍯", "🧂"],
  "classic-54": ["#442945", "#76d7df", "💬", "🎙️"],
  "classic-55": ["#993947", "#b4d950", "🍎", "🤖"],
  "classic-56": ["#ffc892", "#442945", "", ""],
  "classic-57": ["#ff5a36", "#3544a5", "", ""],
  "classic-58": ["#76d7df", "#ff873a", "💧", "🪥"],
  "classic-59": ["#1871b9", "#f596bd", "", ""],
  "classic-60": ["#b4d950", "#6243a2", "⏰", "💤"],
  "classic-61": ["#993947", "#ffc892", "", ""],
  "classic-62": ["#ffc439", "#3544a5", "", ""],
  "classic-63": ["#006358", "#f596bd", "", ""],
  "classic-64": ["#76d7df", "#442945", "", ""],
  "classic-65": ["#ff873a", "#3544a5", "", ""],
  "classic-66": ["#f2c230", "#3a6ea5", "", ""],
  "classic-67": ["#993947", "#3544a5", "", ""],
  "classic-68": ["#f596bd", "#ff5a36", "", ""],
  "classic-69": ["#ff873a", "#006358", "", ""],
  "classic-70": ["#ff5a36", "#1871b9", "", ""],
};
const palette = Object.values(looks);

function paint(background: string, emoji: string) {
  const [r, g, b] = background
    .slice(1)
    .match(/../g)!
    .map((hex) => {
      const x = parseInt(hex, 16) / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
  return {
    emoji,
    style: {
      background,
      color: 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.21 ? "#191410" : "white",
    },
  };
}
export function look(slug: string) {
  const hash = Array.from(slug).reduce(
    (n, c) => (31 * n + c.charCodeAt(0)) >>> 0,
    0,
  );
  const known = Object.hasOwn(looks, slug);
  const [a, b, x, y] = known
    ? looks[slug]
    : palette[hash % palette.length];
  return {
    A: paint(a, known ? x : ""),
    B: paint(b, known ? y : ""),
  };
}
