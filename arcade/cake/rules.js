// 바니 케이크 쌓기 규칙: 좌우로 흔들리는 층을 눌러서 내려놓는다. 어긋난 만큼 잘려 나가고, 딱 맞으면 그대로다. 화면(cake.js)과 검사가 함께 쓴다
// 층은 노래 박자에 맞춰 가운데를 지난다: 자리 x = 50 + A·sin(π·박자/N). N 박자마다 한 번 가운데. 길이 단위는 화면 너비 100
export const LAST = 100, WIDTH = 58, THICK = 9, FLAVOR = ["체리", "초코", "바닐라", "말차", "블루베리", "귤", "포도", "레몬"], BACK = 5, GROW = 5;
export const PLACE = ["구름 빵집", "별밤 빵집", "무지개 빵집", "눈송이 빵집", "왕궁 빵집"];
// 스무 개마다 새것: 21 작은 층 · 41 빠른 박자 · 61 숨바꼭질 층(가장자리에서 안 보인다) · 81 모두
export function plan(n) { const c = ((n - 1) / 20) | 0, i = (n - 1) % 20, big = n % 10 === 0, f = i / 19; return { n, c, big, floor: Math.round((n < 4 ? 5 + n : 9) + c * 1.2 + f * 8 + (big ? 4 : 0)), good: i % 3 === 1 ? 2 + c + ((i / 6) | 0) : 0, amp: 30 + c + f * 6, small: c === 1 || c === 4, fast: c === 2 || c === 4, hide: c === 3 || c === 4 }; }
// 끝없이: 높이 쌓일수록 넓게 흔들린다
export const endless = () => ({ n: 0, c: 0, big: false, floor: Infinity, good: 0, amp: 30, small: false, fast: false, hide: false });
// k 번째 층이 어떻게 움직이나: 흔들리는 폭, 가운데를 지나는 박자, 너비 비율, 숨는지
export function move(p, k) { const e = !p.n, amp = e ? Math.min(44, 30 + k * 0.35) : p.amp; const fast = (p.fast && k % 5 === 4) || (e && k > 24 && k % 7 === 6); return { amp: fast ? amp * 0.62 : amp, every: fast ? 2 : 4, cut: (p.small && k % 6 === 5) || (e && k > 14 && k % 9 === 8) ? 0.72 : 1, hide: (p.hide && k % 4 === 2) || (e && k > 34 && k % 6 === 3) }; }
export const at = (m, beat) => 50 + m.amp * Math.sin((Math.PI * beat) / m.every);
export const start = () => ({ l: [{ x: 50, w: WIDTH, v: 2 }], good: 0, run: 0, best: 0, over: false });
// 놓기: x 는 층의 가운데. 돌려주는 것 { ok, good, cut: {x,w,side} | null, x, w }
export const SLACK = 3.3;
export function put(s, x, m = { cut: 1 }) {
  const top = s.l.at(-1), w = top.w * m.cut, v = s.l.length % 8, off = x - top.x, room = (top.w - w) / 2, miss = Math.max(0, Math.abs(off) - room);
  if (Math.abs(off) <= Math.max(SLACK, room)) { s.good++; s.run++; s.best = Math.max(s.best, s.run); const wide = s.run % BACK === 0 ? Math.min(WIDTH, top.w + GROW) : top.w; const nw = m.cut < 1 ? Math.max(top.w * 0.94, w) : wide, nx = top.x + (m.cut < 1 ? 0 : (50 - top.x) * (wide > top.w ? 0.3 : 0)); s.l.push({ x: nx, w: nw, v }); return { ok: true, good: true, grow: wide > top.w, cut: null, x: nx, w: nw }; }
  s.run = 0; const left = Math.max(x - w / 2, top.x - top.w / 2), right = Math.min(x + w / 2, top.x + top.w / 2); if (right - left < 1.5) { s.over = true; return { ok: false, good: false, cut: { x, w, side: Math.sign(off) }, x, w }; }
  const nw = right - left, nx = (left + right) / 2, c = w - nw; s.l.push({ x: nx, w: nw, v }); return { ok: true, good: false, cut: miss ? { x: off > 0 ? right + c / 2 : left - c / 2, w: c, side: Math.sign(off) } : null, x: nx, w: nw };
}
export const floors = (s) => s.l.length - 1, cleared = (p, s) => floors(s) >= p.floor && s.good >= p.good, stars = (s) => { const w = s.l.at(-1).w / WIDTH; return w >= 0.6 ? 3 : w >= 0.3 ? 2 : 1; }, score = (s) => floors(s) * 10 + s.good * 5;
