const btn = document.querySelector(".theme-toggle");
const metas = document.querySelectorAll('meta[name="theme-color"]');
const systemTheme = matchMedia("(prefers-color-scheme: dark)");

// Blocked storage stops the toggle remembering the theme, not applying it.
const remember = (v) => {
  try {
    localStorage.setItem("theme", v);
  } catch {
    // Keep the current theme without saving it.
  }
};

const isDark = () => {
  const saved = document.documentElement.dataset.theme;
  return saved ? saved === "dark" : systemTheme.matches;
};

// Computed styles serialise --bg as oklch(), which theme-color parsers
// may not accept. A 1px canvas converts it to plain sRGB.
const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const toRgb = (color) => {
  if (!ctx) return color;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
};

// btn is optional: some pages have no toggle.
const sync = () => {
  const dark = isDark();
  const color = toRgb(getComputedStyle(document.body).backgroundColor);
  metas.forEach((meta) => {
    meta.content = color;
  });
  btn?.setAttribute("aria-pressed", String(dark));
};

btn?.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  remember(next);
  sync();
  document.dispatchEvent(new Event("site-theme-change"));
});

sync();
systemTheme.addEventListener("change", sync);
