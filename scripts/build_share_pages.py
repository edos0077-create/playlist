"""곡마다 공유용 페이지 s/<곡키>/index.html 과 미리보기 이미지 og/<곡키>.jpg 를 만든다.

카카오톡·문자 등 링크 미리보기는 페이지의 og 태그만 읽으므로(자바스크립트는 실행하지 않음)
곡 제목·프로듀서·앨범 커버를 담은 작은 페이지를 곡마다 미리 만들어 둔다.
사람이 열면 바로 그 곡만 재생하는 화면(/?song=곡키)으로 넘어간다.
build_playlist.py 다음에 실행한다 (GitHub Actions 배포 때 자동 실행).
"""
import html
import json
import pathlib
import shutil
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://playlist-6r3.pages.dev/"  # index.html 의 SITE_URL 과 같아야 한다
NAME = "Bunny Player"


def song_id(src: str) -> str:
    """index.html 의 likeKey 와 같은 FNV-1a 해시 (파일 경로 → 8자리 키)."""
    h = 0x811C9DC5
    for c in src.encode("utf-8"):
        h ^= c
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def make_og_image(cover: pathlib.Path, out: pathlib.Path) -> bool:
    """커버를 미리보기에 잘 맞는 800x800 JPG 로 (webp 를 못 읽는 앱이 있어서)."""
    try:
        from PIL import Image, ImageOps
    except ImportError:
        return False
    with Image.open(cover) as im:
        ImageOps.fit(im.convert("RGB"), (800, 800), Image.LANCZOS).save(out, "JPEG", quality=85, optimize=True)
    return True


tracks = json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"]
for d in ("s", "og"):
    shutil.rmtree(ROOT / d, ignore_errors=True)
    (ROOT / d).mkdir()

for t in tracks:
    sid = song_id(t["src"])
    image = SITE + "cover.jpg"
    if t.get("cover"):
        if make_og_image(ROOT / t["cover"], ROOT / "og" / f"{sid}.jpg"):
            image = f"{SITE}og/{sid}.jpg?v={t['v']}"
        else:
            image = SITE + urllib.parse.quote(t["cover"])
    desc = f"Producer. {t['producer']}" if t.get("producer") else NAME
    if t.get("locked"):
        desc += " · 🔒 비밀번호가 필요한 곡"
    url = f"{SITE}s/{sid}/"
    e = lambda s: html.escape(s, quote=True)
    page = f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(t['title'])} · {e(NAME)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="music.song">
<meta property="og:site_name" content="{e(NAME)}">
<meta property="og:title" content="{e(t['title'])}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{e(image)}">
<meta property="og:image:width" content="800">
<meta property="og:image:height" content="800">
<meta property="og:url" content="{e(url)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{SITE}cover.jpg">
<script>location.replace("{SITE}?song={sid}");</script>
</head>
<body style="background:#1457D9;color:#FFF3D8;font-family:sans-serif;text-align:center;padding:40px">
<p><a style="color:#FFD63E" href="{SITE}?song={sid}">{e(t['title'])} 듣기</a></p>
</body>
</html>
"""
    (ROOT / "s" / sid).mkdir()
    (ROOT / "s" / sid / "index.html").write_text(page, encoding="utf-8")

print(f"공유 페이지: {len(tracks)}곡 (s/, og/)")
