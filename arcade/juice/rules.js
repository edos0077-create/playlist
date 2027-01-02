// 바니 주스가게 규칙: 컵마다 네 층. 맨 위 주스를 같은 색 위나 빈 컵에 따른다. 컵마다 한 가지 색이 되면 끝. 화면(juice.js)과 문제 만들기(scripts/juice-make.mjs)와 검사가 함께 쓴다
// 판 = 컵들의 배열, 컵 = 아래에서 위로 색 번호(1부터). 가려진 주스는 색을 모르게 보일 뿐 규칙은 같다. 잠긴 컵은 다른 컵을 정해진 만큼 완성해야 열린다
export const LAST = 100, DEEP = 4, JUICE = ["", "수박", "오렌지", "레몬", "키위", "멜론", "소다", "블루베리", "포도", "초코", "우유", "자몽", "녹차"];
export const AB = ".123456789abc", pack = (t) => t.map((c) => c.map((v) => AB[v]).join("")).join("/"), open = (s) => s.split("/").map((c) => [...c].map((x) => AB.indexOf(x)));
export const full = (c) => c.length === DEEP && c.every((v) => v === c[0]), over = (t) => t.every((c) => !c.length || full(c)), count = (t) => t.filter(full).length;
export const run = (c) => { let n = 0; while (n < c.length && c[c.length - 1 - n] === c[c.length - 1]) n++; return n; };
export const can = (t, a, b, lock = []) => a !== b && !lock[a] && !lock[b] && t[a].length > 0 && !full(t[a]) && t[b].length < DEEP && (!t[b].length || t[b].at(-1) === t[a].at(-1));
export const pour = (t, a, b) => { const n = Math.min(run(t[a]), DEEP - t[b].length), o = t.map((c) => [...c]); for (let i = 0; i < n; i++) o[b].push(o[a].pop()); return { out: o, n }; };
// 쓸모 있는 수만 (한 색뿐인 컵을 빈 컵으로 옮기는 것은 헛수)
export const moves = (t, lock = []) => { const o = []; let blank = false; for (let b = 0; b < t.length; b++) { const e = !t[b].length && !lock[b]; if (e && blank) continue; if (e) blank = true; for (let a = 0; a < t.length; a++) if (can(t, a, b, lock) && !(e && run(t[a]) === t[a].length)) o.push([a, b]); } return o; };
// 잠금: lock[i] = 열리는 데 필요한 완성 컵 수
export const shutNow = (t, need) => need.map((n) => n > count(t));
// 푸는 차례를 찾는다. 짧은 답을 먼저 보려고 그럴듯한 수부터 본다. 못 찾으면 null
export function solve(t, need = [], most = 60000) {
  const seen = new Set(), key = (t) => t.map((c, i) => (need[i] ? i + ":" : "") + c.join("")).sort().join("/"), path = []; let left = most;
  const good = (t, [a, b]) => { const n = run(t[a]), e = DEEP - t[b].length; return (t[b].length ? 6 : 0) + (n === t[a].length ? 5 : 0) + (n <= e ? 3 : -4) + (t[b].length && run(t[b]) === t[b].length ? 3 : 0) + n; };
  const go = (t) => { if (over(t)) return true; const k = key(t); if (seen.has(k) || left-- < 0) return false; seen.add(k); for (const m of moves(t, shutNow(t, need)).sort((p, q) => good(t, q) - good(t, p))) { path.push(m); if (go(pour(t, ...m).out)) return true; path.pop(); } return false; };
  return go(t) ? path : null;
}
// 스무 개마다 가게가 바뀌고 새것: 21 가려진 주스 · 41 잠긴 컵 · 61 가려짐과 더 많은 색 · 81 모두
export const PLACE = ["바닷가 가게", "야자수 가게", "등대 가게", "산호 가게", "무지개 가게"];
export function plan(n) { const c = ((n - 1) / 20) | 0, i = (n - 1) % 20, big = n % 10 === 0; return { n, c, big, k: n < 3 ? 2 : n < 7 ? 3 : Math.min(12, [4, 5, 6, 8, 9][c] + ((i / 7) | 0) + (big ? 1 : 0)), blank: 2, hide: c === 1 || c >= 3, lock: c === 2 || c === 4 ? (big ? 2 : 1) : 0 }; }
// 별: par(답의 길이)보다 얼마나 더 따랐나. 컵을 하나 더 꺼내면 하나 줄어든다
export const stars = (mv, par, extra) => Math.max(1, (mv <= par * 1.25 + 2 ? 3 : mv <= par * 1.7 + 4 ? 2 : 1) - (extra ? 1 : 0));
