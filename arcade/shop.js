// 바니 상점: 게임으로 모은 포인트로 곡과 히어로 의상을 연다. 포인트와 산 것은 play.js 가 계정에 맡긴다. 그림은 arcade/shop/
export const WEAR = [["기본", "처음부터 입고 있어요"], ["우주", "별빛 응원단"], ["해적", "보물섬 응원단"], ["한복", "달맞이 응원단"], ["스키", "눈꽃 응원단"]];
export default function shop(src) {
  const { $, el, note, art, up, has, LOCK, hear, hush, dress, cheer, repaint } = src; const P = window.Play, open = (s) => has(s) && P.has(s.id); let tab = new URLSearchParams(location.search).get("tab") === "s" ? "s" : "w"; const won = (n) => `${n.toLocaleString()}P`, img = (s, alt = "") => { const i = new Image(); i.src = s; i.alt = alt; return i; };
  const purse = () => $("purse").replaceChildren(img("arcade/shop/coin.webp?v=1", "모은 포인트"), el("b", won(P.points())));
  const locked = () => src.songs.filter((s) => LOCK.has(s.id) || !P.has(s.id) || P.owns("s:" + s.id)); // 오락실에서 잠긴 곡과 바니 비트에서만 잠긴 곡
  const look = (n) => { const i = el("i", null, "look"); i.style.backgroundImage = `url(arcade/team${n || ""}.webp?v=1)`; return i; };
  const tag = (t, on, f) => { const b = el("button", t, on ? "tag on" : "tag"); b.onclick = f; return b; };
  function show() {
    purse(); $("shopT").replaceChildren(...[["w", "의상"], ["s", "곡"]].map(([k, t]) => { const b = el("button", t); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === tab)); b.onclick = () => { if (tab === k) return; tab = k; hush(); show(); $("goods").scrollTop = 0; }; return b; }));
    const G = $("goods"), y = G.scrollTop; G.className = tab === "w" ? "wear" : "disc";
    if (tab === "w") G.replaceChildren(...WEAR.map(([name, sub], n) => { const c = el("div", null, "good"), now = P.wear() === n, own = !n || P.owns("w:" + n); c.append(look(n), el("b", name), el("small", sub), now ? el("em", "입는 중") : own ? tag("입기", true, () => { P.wear(n); dress(); show(); note(`${name} 의상으로 갈아입었어요`); }) : tag(won(P.price("w:")), false, () => ask("w:" + n))); if (now) c.classList.add("now"); return c; }));
    else { const l = locked(), left = l.filter((s) => !open(s)); if (!src.songs.length) return G.replaceChildren(el("p", "곡을 불러오는 중이에요")); G.replaceChildren(el("p", left.length ? `아직 열지 않은 곡이 ${left.length}곡 있어요. 표지를 누르면 미리 들어요` : "모든 곡을 열었어요!"), ...[...left, ...l.filter(open)].map((s) => { const c = el("div", null, "good"), b = el("button", null, "cv"); b.setAttribute("aria-label", `${s.name} 미리 듣기`); const i = img(art(s)); i.loading = "lazy"; b.append(i); b.onclick = () => { hear(s, () => !$("shop").hidden); note(`♪ ${s.name}`); }; c.append(b, el("b", s.name), el("small", has(s) && !open(s) ? "바니 비트에서 열려요" : s.producer || ""), open(s) ? el("em", "열려 있어요") : tag(won(P.price("s:")), false, () => ask("s:" + s.id, s))); return c; })); }
    G.scrollTop = y;
  }
  const close = () => { $("buy").hidden = true; };
  function ask(k, s) { // 사기 전에 한 번 묻는다. 모자라면 얼마나 더 모아야 하는지 알려 준다
    const song = k[0] === "s", w = +k.slice(2), name = song ? s.name : `${WEAR[w][0]} 의상`, cost = P.price(k), have = P.points(), c = el("div", null, "card"), r = el("div", null, "r"), x = el("button", have < cost ? "알겠어요" : "그만두기"); x.id = "buyX"; x.onclick = close;
    const m = el("p", null, "coin"); m.append(img("arcade/shop/coin.webp?v=1"), el("b", won(cost)), el("small", `내 포인트 ${won(have)}`)); c.append(song ? img(art(s)) : look(w), el("h2", name), m, el("p", have < cost ? `${won(cost - have)} 더 모으면 열 수 있어요. 게임을 한 판 하면 점수에 따라 100P까지 받아요` : song ? (has(s) ? "이 곡을 열까요? 바니 비트에서도 할 수 있어요" : "이 곡을 열까요? 모든 게임에서 열려요") : "이 의상을 살까요? 리듬 히어로의 토끼 응원단이 갈아입어요")); r.append(x);
    if (have >= cost) { const b = el("button", song ? "열기" : "사기", "big"); b.onclick = () => { if (!P.buy(k)) return ask(k, s); if (!song) P.wear(w); close(); dress(); cheer(); repaint(); if (!$("shop").hidden) show(); note(song ? `🔓 ${name} 곡이 열렸어요!` : `${name}을 샀어요! 바로 입혔어요`); }; r.append(b); } c.append(r); $("buy").replaceChildren(c); $("buy").hidden = false; r.lastChild.focus({ preventScroll: true });
  }
  $("shopX").onclick = () => { hush(); up(""); };
  return { show, ask };
}
