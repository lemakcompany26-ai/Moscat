
const palettes = [
  { skin: "#e9a77c", hair: "#17131d", hoodie: "#7625dc", shirt: "#9e51f4" },
  { skin: "#8d503b", hair: "#171018", hoodie: "#a52bdb", shirt: "#c34af2" },
  { skin: "#f0c19b", hair: "#3a2119", hoodie: "#4d27a9", shirt: "#8145dc" },
  { skin: "#bd7957", hair: "#21151a", hoodie: "#6d20c5", shirt: "#9d4ce9" },
  { skin: "#6c3e31", hair: "#100d15", hoodie: "#47218b", shirt: "#7839d1" }
];

function hash(value) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function svgData(svg) {
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

export function moscatAvatar(name = "MOSCAT User", options = {}) {
  const seed = String(name || "MOSCAT User").trim() || "MOSCAT User";
  const admin = options.admin === true;
  const palette = admin
    ? { skin: "#9a6249", hair: "#17151b", hoodie: "#242634", shirt: "#34394b" }
    : palettes[hash(seed) % palettes.length];

  const { skin, hair, hoodie, shirt } = palette;
  const glasses = !admin && hash(seed + "glasses") % 4 === 0;
  const female = !admin && hash(seed + "style") % 3 === 0;

  const hairShape = female
    ? `<path d="M34 91C22 60 37 26 65 22c29-4 48 18 43 51l-7 40-12-12-3-41c-17 9-31 8-44 0l-3 42-12 9z" fill="${hair}"/>`
    : `<path d="M38 70c-7-31 12-51 34-51 25 0 42 17 36 51-9-5-15-15-18-24-13 13-31 18-52 16z" fill="${hair}"/>`;

  const glassesMarkup = glasses
    ? `<g fill="none" stroke="#251a32" stroke-width="4"><rect x="40" y="72" width="25" height="17" rx="7"/><rect x="76" y="72" width="25" height="17" rx="7"/><path d="M65 79h11"/></g>`
    : "";

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#38145e"/><stop offset="1" stop-color="#10071f"/>
      </linearGradient>
      <linearGradient id="hood" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="${shirt}"/><stop offset="1" stop-color="${hoodie}"/>
      </linearGradient>
    </defs>
    <circle cx="70" cy="70" r="70" fill="url(#bg)"/>
    <circle cx="70" cy="70" r="66" fill="none" stroke="#a64cff" stroke-opacity=".45"/>
    <path d="M17 140c3-28 21-43 53-43s50 15 53 43" fill="url(#hood)"/>
    <path d="M47 96c7 12 14 17 23 17s17-5 24-17l-7-13H54z" fill="${skin}"/>
    <ellipse cx="70" cy="72" rx="36" ry="42" fill="${skin}"/>
    ${hairShape}
    <path d="M43 68q9-8 20 0M78 68q10-8 19 0" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="54" cy="79" rx="4" ry="5" fill="#201522"/>
    <ellipse cx="87" cy="79" rx="4" ry="5" fill="#201522"/>
    <circle cx="55" cy="78" r="1.2" fill="#fff"/>
    <circle cx="88" cy="78" r="1.2" fill="#fff"/>
    ${glassesMarkup}
    <path d="M65 91q6 5 12 0" stroke="#8b3e4b" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M50 103q20 15 40 0l9 12-29 25-29-25z" fill="${hoodie}"/>
    <path d="M55 113l15 11 15-11" stroke="#d7a6ff" stroke-width="3" fill="none"/>
    <circle cx="70" cy="70" r="68" fill="none" stroke="#9d4bff" stroke-width="2"/>
  </svg>`;

  return svgData(svg);
}

export function moscatAdminAvatar() {
  return moscatAvatar("MOSCAT Administrator", { admin: true });
}

export default moscatAvatar;
