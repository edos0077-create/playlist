// 홈 화면과 오락실의 바니 큐브 칸: 잘리거나 겹치지 않고, 누르면 게임이 열리고, 뒤로 가면 돌아온다
import { chromium, O } from "./common.mjs";
const b = await chromium.launch({ channel: process.env.CH || "msedge" }); let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "통과" : "실패", n, v ? "" : x); };
await Promise.all([["폰", 412, 892], ["작은폰", 360, 640], ["가로폰", 880, 400], ["태블릿", 800, 1280], ["PC", 1440, 860]].map(async ([n, width, height]) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => ok(n + " 오류 없음", false, e.message));
  const look = (sel, all) => p.evaluate(async ([sel, all]) => {
    const q = document.querySelector(sel), im = q.querySelector("img"); q.scrollIntoView({ block: "nearest" }); await im.decode(); const r = (e) => e.getBoundingClientRect(), a = r(q), i = r(im), hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2);
    const over = [...document.querySelectorAll(all)].filter((e) => e !== q).filter((e) => { const c = r(e); return c.width && Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1; }).length;
    return { size: a.width > 60 && a.height > 28, inside: a.left >= -1 && a.right <= innerWidth + 1 && a.top >= -1 && a.bottom <= innerHeight + 1, logo: i.width > 30 && i.height > 18, hit: q.contains(hit), over, box: [a.x, a.y, a.width, a.height].map(Math.round).join() };
  }, [sel, all]);
  const good = (w, v) => ok(`${n} ${w}: 보이고 안 잘리고 안 겹침`, v.size && v.inside && v.logo && v.hit && !v.over, JSON.stringify(v));
  await p.goto(O + "/index.html#home"); await p.waitForSelector("#cubeDoor", { state: "visible" }); await p.waitForTimeout(600); good("홈", await look("#cubeDoor", ".fun > a, .solo > *, .skin-opt, .skin-close"));
  await p.click("#cubeDoor"); await p.waitForURL(/cube/); await p.waitForSelector("#title"); ok(n + " 홈에서 누르면 큐브", true); await p.goBack(); await p.waitForSelector("#cubeDoor", { state: "visible" }); ok(n + " 뒤로 가면 홈", true);
  await p.goto(O + "/arcade.html"); await p.waitForTimeout(1200); const m = p.locator(".gm.cube"); if (!(await m.isVisible())) await p.mouse.click(width / 2, height / 2); await m.waitFor({ state: "visible" }); await p.waitForTimeout(900); good("오락실", await look(".gm.cube", ".gm"));
  await m.click(); await p.waitForURL(/cube/); await p.waitForSelector("#title"); ok(n + " 오락실에서 누르면 큐브", true);
}).map((q) => q.catch((e) => ok("끝까지 감", false, e.message.slice(0, 300)))));
await b.close(); process.exit(bad ? 1 : 0);
