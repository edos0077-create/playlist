// 바니 데굴데굴 규칙: 동그란 친구를 욕조에 떨어뜨려 같은 친구끼리 닿으면 더 큰 친구가 된다. 화면(roll.js)과 검사와 횟수 재기(scripts/roll-need.mjs)가 함께 쓴다
// 욕조 안쪽은 너비 100, 높이 HIGH. y 는 아래로 커지고 바닥이 HIGH. 공 = { x, y, px, py, r, v: 친구 번호, a: 돈 각도, w: 도는 빠르기, age, ice, hit }, 돌은 v = -1
export const WIDE = 100, HIGH = 128, LINE = 16, LAST = 100, R = [4.8, 6.3, 7.9, 9.7, 11.7, 13.9, 16.3, 19, 21.9, 25], TOP = R.length - 1, ROCK = -1, DT = 1 / 60;
export const NAME = ["병아리", "햄스터", "파랑새", "다람쥐", "개구리", "고양이", "여우", "판다", "곰", "바니"], POINT = R.map((_, i) => ((i + 1) * (i + 2)) / 2);
export function seed(n) { let s = (n * 2654435761 + 7) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const next = (rnd) => { const q = rnd(); return q < 0.34 ? 0 : q < 0.64 ? 1 : q < 0.86 ? 2 : 3; };
export const ball = (v, x, y, o = {}) => ({ x, y, px: x, py: y, r: v === ROCK ? 8.2 : R[v], v, a: 0, w: 0, age: 0, ...o });
export const world = () => ({ b: [], t: 0, combo: 0, last: -9, pts: 0, made: new Array(R.length).fill(0), rock: 0, ice: 0, high: 0 });
const mass = (q) => q.r * q.r * (q.v === ROCK ? 1.6 : 1);
// 한 걸음(1/60초). 돌려주는 것: 이번에 일어난 일 [{ k: "join", x, y, v, n: 연속, add } | { k: "crack" | "melt", x, y } | { k: "land", s }]
const SUB = 6;
export function tick(s, shake = 0) {
  const ev = [], h = DT / SUB, B = s.b; s.t += DT; const was = B.map((q) => q.y - q.py);
  for (let z = 0; z < SUB; z++) {
    for (const q of B) { let vx = (q.x - q.px) / h, vy = (q.y - q.py) / h; vx *= 0.9992; vy = Math.min(vy + 260 * h, 190); if (shake) { vx += shake * 620 * h; vy -= Math.abs(shake) * 300 * h; } if (Math.abs(vx) < 0.25) vx *= 0.9; q.px = q.x; q.py = q.y; q.x += vx * h; q.y += vy * h; }
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, m = p.r + q.r; if (dx > m || dx < -m || dy > m || dy < -m) continue; const d2 = dx * dx + dy * dy; if (d2 >= m * m) continue; const d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : 0.7, ny = d2 ? dy / d : 0.7, mp = mass(p), mq = mass(q), o = (m - d) * 0.82, a = (o * mq) / (mp + mq), b = (o * mp) / (mp + mq); p.x -= nx * a; p.y -= ny * a; q.x += nx * b; q.y += ny * b;
        // 서로 비비는 힘: 미끄러짐을 조금 줄이고 그만큼 굴린다
        const tx = -ny, ty = nx, sl = (q.x - q.px - p.x + p.px) * tx + (q.y - q.py - p.y + p.py) * ty, f = sl * 0.04; p.x += tx * f * (mq / (mp + mq)) * 2; p.y += ty * f * (mq / (mp + mq)) * 2; q.x -= tx * f * (mp / (mp + mq)) * 2; q.y -= ty * f * (mp / (mp + mq)) * 2;
      }
      for (const q of B) { if (q.x < q.r) { q.x = q.r; } else if (q.x > WIDE - q.r) { q.x = WIDE - q.r; } if (q.y > HIGH - q.r) { q.y = HIGH - q.r; const f = (q.x - q.px) * 0.03; q.x -= f; } }
    }
    // 겹친 것을 밀어낸 만큼이 그대로 튀는 힘이 되지 않게 한다
    for (const q of B) { const vx = (q.x - q.px) / h, vy = (q.y - q.py) / h; if (vy < -55 && !shake) q.py = q.y + 55 * h; if (Math.abs(vx) > 130) q.px = q.x - Math.sign(vx) * 130 * h; }
  }
  for (let i = 0; i < B.length; i++) { const q = B[i], vx = (q.x - q.px) / h; q.w += (vx / q.r - q.w) * 0.25; if (Math.abs(vx) < 0.6) q.w *= 0.8; q.a += q.w * DT; q.age += DT; const now = q.y - q.py; if (was[i] * SUB > 0.45 && now < was[i] * 0.4) ev.push({ k: "land", s: Math.min(1, was[i] * 2), v: q.v }); }
  // 같은 친구끼리 만나기 (아래에 있는 것부터)
  for (let again = true; again; ) { again = false; let best = null; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const p = B[i], q = B[j]; if (p.v !== q.v || p.v < 0 || p.ice || q.ice || p.age < 0.05 || q.age < 0.05) continue; if (Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r + 0.35 && (!best || p.y + q.y > best[2])) best = [i, j, p.y + q.y]; }
    if (best) { again = true; const [i, j] = best, p = B[i], q = B[j], x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, v = p.v + 1; B.splice(j, 1); B.splice(i, 1); s.combo = s.t - s.last < 1.1 ? s.combo + 1 : 1; s.last = s.t; const add = (p.v === TOP ? 200 : POINT[v]) * Math.min(5, s.combo); s.pts += add; if (p.v < TOP) { const r = R[v], n = ball(v, Math.min(WIDE - r, Math.max(r, x)), Math.min(HIGH - r, y), { a: (p.a + q.a) / 2 }); B.push(n); s.made[v]++; } ev.push({ k: "join", x, y, v: Math.min(v, TOP), gone: p.v === TOP, n: s.combo, add, r: p.r });
      // 둘레의 얼음이 녹고 돌이 깨진다
      const reach = p.r + 7; for (let k = B.length - 1; k >= 0; k--) { const o = B[k], d = Math.hypot(o.x - x, o.y - y) - o.r; if (d > reach) continue; if (o.ice) { o.ice = 0; s.ice++; ev.push({ k: "melt", x: o.x, y: o.y, r: o.r }); } else if (o.v === ROCK && s.t - (o.at ?? -9) > 0.2) { o.at = s.t; o.hit = (o.hit || 0) + 1; ev.push({ k: "crack", x: o.x, y: o.y, r: o.r, gone: o.hit > 1 }); if (o.hit > 1) { B.splice(k, 1); s.rock++; } } } } }
  s.high = B.some((q) => q.y - q.r < LINE && q.age > 1 && Math.abs(q.y - q.py) * SUB < 0.3) ? s.high + DT : Math.max(0, s.high - DT * 2); return ev;
}
export const OVER = 2.6; // 선을 넘은 채로 이만큼 지나면 끝
export const calm = (s) => s.b.every((q) => Math.hypot(q.x - q.px, q.y - q.py) * SUB < 0.12);

// ── 단계 ── 스무 개마다 장소와 새것: 21 온천 돌(옆에서 두 번 합쳐지면 깨진다) · 41 미리 들어 있는 친구 · 61 얼음(옆에서 합쳐지면 녹는다) · 81 모두
export const PLACE = ["노을 온천", "돌담 온천", "북적 온천", "눈꽃 온천", "달님 온천"];
// 자동 놀이가 그 단계를 깨는 데 쓴 횟수(scripts/roll-need.mjs). 단계나 움직임을 고치면 다시 잰다
const NEED = [8,14,12,12,18,12,7,16,12,22,20,15,22,23,22,14,21,14,26,35,27,19,23,18,25,17,22,21,25,43,23,21,28,24,34,21,27,30,47,30,14,19,11,10,15,17,9,19,7,22,27,20,21,27,18,17,25,16,16,30,24,26,19,16,27,20,26,27,43,70,24,29,25,21,39,26,23,36,23,71,22,27,28,36,24,22,33,23,29,75,25,30,29,26,41,41,28,41,37,82];
const G = (v, size) => ({ k: "make", v, size });
export function plan(n) {
  const c = ((n - 1) / 20) | 0, i = (n - 1) % 20, big = n % 10 === 0, f = i / 19, want = (c ? 8 + c * 2.5 : 4) + f * (c ? 8 + c * 2 : 13) + (big ? 6 : n % 5 === 0 ? 3 : 0); // want: 대강 떨어뜨릴 수
  const m = want * 2.5, v = m < 14 ? 2 + (n % 2) : m < 26 ? 3 + (n % 2) : m < 48 ? 4 + (n % 2) : big && c > 2 ? 7 : 5 + (n % 3 ? 0 : 1), goals = [G(v, Math.max(1, Math.round(m / 2 ** v)))]; if (i % 3 === 1 && v > 3) goals.push(G(v - 2, Math.max(2, Math.round(m / 2 ** (v - 1))))); 
  const rock = c === 1 || c === 4 ? 2 + ((i / 6) | 0) : 0, ice = c === 3 || c === 4 ? 2 + ((i / 5) | 0) : 0, pre = c === 2 ? 6 + ((i / 3) | 0) : c === 4 ? 4 : 0; if (rock && i % 2 === 0) goals.push({ k: "rock", size: rock }); if (ice && i % 2 === 1) goals.push({ k: "ice", size: ice }); return { n, c, big, goals: goals.slice(0, 3), rock, ice, pre, m: Math.round((NEED[n - 1] || 30) * (big ? 1.12 : 1.3 - c * 0.035)) + (big ? 1 : 3) };
}
export const done = (q, s) => Math.min(q.size, q.k === "make" ? s.made[q.v] : s[q.k]), cleared = (st, s) => st.goals.every((q) => done(q, s) >= q.size);
// 처음 들어 있는 것. 같은 친구가 시작하자마자 만나지 않게 굳힌 뒤에 시작한다
export function field(st) { const s = world(), rnd = seed(st.n * 31); const put = (v, o) => { const r = v === ROCK ? 8.2 : R[v]; for (let k = 0; k < 60; k++) { const x = r + rnd() * (WIDE - 2 * r), y = HIGH - r - rnd() * 34; if (s.b.every((q) => Math.hypot(q.x - x, q.y - y) > q.r + r + 1.2)) { s.b.push(ball(v, x, y, { a: 0, age: 1, ...o })); return; } } }; for (let i = 0; i < st.rock; i++) put(ROCK); for (let i = 0; i < st.ice; i++) put(1 + ((rnd() * 3) | 0), { ice: 1 }); for (let i = 0; i < st.pre; i++) put(i % 5); // 자리가 모자라 덜 들어간 만큼 목표도 줄인다
  for (const q of st.goals) if (q.k !== "make") q.size = Math.max(1, Math.min(q.size, s.b.filter((o) => (q.k === "rock" ? o.v === ROCK : o.ice)).length)); return s; }
export const stars = (st, left) => (left >= Math.max(3, st.m * 0.3) ? 3 : left >= Math.max(1, st.m * 0.12) ? 2 : 1);
