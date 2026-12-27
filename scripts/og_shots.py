"""링크 미리보기 그림: 곡마다, 스킨마다 실제 플레이어 화면을 찍어 og-cache/<곡키>-<스킨>.jpg 로 만든다.

공유 링크(s/<곡키>/<스킨>/)의 미리보기에 공유한 사람이 쓰던 스킨의 플레이어가 나오게 하려고 쓴다.
이미 찍은 그림은 다시 찍지 않는다 (파일 이름에 곡 버전값과 OGV 가 들어 있다). 스킨 디자인을 크게 바꿨으면 OGV 를 올린다.
GitHub Actions 배포 때 build_share_pages.py 앞에서 실행된다. 필요: pip install playwright pillow, playwright install chromium
"""
import asyncio
import functools
import http.server
import io
import json
import os
import pathlib
import re
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "og-cache"
OGV = "1"
REDO = {"basic": "b", "tube-dark": "c", "chart-light": "c", "amp-classic": "d", "chart-tape": "f", "chart-pod": "c", "chart-reel": "b", "wave-silver": "c"}  # 그 스킨만 다시 찍을 때 글자를 바꾼다
SIZE = 800


def song_id(src: str) -> str:
    h = 0x811C9DC5
    for c in src.encode("utf-8"):
        h = ((h ^ c) * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def skins() -> list[tuple[str, str]]:
    """index.html 의 SKINS 목록에서 (id, 대표색)."""
    text = (ROOT / "index.html").read_text(encoding="utf-8")
    return re.findall(r'\{ id: "([\w-]+)", name: .*?theme: "(#[0-9a-fA-F]{3,8})"', text)


def name(sid: str, skin: str, v: str) -> str:
    return f"{sid}-{skin}-{v}-{OGV}{REDO.get(skin, '')}.jpg"


def compose(shot: bytes, cover: pathlib.Path | None, theme: str, out: pathlib.Path) -> None:
    """찍은 플레이어 화면을 정사각형 그림 가운데에 놓는다 (양옆은 흐린 앨범 커버)."""
    from PIL import Image, ImageFilter, ImageOps
    player = Image.open(io.BytesIO(shot)).convert("RGB")
    bg = Image.new("RGB", (SIZE, SIZE), theme)
    if cover and cover.exists():
        with Image.open(cover) as c:
            blur = ImageOps.fit(c.convert("RGB"), (SIZE, SIZE)).filter(ImageFilter.GaussianBlur(28))
        bg = Image.blend(bg, blur, 0.55)
    pad = 28
    scale = min((SIZE - pad * 2) / player.width, (SIZE - pad * 2) / player.height)
    p = player.resize((max(1, round(player.width * scale)), max(1, round(player.height * scale))), Image.LANCZOS)
    x, y = (SIZE - p.width) // 2, (SIZE - p.height) // 2
    shadow = Image.new("RGBA", (p.width + 40, p.height + 40), (0, 0, 0, 0))
    shadow.paste((0, 0, 0, 110), (20, 24, p.width + 20, p.height + 20))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    bg.paste(shadow, (x - 20, y - 20), shadow)
    bg.paste(p, (x, y))
    bg.save(out, "JPEG", quality=84, optimize=True)


async def main() -> None:
    from playwright.async_api import async_playwright
    tracks = [t for t in json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"] if not t.get("locked")]
    sk = skins()
    OUT.mkdir(exist_ok=True)
    want = {name(song_id(t["src"]), s, t["v"]): (t, s, theme) for t in tracks for s, theme in sk}
    for old in OUT.glob("*.jpg"):  # 없어진 곡·옛 버전 그림은 지운다
        if old.name not in want:
            old.unlink()
    todo = [(n, *x) for n, x in want.items() if not (OUT / n).exists()]
    if os.environ.get("OG_ONLY"):  # 시험용: 제목에 이 글자가 든 곡만
        todo = [x for x in todo if os.environ["OG_ONLY"] in x[1]["title"]]
    print(f"미리보기 그림: {len(want)}장 중 새로 찍을 것 {len(todo)}장")
    if not todo:
        return
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    srv.handle_error = lambda *a: None  # 음악 파일 요청을 끊을 때 나는 연결 오류는 무시
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}/"
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel=os.environ.get("OG_CHANNEL") or None)
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        await ctx.add_init_script("try{localStorage.setItem('installDismissed','1')}catch(e){}")
        await ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())  # 바깥 요청(좋아요 수·음악 서버 등)은 막는다
        q: asyncio.Queue = asyncio.Queue()
        for x in todo:
            q.put_nowait(x)
        fails = []

        async def worker():
            pg = await ctx.new_page()
            await pg.route("**/*.{mp3,m4a,ogg,wav,flac}", lambda r: r.abort())
            while not q.empty():
                n, t, s, theme = q.get_nowait()
                sid = song_id(t["src"])
                try:
                    await pg.goto(f"{base}?song={sid}&skin={s}&shot=1", wait_until="load", timeout=30000)
                    await pg.evaluate("document.fonts.ready.then(() => 0)")
                    await pg.wait_for_function("(() => { const c = document.getElementById('cover'); return c && c.complete && !c.getAttribute('src').startsWith('data:'); })()", timeout=15000)
                    await pg.wait_for_timeout(700)
                    if s == "chart-talk":
                        await pg.wait_for_selector(".tk-msgs .tk-card", timeout=15000)
                        await pg.wait_for_timeout(500)
                    box = await pg.evaluate("""(() => {
                      if (document.documentElement.dataset.skin === 'chart-talk') return { x: 0, y: 0, width: innerWidth, height: innerHeight };
                      const r = (e) => e && e.getBoundingClientRect(), h = r(document.querySelector('header')), c = r(document.querySelector('.card'));
                      const top = Math.max(0, Math.min(h.top, c.top) + scrollY - 10), bottom = Math.max(h.bottom, c.bottom) + scrollY + 12;
                      return { x: 0, y: top, width: innerWidth, height: bottom - top };
                    })()""")
                    shot = await pg.screenshot(clip=box, full_page=True)
                    cover = ROOT / t["cover"] if t.get("cover") else None
                    compose(shot, cover, theme, OUT / n)
                except Exception as e:  # 한 장 실패해도 나머지는 계속 (그 링크는 앨범 커버로 미리보기)
                    fails.append(f"{t['title']} / {s}: {str(e).splitlines()[0][:120]}")
            await pg.close()

        await asyncio.gather(*(worker() for _ in range(4)))
        await browser.close()
    srv.shutdown()
    print(f"찍음 {len(todo) - len(fails)}장, 실패 {len(fails)}장")
    for f in fails:
        print(" -", f)


if __name__ == "__main__":
    asyncio.run(main())
    sys.exit(0)
