// 홈 화면 검사: 노래 듣기 · 묶음 고르기 · 플레이어로 넘어가기 · 뒤로 가기. 서버를 켜고 저장소 맨 위에서 node scripts/arcade-test/home.mjs
import { raw, O } from "./common.mjs"; let bad = 0, n = 0; const ok = (s, v, x = "") => { n++; if (!v) bad++; console.log(v ? "  맞음" : "✗ 틀림", s, v ? "" : JSON.stringify(x)); };
const b = await raw.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const run = async (name, w, h) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", hasTouch: w < 900 }); await c.route(/abacus/, (r) => r.fulfill({ json: { value: 3 } })); const p = await c.newPage(), errs = []; p.setDefaultTimeout(8000); p.on("pageerror", (e) => errs.push(e.message)); const good = (s, v, x) => ok(`${name} ${s}`, v, x);
  const S = () => p.evaluate(() => { const K = homeKit, A = K.audio, c = K.cur(); return { home: !skinSheet.hidden, pods: skinSheet.classList.contains("pods"), cur: c >= 0 ? K.tracks()[c].title.replaceAll("_", " ") : "", show: hmTitle.textContent, on: !A.paused, t: A.currentTime, order: K.order().length, play: hmPlay.getAttribute("aria-label"), live: hmLive.hidden ? "" : hmLive.textContent, chip: document.querySelector('.hm-chips [aria-pressed="true"]')?.dataset.m || "", now: nowTitle.textContent.replaceAll("_", " ") }; });
  const tap = async (q, ms = 700) => { await p.click(q); await p.waitForTimeout(ms); };
  try {
    await p.goto(O + "/index.html"); await p.waitForSelector(".hm-card"); await p.waitForTimeout(900); let s = await S(); const first = s.show;
    good("처음에는 새 노래가 멈춰 있다", s.home && !s.on && s.chip === "new" && first && !s.cur, s);
    good("재생 단추가 가려지지 않는다", await p.evaluate(() => { const r = hmPlay.getBoundingClientRect(); return hmPlay.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 6)); }));
    await tap("#hmNext"); s = await S(); good("멈춘 채 넘기면 소리 없이 넘어간다", s.show !== first && !s.on, s); await tap("#hmPrev");
    await tap("#hmPlay", 1500); s = await S(); good("누르면 그 노래가 나온다", s.on && s.cur === first && s.home && s.play === "멈추기", s); good("새 노래 10곡만 이어진다", s.order === 10, s.order);
    await tap("#hmNext", 1200); s = await S(); good("듣는 중 다음 곡", s.on && s.cur === s.show && s.cur !== first, s); const second = s.cur;
    await tap("#hmPrev", 1200); s = await S(); good("듣는 중 이전 곡", s.on && s.cur === first && s.show === first, s);
    await p.evaluate(() => { homeKit.audio.dispatchEvent(new Event("ended")); }); await p.waitForTimeout(1200); s = await S(); good("노래가 끝나면 다음 노래로 화면도 따라간다", s.cur === second && s.show === second, s);
    await tap('[data-m="hot"]'); s = await S(); good("다른 묶음을 봐도 듣던 노래는 안 끊긴다", s.on && s.cur === second && s.chip === "hot" && (s.show === second || s.live.includes(second)), s);
    good("듣던 노래가 새 묶음에 있으면 순서도 바뀐다", !!s.live || await p.evaluate(() => homeKit.order().every((i) => [...homeKit.tracks()].map((t, k) => [homeKit.plays(t), k]).filter((x) => x[1] === i).length === 1) && homeKit.order().length === 10));
    if (s.live) { await tap("#hmLive"); s = await S(); good("지금 나오는 노래로 돌아온다", s.show === second && !s.live, s); }
    await p.evaluate(() => { hmSeek.value = 500; hmSeek.dispatchEvent(new Event("input")); hmSeek.dispatchEvent(new Event("change")); }); await p.waitForTimeout(700); good("물결을 눌러 옮긴다", await p.evaluate(() => Math.abs(homeKit.audio.currentTime / homeKit.audio.duration - 0.5) < 0.05));
    await tap("#hmPlay"); s = await S(); good("멈추기", !s.on && s.play === "재생", s);
    await tap("#hmLike", 300); good("좋아요", await p.getAttribute("#hmLike", "aria-pressed") === "true"); await tap("#hmLike", 300); good("좋아요 취소", await p.getAttribute("#hmLike", "aria-pressed") === "false");
    await tap("#hmRep", 300); good("반복은 플레이어와 같이 바뀐다", await p.getAttribute("#hmRep", "aria-pressed") === "true" && await p.getAttribute("#repeat", "aria-pressed") === "true"); for (let i = 0; i < 4; i++) await tap("#hmRep", 60);
    await tap("#hmMix", 300); good("섞어 듣기", await p.getAttribute("#hmMix", "aria-pressed") === "true"); await tap("#hmMix", 300);
    await tap('[data-m="all"]'); await tap("#hmPlay", 1000); s = await S(); good("전체 듣기", s.on && s.order >= 30, s);
    await tap('[data-m="best"]', 1500); s = await S(); good("하이라이트", s.on && s.chip === "best" && s.cur === s.show && await p.evaluate(() => homeKit.state().hl), s); const hl = s.cur; await tap("#hmNext", 1200); s = await S(); good("하이라이트 다음 곡", s.on && s.cur !== hl && s.cur === s.show && s.chip === "best", s);
    await tap('[data-m="new"]'); good("새 노래로 돌아오면 하이라이트가 꺼진다", !(await p.evaluate(() => homeKit.state().hl)));
    await tap(".hm-prods button >> nth=0", 1500); s = await S(); good("프로듀서를 누르면 그 노래들이 나온다", s.on && s.cur === s.show && s.order > 5 && s.order < 30, s);
    const box = await p.locator("#hmStage").boundingBox(), y = box.y + box.height / 2; await p.evaluate(() => { document.querySelector(".skin-panel").scrollTop = 0; }); await p.waitForTimeout(600); const x0 = box.x + box.width / 2, bb = await p.locator("#hmStage").boundingBox(), yy = bb.y + bb.height / 2; const was = (await S()).cur; await p.mouse.move(x0, yy); await p.mouse.down(); await p.mouse.move(x0 - 60, yy, { steps: 4 }); await p.mouse.move(x0 - 110, yy, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(1200); s = await S(); good("앨범을 밀면 다음 곡", s.home && s.cur !== was && s.cur === s.show, s);
    await p.keyboard.press("Tab"); await p.evaluate(() => document.activeElement.blur()); const on0 = (await S()).on; await p.keyboard.press("Space"); await p.waitForTimeout(400); good("스페이스로 멈추고 튼다", (await S()).on !== on0);
    s = await S(); await tap("#skinClose", 900); let q = await S(); good("크게 보기를 누르면 같은 노래로 플레이어가 열린다", !q.home && q.now === s.show, q);
    await p.goBack(); await p.waitForTimeout(900); q = await S(); if (q.pods) { await p.goBack(); await p.waitForTimeout(900); q = await S(); } good("뒤로 가면 홈, 같은 노래", q.home && !q.pods && q.show === s.show, q);
    await tap('.skin-opt[data-skin="tube-dark"]', 900); q = await S(); good("모양을 고르면 바로 열린다", !q.home && await p.evaluate(() => document.documentElement.dataset.skin) === "tube-dark", q); await p.goBack(); await p.waitForTimeout(900); q = await S(); good("다시 홈, 고른 모양 표시", q.home && await p.textContent("#skinNow") === "유튜브", q);
    await tap('.skin-opt[data-skin="chart-pod"]', 900); q = await S(); good("아이팟은 세대 고르기가 열린다", q.pods && await p.isVisible("#podRow") && !(await p.isVisible("#hmHero")) && !(await p.isVisible(".hm-nav")), q); await tap("#podBack", 900); q = await S(); good("고르기에서 뒤로", q.home && !q.pods, q);
    if (w < 900) { await tap('.hm-nav [data-go="games"]', 1200); good("아래 메뉴로 게임", await p.evaluate(() => { const r = document.querySelector(".hm-games").getBoundingClientRect(); return r.top > -5 && r.top < 200 && document.querySelector('.hm-nav [aria-current]').dataset.go === "games"; })); await tap('.hm-nav [data-go="top"]', 1000); good("아래 메뉴로 홈", await p.evaluate(() => document.querySelector(".skin-panel").scrollTop === 0)); }
    await tap("#skinApp", 300); good("앱 설치 안내", await p.isVisible("#skinTip")); await tap("#skinApp", 300);
    for (const [id, u] of [["cubeDoor", "cube"], ["krkDoor", "karaoke"]]) { await p.click("#" + id); await p.waitForURL(new RegExp(u)); await p.goBack(); await p.waitForTimeout(1500); q = await S(); good(`${u} 에 갔다 오면 홈`, q.home, q); }
    await tap("#hmAll", 900); q = await S(); good("모두 보기는 노래 목록을 연다", !q.home, q);
  } catch (e) { good("끝까지 돌았다", false, e.message.slice(0, 300)); }
  good("오류 없음", !errs.length, errs); await c.close();
};
await Promise.all([run("웹", 1280, 900), run("앱", 390, 844), run("작은 앱", 360, 640)]); await b.close(); console.log(bad ? `틀림 ${bad}/${n}` : `모두 맞음 ${n}`); process.exit(bad ? 1 : 0);
