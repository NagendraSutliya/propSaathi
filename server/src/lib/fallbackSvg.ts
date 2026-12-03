export function createArchitecturalSvg(params: {
  title: string;
  subtitle: string;
  accent?: string;
  bgFrom?: string;
  bgTo?: string;
  badge?: string;
}): string {
  const {
    title,
    subtitle,
    accent = "#0d9488",
    bgFrom = "#ccfbf1",
    bgTo = "#e2e8f0",
    badge = "PropSaathi Verified",
  } = params;

  const esc = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgFrom}"/>
      <stop offset="100%" stop-color="${bgTo}"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.32"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="720" fill="url(#sky)"/>
  <circle cx="980" cy="140" r="88" fill="#ffffff" fill-opacity="0.35"/>
  <path d="M0 570 Q300 520 620 560 T1200 535 L1200 720 L0 720 Z" fill="${accent}" fill-opacity="0.14"/>
  <g transform="translate(210,165)">
    <rect x="60" y="95" width="440" height="310" rx="16" fill="#ffffff" fill-opacity="0.9" stroke="${accent}" stroke-opacity="0.25" stroke-width="3"/>
    <rect x="460" y="45" width="260" height="360" rx="16" fill="#f8fafc" stroke="${accent}" stroke-opacity="0.3" stroke-width="3"/>
    <rect x="95" y="135" width="160" height="105" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="280" y="135" width="145" height="105" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="95" y="265" width="330" height="110" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="495" y="85" width="190" height="80" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="495" y="190" width="190" height="80" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="545" y="300" width="90" height="105" rx="8" fill="${accent}" fill-opacity="0.85"/>
    <rect x="30" y="402" width="730" height="14" rx="7" fill="${accent}" fill-opacity="0.45"/>
  </g>
  <rect x="54" y="48" width="240" height="44" rx="22" fill="${accent}"/>
  <text x="174" y="76" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#ffffff" text-anchor="middle">${esc(badge)}</text>
  <rect x="54" y="590" width="660" height="86" rx="18" fill="#0f172a" fill-opacity="0.72"/>
  <text x="84" y="628" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#ffffff">${esc(title)}</text>
  <text x="84" y="658" font-family="system-ui, sans-serif" font-size="18" font-weight="500" fill="#cbd5e1">${esc(subtitle)}</text>
</svg>`;
}
