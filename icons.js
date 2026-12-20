// ===== Ícones de fantasia desenhados por código (SVG, sem arquivos externos) =====
// Estilo: traço dourado + preenchimento translúcido, em grade 64x64.
const GOLD = '#d4a24c', GF = 'rgba(212,162,76,.18)', GF2 = 'rgba(212,162,76,.34)';
const RED = '#c4503f', GREEN = '#5f9c5f', BLUE = '#5b8fc4', PURP = '#9a6fc4', STEEL = '#9fb1c4', LEATH = '#b07a4f', CLOTH = '#e0cfa5', INK = '#1a1209';

function star(cx, cy, ro, ri, n = 5, rot = -90) {
  let p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (rot + i * 180 / n) * Math.PI / 180, r = i % 2 ? ri : ro;
    p.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
  }
  return p.join(' ');
}
const spark = (cx, cy, r) => `<path d="M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z" fill="${GOLD}" stroke="none"/>`;
function spikes(cx, cy, r1, r2, n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n, b = 0.22;
    const p = (r, da) => (cx + r * Math.cos(a + da)).toFixed(1) + ' ' + (cy + r * Math.sin(a + da)).toFixed(1);
    s += `<path d="M${p(r1, -b)} L${p(r2, 0)} L${p(r1, b)}" fill="${GF}"/>`;
  }
  return s;
}
function spiral(cx, cy, turns, rmax) {
  let d = '';
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, a = t * turns * 2 * Math.PI, r = 2 + t * rmax;
    d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
  }
  return `<path d="${d}"/>`;
}
const sw = (extra = '') => `<path d="M32 3 L37.5 10.5 V37 H26.5 V10.5 Z" fill="${GF}" ${extra}/><path d="M32 11 V34"/><path d="M18 37 H46 V42.5 H18 Z" fill="${GF2}"/><path d="M29.4 42.5 V53 H34.6 V42.5"/><circle cx="32" cy="56.5" r="3.2" fill="${GF2}"/>`;
const rot = (a, inner, k = 1) => `<g transform="translate(32 32) rotate(${a}) scale(${k}) translate(-32 -32)">${inner}</g>`;
const flask = (liq, emblem = '') => `<path d="M26 5 H38 V11 H26 Z" fill="${LEATH}" stroke="${LEATH}"/><path d="M28 11 V24 L14 44 Q9 55 21 58 H43 Q55 55 50 44 L36 24 V11"/><path d="M16.5 44 Q32 37 47.5 44 Q52 54 43 56.5 H21 Q12 54 16.5 44Z" fill="${liq}" stroke="none" opacity=".85"/>${emblem}`;

const ICO = {
  // ---------- MENU ----------
  espada: rot(45, sw(), 1.3),
  armadura: `<path d="M17 12 L26 8 Q32 15 38 8 L47 12 L52 24 L45 29 V50 Q32 57 19 50 V29 L12 24 Z" fill="${GF}"/><path d="M32 15 V54"/><path d="M19 38 H45"/><path d="M12 24 L19 29 M52 24 L45 29"/>`,
  pocao: flask(RED, `<circle cx="29" cy="48" r="1.8" fill="#fff" stroke="none" opacity=".7"/><circle cx="37" cy="45" r="1.3" fill="#fff" stroke="none" opacity=".7"/>`),
  bau: `<path d="M9 30 Q9 13 32 13 Q55 13 55 30 Z" fill="${GF2}"/><rect x="9" y="30" width="46" height="24" rx="2" fill="${GF}"/><path d="M9 30 H55 M20 14 V30 M44 14 V30 M20 30 V54 M44 30 V54"/><rect x="27" y="27" width="10" height="11" rx="2" fill="${GF2}"/><circle cx="32" cy="32" r="1.6" fill="${INK}" stroke="none"/>${spark(51, 9, 5)}${spark(13, 7, 3.5)}`,
  estrela: `<polygon points="${star(32, 33, 24, 10)}" fill="${GF2}"/><circle cx="32" cy="33" r="5" fill="${GF}"/>${spark(53, 10, 5)}${spark(10, 12, 3.5)}${spark(54, 52, 3.5)}`,
  lupa: `<circle cx="27" cy="27" r="16" fill="${GF}"/><path d="M38.5 38.5 L55 55" stroke-width="5"/><path d="M27 15 L35 24 L27 38 L19 24 Z" fill="${GF2}"/><path d="M19 24 H35 M27 15 L24 24 L27 38 L30 24 L27 15"/>${spark(50, 12, 5)}`,
  bolsa: `<path d="M24 16 Q18 6 28 8 L32 12 L36 8 Q46 6 40 16" /><path d="M23 18 Q6 36 12 50 Q32 60 52 50 Q58 36 41 18 Z" fill="${GF}"/><path d="M22 21 H42" stroke-width="3"/><text x="32" y="46" text-anchor="middle" font-size="19" font-family="Georgia,serif" font-weight="bold" fill="${GOLD}" stroke="none">G</text><circle cx="54" cy="55" r="5" fill="${GF2}"/><circle cx="10" cy="56" r="4" fill="${GF2}"/>`,
  batalha: rot(45, sw(), 1.2) + rot(-45, sw(), 1.2),
  livro: `<path d="M32 15 Q20 8 6 12 V50 Q20 46 32 54 Z" fill="${GF}"/><path d="M32 15 Q44 8 58 12 V50 Q44 46 32 54 Z" fill="${GF2}"/><path d="M32 15 V54"/><path d="M12 20 Q20 18 26 21 M12 28 Q20 26 26 29 M12 36 Q20 34 26 37 M38 21 Q44 18 52 20 M38 29 Q44 26 52 28 M38 37 Q44 34 52 36" stroke-width="1.6"/>`,
  monstro: `<path d="M16 28 Q16 14 32 14 Q48 14 48 28 V40 Q48 54 32 56 Q16 54 16 40 Z" fill="${GF}"/><path d="M18 22 Q6 18 7 4 Q16 8 23 16 M46 22 Q58 18 57 4 Q48 8 41 16" fill="${GF2}"/><path d="M20 30 L30 33 M44 30 L34 33" stroke-width="3"/><circle cx="25" cy="35" r="2" fill="${RED}" stroke="none"/><circle cx="39" cy="35" r="2" fill="${RED}" stroke="none"/><path d="M21 45 L25 51 L29 45 L35 45 L39 51 L43 45" stroke-width="2"/><path d="M30 38 L32 42 L34 38"/>`,
  redemoinho: `${spiral(32, 33, 2.6, 24)}<polygon points="${star(52, 12, 7, 3, 4, -90)}" fill="${GOLD}" stroke="none"/>${spark(12, 12, 5)}${spark(54, 52, 4)}`,
  heroi: `<path d="M32 6 Q14 9 14 31 Q14 40 21 44 L18 58 H46 L43 44 Q50 40 50 31 Q50 9 32 6 Z" fill="${GF}"/><ellipse cx="32" cy="31" rx="10" ry="12" fill="${INK}"/><circle cx="27.5" cy="30" r="1.8" fill="${GOLD}" stroke="none"/><circle cx="36.5" cy="30" r="1.8" fill="${GOLD}" stroke="none"/><path d="M32 14 V20" /><path d="M21 44 Q32 50 43 44"/>`,
  d20: `<polygon points="32,5 55,18 55,46 32,59 9,46 9,18" fill="${GF}"/><polygon points="32,17 46,41 18,41" fill="${GF2}"/><path d="M32 5 V17 M55 18 L46 41 M55 46 L46 41 M32 59 L46 41 M32 59 L18 41 M9 46 L18 41 M9 18 L18 41 M32 17 L55 18 M32 17 L9 18" stroke-width="1.7"/><text x="32" y="38" text-anchor="middle" font-size="12" font-family="Georgia,serif" font-weight="bold" fill="${GOLD}" stroke="none">20</text>`,
  pergaminho: `<path d="M16 10 H46 V46 Q46 54 54 54 H22 Q14 54 14 46 V16 Q14 10 20 10" fill="${GF}"/><path d="M46 10 Q54 10 54 17 V19 H46"/><path d="M22 20 H38 M22 27 H40 M22 34 H36" stroke-width="2"/><circle cx="38" cy="43" r="5.5" fill="${RED}" stroke="${RED}"/><path d="M36 43 H40 M38 41 V45" stroke="#fff" stroke-width="1.5" opacity=".8"/>`,
  porta: `<path d="M12 58 V27 Q12 6 32 6 Q52 6 52 27 V58 Z" fill="${GF}"/><path d="M12 58 V27 Q12 6 32 6 Q52 6 52 27 V58 Z" fill="rgba(60,35,15,.55)" stroke="none"/><path d="M26 7 V58 M38 7 V58" stroke-width="1.5"/><path d="M12 24 H52 M12 42 H52" stroke-width="3"/><circle cx="32" cy="17" r="3.2" fill="${INK}"/><circle cx="43" cy="37" r="2.6" fill="${GOLD}"/><path d="M43 39 V43" stroke-width="1.8"/>${spark(55, 8, 4)}`,
  // ---------- TIPOS DE ARMA ----------
  espadaUma: rot(45, sw(), 1.3),
  espadaDuas: rot(45, `<path d="M32 1 L38.5 9.5 V34 H25.5 V9.5 Z" fill="${GF}"/><path d="M32 9 V32"/><path d="M15 34 H49 L46.5 40 H17.5 Z" fill="${GF2}"/><path d="M28.8 40 V57 H35.2 V40"/><circle cx="32" cy="60" r="3" fill="${GF2}"/>`, 1.15),
  adaga: rot(45, `<path d="M32 10 L36 17 V37 H28 V17 Z" fill="${GF}"/><path d="M32 17 V35"/><path d="M21 37 Q32 32 43 37 V42 H21 Z" fill="${GF2}"/><path d="M30 42 V52 H34 V42"/><circle cx="32" cy="55" r="2.6" fill="${GF2}"/>`, 1.4),
  machado: rot(-35, `<path d="M32 4 V60" stroke-width="3.4"/><path d="M33 6 C56 4 62 22 56 36 C50 28 42 26 33 28 Z" fill="${GF2}"/><path d="M38 12 Q50 12 54 24" stroke-width="1.5"/>`, 1.1),
  machadoDuplo: rot(-35, `<path d="M32 2 V62" stroke-width="3.4"/><path d="M30 8 C10 4 4 24 10 36 C14 28 22 24 30 26 Z" fill="${GF2}"/><path d="M34 8 C54 4 60 24 54 36 C50 28 42 24 34 26 Z" fill="${GF2}"/><path d="M32 2 L29 8 H35 Z" fill="${GOLD}"/>`, 1.05),
  maca: rot(-35, `<path d="M32 28 V60" stroke-width="3.4"/>${spikes(32, 18, 10, 18, 8)}<circle cx="32" cy="18" r="10.5" fill="${GF2}"/><circle cx="29" cy="15" r="2" fill="${GOLD}" stroke="none" opacity=".5"/>`, 1.05),
  arco: `<path d="M20 5 Q54 32 20 59" fill="none" stroke-width="3"/><path d="M20 5 V59" stroke-width="1.4"/><path d="M8 32 H58" stroke-width="2.2"/><path d="M58 32 L50 27 M58 32 L50 37" /><path d="M8 32 L3 27 M8 32 L3 37 M12 32 L7 27 M12 32 L7 37" stroke-width="1.6"/>`,
  besta: `<path d="M5 24 Q32 8 59 24" stroke-width="3"/><path d="M5 24 L32 46 L59 24" stroke-width="1.5"/><path d="M32 12 V60" stroke-width="3.4"/><path d="M32 3 L27 12 H37 Z" fill="${GF2}"/><path d="M25 58 H39" stroke-width="3"/>`,
  livroFechado: `<path d="M15 10 Q15 6 19 6 H47 V54 H19 Q15 54 15 50 Z" fill="${GF}"/><path d="M15 50 Q15 58 19 58 H47 V54"/><path d="M21 6 V54" stroke-width="2.2"/><polygon points="${star(34, 30, 9, 4, 4, -90)}" fill="${GF2}"/><path d="M27 16 H41 M27 44 H41" stroke-width="1.6"/>`,
  cajado: `<path d="M16 58 L40 20" stroke-width="3.6"/><path d="M36 26 Q30 14 38 8 M44 28 Q54 22 50 10" stroke-width="2" /><circle cx="43" cy="14" r="7.5" fill="${GF2}"/><circle cx="41" cy="12" r="2" fill="#fff" stroke="none" opacity=".6"/>${spark(55, 28, 4)}${spark(30, 8, 3.5)}`,
  terco: (() => { let b = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b += `<circle cx="${(32 + 17 * Math.cos(a)).toFixed(1)}" cy="${(24 + 17 * Math.sin(a)).toFixed(1)}" r="2.7" fill="${GF2}"/>`; } return b + `<path d="M32 41 V50" /><circle cx="32" cy="45" r="2" fill="${GF2}"/><path d="M32 50 V63 M26 55 H38" stroke-width="3"/>`; })(),
  varinha: `<path d="M12 56 L44 22" stroke-width="4.5"/><path d="M12 56 L18 50" stroke="${GF2}" stroke-width="6"/><polygon points="${star(48, 16, 9, 3.2, 4, -90)}" fill="${GF2}"/>${spark(58, 32, 3.5)}${spark(30, 8, 3.5)}${spark(56, 4, 2.5)}`,
  alaude: `<path d="M13 33 Q4 47 14 56 Q26 64 36 55 Q46 46 36 36 Q26 26 13 33 Z" fill="${GF}"/><circle cx="24" cy="46" r="4.5" fill="${INK}"/><path d="M33 38 L54 13" stroke-width="3.4"/><path d="M52 15 L58 8 L61 12 L54 19 Z" fill="${GF2}"/><path d="M20 50 L40 28 M17 46 L36 25" stroke-width="1" opacity=".7"/>`,
  escudo: `<path d="M32 5 L52 11 V31 Q52 48 32 59 Q12 48 12 31 V11 Z" fill="${GF}"/><path d="M32 11 V53 M17 27 H47" stroke-width="2.2"/><path d="M32 5 L52 11 V31 Q52 48 32 59 Z" fill="${GF2}" stroke="none" opacity=".5"/>`,
  // ---------- PEÇAS DE ARMADURA ----------
  capacete: `<path d="M14 40 V28 Q14 7 32 7 Q50 7 50 28 V40 Z" fill="${GF}"/><path d="M14 40 V55 H26 V46 M50 40 V55 H38 V46 M26 46 H38"/><path d="M14 29 H50" stroke-width="2.4"/><path d="M20 33 H44 V38 H20 Z" fill="${INK}"/><path d="M32 29 V46" stroke-width="2.4"/><path d="M32 7 V2" stroke-width="3"/>`,
  peitoral: `<path d="M17 12 L26 8 Q32 15 38 8 L47 12 L52 24 L45 29 V50 Q32 57 19 50 V29 L12 24 Z" fill="${GF}"/><path d="M32 15 V54 M19 38 H45"/>`,
  calca: `<path d="M17 8 H47 L52 58 H36 L32 28 L28 58 H12 Z" fill="${GF}"/><path d="M17 15 H47" stroke-width="3"/><path d="M32 15 V28"/>`,
  // ---------- POÇÕES ----------
  pocaoSaude: flask(RED, `<path d="M32 55 C22 49 24 42 29 43 Q32 44 32 47 Q32 44 35 43 C40 42 42 49 32 55Z" fill="#fff" stroke="none" opacity=".85"/>`),
  pocaoAprim: flask(BLUE, `<path d="M32 54 V42 M26 48 L32 42 L38 48" stroke="#fff" stroke-width="3" opacity=".9"/>`),
  pocaoStatus: flask(PURP, `<path d="M32 44 m-3 0 a3 3 0 1 1 3 3 M32 47 v3" stroke="#fff" stroke-width="0" /><circle cx="26" cy="49" r="2.2" fill="#fff" stroke="none" opacity=".8"/><circle cx="36" cy="46" r="3" fill="#fff" stroke="none" opacity=".7"/><circle cx="40" cy="53" r="1.6" fill="#fff" stroke="none" opacity=".8"/>`),
  pocaoResist: flask(GREEN, `<path d="M32 41 L40 44 V50 Q40 55 32 58 Q24 55 24 50 V44 Z" fill="#fff" stroke="none" opacity=".85"/>`),
  pocaoAlea: flask('#e0a437', `<text x="32" y="54" text-anchor="middle" font-size="17" font-family="Georgia,serif" font-weight="bold" fill="#fff" stroke="none">?</text>`),
  caneca: `<path d="M14 18 H44 V48 Q44 56 36 56 H22 Q14 56 14 48 Z" fill="${GF}"/><path d="M44 24 H50 Q57 24 57 33 Q57 42 50 42 H44" /><path d="M13 18 Q16 8 24 11 Q28 4 36 10 Q44 8 45 18" fill="${CLOTH}" stroke="${GOLD}" opacity=".95"/><path d="M22 28 V46 M30 28 V46 M38 28 V46" stroke-width="1.5" opacity=".6"/>`,
  reliquia: `<path d="M18 4 Q18 22 32 26 Q46 22 46 4" /><path d="M32 26 V30" /><path d="M32 30 L45 44 L32 60 L19 44 Z" fill="${GF2}"/><path d="M19 44 H45 M32 30 L26 44 L32 60 L38 44 Z" stroke-width="1.6"/>${spark(52, 20, 4)}${spark(12, 26, 3)}`,
  // ---------- TIPOS DE MISSÃO ----------
  caca: `<circle cx="30" cy="32" r="22" fill="${GF}"/><circle cx="30" cy="32" r="14"/><circle cx="30" cy="32" r="5" fill="${GF2}"/><path d="M30 6 V14 M30 50 V58 M4 32 H12 M48 32 H56" /><path d="M32 30 L58 6" stroke-width="2.6"/><path d="M58 6 L50 7 M58 6 L57 14"/>`,
  coleta: `<path d="M10 28 H54 L48 56 H16 Z" fill="${GF}"/><path d="M18 28 Q18 6 32 6 Q46 6 46 28" stroke-width="2.6"/><path d="M20 36 H44 M22 44 H42 M26 28 V56 M32 28 V56 M38 28 V56" stroke-width="1.5"/>`,
  explora: `<circle cx="32" cy="32" r="24" fill="${GF}"/><circle cx="32" cy="32" r="19"/><polygon points="32,12 37,32 32,52 27,32" fill="${GF2}"/><polygon points="12,32 32,27 52,32 32,37" fill="${GF}"/><circle cx="32" cy="32" r="3" fill="${GOLD}" stroke="none"/><path d="M32 4 V9" stroke-width="3"/>`,
  recupera: `<circle cx="30" cy="40" r="15" fill="none" stroke-width="5"/><polygon points="30,10 39,18 30,28 21,18" fill="${GF2}"/><path d="M21 18 H39" stroke-width="1.6"/><path d="M50 22 Q60 30 52 42 M52 42 L50 34 M52 42 L59 38" stroke-width="2.4"/>`,
  escolta: `<path d="M8 22 H44 V42 H8 Z" fill="${GF}"/><path d="M44 28 H56 L60 36 V42 H44" fill="${GF}"/><circle cx="18" cy="48" r="7" fill="${INK}"/><circle cx="18" cy="48" r="7"/><circle cx="48" cy="48" r="6" fill="${INK}"/><circle cx="48" cy="48" r="6"/><path d="M18 41 V55 M11 48 H25 M48 42 V54 M42 48 H54" stroke-width="1.3"/><path d="M12 22 Q26 8 40 22" stroke-width="2.6"/>`,
  extermina: `<path d="M16 34 Q10 24 16 14 Q24 6 32 6 Q40 6 48 14 Q54 24 48 34 L44 40 V50 H20 V40 Z" fill="${GF}"/><circle cx="24" cy="28" r="5.5" fill="${INK}"/><circle cx="40" cy="28" r="5.5" fill="${INK}"/><path d="M32 34 L29 40 H35 Z" fill="${INK}"/><path d="M24 50 V44 M32 50 V44 M40 50 V44" stroke-width="2"/>${spark(56, 10, 3)}`,
  cobaia: `<path d="M24 6 H40 M26 6 V24 L10 52 Q7 59 15 59 H49 Q57 59 54 52 L38 24 V6" fill="none"/><path d="M14 46 Q32 38 50 46 L54 53 Q57 59 49 59 H15 Q7 59 10 53 Z" fill="${GREEN}" stroke="none" opacity=".75"/><circle cx="28" cy="48" r="2" fill="#fff" stroke="none" opacity=".7"/><circle cx="38" cy="52" r="2.6" fill="#fff" stroke="none" opacity=".7"/><circle cx="33" cy="40" r="1.6" fill="#fff" stroke="none" opacity=".6"/>${spark(48, 16, 4)}`,
  protege: `<path d="M10 56 V24 H17 V30 H23 V24 H29 V30 H35 V24 H41 V30 H47 V24 H54 V56 Z" fill="${GF}"/><path d="M10 56 H54 M22 56 V44 Q22 38 28 38 Q34 38 34 44 V56" stroke-width="2"/><path d="M32 4 L42 7 V16 Q42 21 32 25 Q22 21 22 16 V7 Z" fill="${GF2}"/>`,
  captura: `<path d="M14 54 V28 Q14 8 32 8 Q50 8 50 28 V54 Z" fill="${GF}"/><path d="M32 8 V54 M23 10 V54 M41 10 V54 M14 28 H50 M14 54 H50" stroke-width="2"/><path d="M28 3 Q32 -1 36 3" /><circle cx="32" cy="41" r="4" fill="${GF2}"/>`,
  recursos: `<polygon points="14,46 8,34 18,26 26,38 22,48" fill="${GF2}"/><polygon points="26,50 24,30 34,12 44,28 42,50" fill="${GF}"/><polygon points="40,50 46,36 56,40 56,50" fill="${GF2}"/><path d="M34 12 L33 28 L42 50 M34 12 L44 28 L33 28 L24 30" stroke-width="1.6"/>${spark(52, 14, 4)}<path d="M6 56 H58" stroke-width="2.6"/>`,
  // ---------- ITENS DE COLETA ----------
  garras: `<path d="M16 8 Q8 28 16 58" stroke-width="5"/><path d="M32 6 Q24 30 32 58" stroke-width="5"/><path d="M48 8 Q40 28 48 58" stroke-width="5"/><path d="M16 8 Q8 28 16 58 M32 6 Q24 30 32 58 M48 8 Q40 28 48 58" stroke="${INK}" stroke-width="1.4" opacity=".5"/>`,
  pele: `<path d="M12 14 L22 10 L26 16 L38 16 L42 10 L52 14 L56 26 L48 30 L50 44 L42 54 L38 48 L26 48 L22 54 L14 44 L16 30 L8 26 Z" fill="${GF}"/><path d="M26 22 L28 28 M36 22 L34 30 M30 38 L32 44" stroke-width="1.6" stroke-dasharray="2 3"/>`,
  olhos: `<path d="M3 32 Q32 6 61 32 Q32 58 3 32 Z" fill="${GF}"/><circle cx="32" cy="32" r="11" fill="${GF2}"/><circle cx="32" cy="32" r="5" fill="${INK}"/><circle cx="29" cy="29" r="2" fill="#fff" stroke="none" opacity=".8"/>`,
  coracao: `<path d="M32 56 C8 40 8 18 22 14 Q30 12 32 22 Q34 12 42 14 C56 18 56 40 32 56 Z" fill="${RED}" fill-opacity=".45"/><path d="M28 12 V6 M36 12 L42 5" stroke-width="3"/><path d="M22 26 Q26 32 24 40 M40 28 Q36 34 40 42" stroke-width="1.5"/>`,
  patas: `<path d="M32 56 C18 56 14 44 22 38 Q27 33 32 37 Q37 33 42 38 C50 44 46 56 32 56Z" fill="${GF2}"/><ellipse cx="14" cy="28" rx="5.5" ry="7.5" transform="rotate(-20 14 28)" fill="${GF}"/><ellipse cx="26" cy="16" rx="5.5" ry="8" transform="rotate(-6 26 16)" fill="${GF}"/><ellipse cx="38" cy="16" rx="5.5" ry="8" transform="rotate(6 38 16)" fill="${GF}"/><ellipse cx="50" cy="28" rx="5.5" ry="7.5" transform="rotate(20 50 28)" fill="${GF}"/>`,
  caudas: `<path d="M10 56 Q4 36 22 32 Q38 28 34 16 Q32 8 42 6 Q54 6 54 18" stroke-width="7" opacity=".9"/><path d="M10 56 Q4 36 22 32 Q38 28 34 16 Q32 8 42 6 Q54 6 54 18" stroke="${INK}" stroke-width="3" opacity=".6"/><path d="M54 18 L60 12 M54 18 L61 20" stroke-width="2.4"/>`,
  essencia: `<path d="M32 4 Q50 22 50 38 Q50 56 32 58 Q14 56 14 38 Q14 22 32 4Z" fill="${GF2}"/><path d="M32 18 Q41 30 40 40 Q39 49 32 50" stroke-width="1.8" opacity=".8"/><circle cx="26" cy="42" r="2" fill="${GOLD}" stroke="none"/>${spark(52, 12, 4)}${spark(10, 20, 3)}`,
  dentes: `<rect x="6" y="6" width="52" height="8" rx="3" fill="${GF2}"/><path d="M10 14 H30 Q31 38 21 58 Q9 40 10 14Z" fill="${GF}"/><path d="M34 14 H54 Q55 40 43 58 Q33 38 34 14Z" fill="${GF}"/><path d="M20 20 Q19 34 21 44 M44 20 Q43 34 43 44" stroke-width="1.4" opacity=".7"/>`,
  pelos: `<path d="M8 56 Q10 30 18 12 M18 56 Q20 30 26 8 M28 56 Q30 30 34 6 M38 56 Q40 30 42 10 M48 56 Q50 32 54 16" stroke-width="3.4"/><path d="M6 56 H58" stroke-width="3"/>`,
  nucleos: `<circle cx="32" cy="32" r="20" fill="${GF}"/><circle cx="32" cy="32" r="11" fill="${GF2}"/><circle cx="32" cy="32" r="4" fill="${GOLD}" stroke="none"/><ellipse cx="32" cy="32" rx="28" ry="9" transform="rotate(-25 32 32)" stroke-width="1.8"/>`,
  escamas: `<path d="M6 20 Q14 8 22 20 Q30 8 38 20 Q46 8 54 20 M2 34 Q10 22 18 34 Q26 22 34 34 Q42 22 50 34 Q58 22 62 34 M6 48 Q14 36 22 48 Q30 36 38 48 Q46 36 54 48" stroke-width="2.6"/><path d="M6 20 Q14 8 22 20 Q30 8 38 20 Q46 8 54 20 M6 48 Q14 36 22 48 Q30 36 38 48 Q46 36 54 48" fill="${GF}" stroke="none"/>`,
};

// monta o <svg> final; `cor` troca a cor do traço (ex.: metal, couro)
function ico(nome, tam = 48, cor = GOLD) {
  const c = ICO[nome] || ICO.reliquia;
  return `<svg class="ico" width="${tam}" height="${tam}" viewBox="0 0 64 64" fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`;
}

// ícone do item conforme a categoria da base (arma / armadura / especial / poção)
const CAT_ICO = {
  'espadas uma mao': 'espadaUma', 'espada duas maos': 'espadaDuas', 'adaga': 'adaga', 'machado': 'machado', 'machado duas maos': 'machadoDuplo',
  'mace': 'maca', 'arco': 'arco', 'besta': 'besta', 'livro': 'livroFechado', 'cajado': 'cajado', 'terco': 'terco', 'varinha': 'varinha',
  'instrumento musical': 'alaude', 'escudos': 'escudo'
};
const POC_ICO = { 'saude': 'pocaoSaude', 'aprimoramento': 'pocaoAprim', 'status': 'pocaoStatus', 'resistencia': 'pocaoResist', 'aleatorio': 'pocaoAlea', 'cotidiano': 'caneca' };
const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function icoItem(i, tam = 46) {
  if (!i) return '';
  const c = semAcento(i.cat);
  if (i.tipo === 'pocao') return ico(POC_ICO[semAcento(i.ench)] || 'pocao', tam);
  if (i.tipo === 'especial') return ico('reliquia', tam);
  if (CAT_ICO[c]) return ico(CAT_ICO[c], tam);
  const cor = c.includes('metal') ? STEEL : c.includes('couro') ? LEATH : c.includes('leve') ? CLOTH : GOLD;
  if (c.startsWith('capacete')) return ico('capacete', tam, cor);
  if (c.startsWith('armadura')) return ico('peitoral', tam, cor);
  if (c.startsWith('calca')) return ico('calca', tam, cor);
  return ico('reliquia', tam);
}
const MISSAO_ICO = { 'caca': 'caca', 'coleta': 'coleta', 'exploracao': 'explora', 'recuperacao': 'recupera', 'escolta': 'escolta', 'exterminio': 'extermina', 'cobaia': 'cobaia', 'protecao': 'protege', 'captura': 'captura', 'recursos': 'recursos' };
const icoMissao = (t, tam = 46) => ico(MISSAO_ICO[semAcento(t)] || 'pergaminho', tam);
const icoColeta = (nome, tam = 24) => ico(semAcento(nome), tam);

// ---------- Mercador avarento (fundo do Comprador de itens) ----------
const MERCADOR = `<svg viewBox="0 0 420 540" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><radialGradient id="mg" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#d4a24c" stop-opacity=".35"/><stop offset="1" stop-color="#d4a24c" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="210" cy="230" rx="200" ry="230" fill="url(#mg)"/>
<path d="M210 40 Q120 46 98 150 Q78 270 34 448 H386 Q342 270 322 150 Q300 46 210 40Z" fill="#3b2a1b" stroke="#d4a24c" stroke-width="3"/>
<path d="M210 40 Q300 46 322 150 Q342 270 386 448 H300 Q290 280 270 170 Q256 90 210 78Z" fill="#2a1d12" opacity=".7"/>
<path d="M210 70 Q146 78 140 160 Q140 232 210 262 Q280 232 280 160 Q274 78 210 70Z" fill="#150f0a" stroke="#d4a24c" stroke-width="2.5"/>
<ellipse cx="210" cy="172" rx="56" ry="68" fill="#c99a6a" stroke="#6b4a2a" stroke-width="3"/>
<path d="M156 150 Q210 100 264 150 Q250 118 210 112 Q170 118 156 150Z" fill="#150f0a"/>
<path d="M176 146 L200 156 M244 146 L220 156" stroke="#2a1608" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="187" cy="166" rx="11" ry="6" fill="#f2e3b8" stroke="#2a1608" stroke-width="2"/><ellipse cx="233" cy="166" rx="11" ry="6" fill="#f2e3b8" stroke="#2a1608" stroke-width="2"/>
<circle cx="189" cy="167" r="4.2" fill="#d4a24c"/><circle cx="231" cy="167" r="4.2" fill="#d4a24c"/><circle cx="189" cy="167" r="1.7" fill="#1a1209"/><circle cx="231" cy="167" r="1.7" fill="#1a1209"/>
<path d="M210 168 Q240 198 216 214 Q210 217 204 213" fill="#b88555" stroke="#6b4a2a" stroke-width="3" stroke-linejoin="round"/>
<path d="M172 226 Q210 252 250 222" fill="none" stroke="#2a1608" stroke-width="4" stroke-linecap="round"/>
<rect x="198" y="230" width="9" height="12" rx="2" fill="#e8c35a" stroke="#6b4a2a" stroke-width="1.5"/>
<path d="M188 262 Q210 292 232 262 L224 300 Q210 316 196 300Z" fill="#2a1608" opacity=".85"/>
<path d="M120 440 Q118 372 150 344 Q176 326 210 340 Q244 326 270 344 Q302 372 300 440Z" fill="#4b3622" stroke="#d4a24c" stroke-width="2.5"/>
<path d="M162 360 Q150 344 168 332 L190 340 M258 360 Q270 344 252 332 L230 340" fill="#c99a6a" stroke="#6b4a2a" stroke-width="3"/>
<path d="M176 368 Q196 352 210 368 Q224 352 244 368" fill="none" stroke="#c99a6a" stroke-width="12" stroke-linecap="round"/>
<path d="M170 366 L176 346 M186 358 L190 338 M200 356 L202 334 M220 356 L218 334 M234 358 L230 338 M250 366 L244 346" stroke="#c99a6a" stroke-width="7" stroke-linecap="round"/>
<rect x="0" y="430" width="420" height="110" fill="#241913" stroke="#d4a24c" stroke-width="3"/>
<path d="M0 462 H420" stroke="#d4a24c" stroke-width="1.5" opacity=".6"/>
<g fill="#d4a24c" stroke="#6b4a2a" stroke-width="2">
<ellipse cx="62" cy="428" rx="30" ry="8"/><rect x="32" y="412" width="60" height="16"/><ellipse cx="62" cy="412" rx="30" ry="8"/>
<ellipse cx="62" cy="396" rx="30" ry="8" /><rect x="32" y="380" width="60" height="16"/><ellipse cx="62" cy="380" rx="30" ry="8"/>
<ellipse cx="118" cy="428" rx="26" ry="7"/><rect x="92" y="414" width="52" height="14"/><ellipse cx="118" cy="414" rx="26" ry="7"/>
<ellipse cx="358" cy="428" rx="30" ry="8"/><rect x="328" y="410" width="60" height="18"/><ellipse cx="358" cy="410" rx="30" ry="8"/>
<ellipse cx="302" cy="430" rx="24" ry="6"/><rect x="278" y="418" width="48" height="12"/><ellipse cx="302" cy="418" rx="24" ry="6"/>
</g>
<path d="M330 400 Q322 360 346 346 Q358 342 370 346 Q394 360 386 400Z" fill="#5a3f26" stroke="#d4a24c" stroke-width="2.5"/>
<path d="M336 348 Q358 336 380 348" fill="none" stroke="#d4a24c" stroke-width="5"/>
<text x="358" y="388" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="30" fill="#d4a24c">G</text>
<g fill="#f2d675"><path d="M70 120 l4 -12 l4 12 l12 4 l-12 4 l-4 12 l-4 -12 l-12 -4z"/><path d="M350 200 l3 -9 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3z"/><path d="M96 300 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z"/></g>
</svg>`;

// ---------- Porta clandestina (botão do menu) ----------
const PORTA_SVG = `<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#3a2514"/><stop offset=".5" stop-color="#4a3019"/><stop offset="1" stop-color="#2e1c0f"/></linearGradient></defs>
<path d="M8 148 V58 Q8 6 60 6 Q112 6 112 58 V148 Z" fill="url(#wd)" stroke="#d4a24c" stroke-width="3"/>
<path d="M34 9 V148 M60 6 V148 M86 9 V148" stroke="#1d1109" stroke-width="2"/>
<path d="M8 52 H112 M8 106 H112" stroke="#6b7480" stroke-width="7"/><path d="M8 52 H112 M8 106 H112" stroke="#9fb1c4" stroke-width="2" opacity=".6"/>
<circle cx="60" cy="34" r="9" fill="#0e0905" stroke="#d4a24c" stroke-width="2.5"/><circle cx="60" cy="34" r="3" fill="#d4a24c" opacity=".8"/>
<circle cx="92" cy="86" r="5" fill="#d4a24c" stroke="#6b4a2a"/><path d="M92 91 V99" stroke="#d4a24c" stroke-width="3"/>
<path d="M14 54 L18 64 L22 54 M98 54 L102 64 L106 54" stroke="#9fb1c4" stroke-width="2" fill="none"/></svg>`;

// ---------- ícones pequenos de atributo, ataque e defesa (v0.3) ----------
Object.assign(ICO, {
  atFor: `<path d="M20 32 H44" stroke-width="4"/><rect x="11" y="19" width="9" height="26" rx="2.5" fill="${GF}"/><rect x="44" y="19" width="9" height="26" rx="2.5" fill="${GF}"/><path d="M5 26 V38 M59 26 V38" stroke-width="4"/>`,
  atInt: `<path d="M32 13 Q22 5 14 14 Q5 18 9 28 Q3 37 11 43 Q14 54 26 51 Q30 51 32 54 Q34 51 38 51 Q50 54 53 43 Q61 37 55 28 Q59 18 50 14 Q42 5 32 13 Z" fill="${GF}"/><path d="M32 13 V54 M20 24 Q26 26 32 24 M44 24 Q38 26 32 24 M16 38 Q24 40 32 36 M48 38 Q40 40 32 36"/>`,
  atDes: `<path d="M52 8 Q22 8 14 36 L10 56 L28 48 Q54 38 52 8 Z" fill="${GF}"/><path d="M10 56 L38 26 M24 40 L18 30 M32 32 L28 22 M38 26 L36 16"/>`,
  atRes: `<path d="M32 56 L9 31 Q2 18 13 10 Q25 5 32 19 Q39 5 51 10 Q62 18 55 31 Z" fill="${GF}"/><path d="M16 20 Q20 15 25 17"/>`,
  atSor: `<circle cx="23" cy="23" r="10" fill="${GF}"/><circle cx="41" cy="23" r="10" fill="${GF}"/><circle cx="23" cy="41" r="10" fill="${GF}"/><circle cx="41" cy="41" r="10" fill="${GF}"/><path d="M32 32 Q34 50 46 60" stroke-width="3.4"/>`,
  atAtq: rot(45, sw(), 1.28),
  atDef: `<path d="M32 5 L55 13 V32 Q55 49 32 60 Q9 49 9 32 V13 Z" fill="${GF}"/><path d="M32 5 V60 M9 30 H55"/>`,
  atDefMag: `<path d="M32 5 L55 13 V32 Q55 49 32 60 Q9 49 9 32 V13 Z" fill="${GF}"/><polygon points="${star(32, 33, 15, 5, 4, -90)}" fill="${GOLD}" stroke="none"/>${spark(48, 15, 4)}`
});
const ATR_ICO = { For: 'atFor', Int: 'atInt', Des: 'atDes', Res: 'atRes', Sor: 'atSor' };
const ATR_NOME = { For: 'Força', Int: 'Inteligência', Des: 'Agilidade', Res: 'Resistência', Sor: 'Sorte' };
// ícone de um atributo (For/Int/Des/Res/Sor) com dica ao passar o mouse
const icoAtr = (k, tam = 20) => `<span class="aico" title="${ATR_NOME[k] || k}">${ico(ATR_ICO[k] || 'reliquia', tam)}</span>`;
// ícone solto (atAtq, atDef, atDefMag) com dica
const icoStat = (nome, dica, tam = 20) => `<span class="aico" title="${dica}">${ico(nome, tam)}</span>`;
