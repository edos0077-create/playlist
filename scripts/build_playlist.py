"""music/ 폴더의 음악 파일을 읽어 playlist.json 과 songs.json 을 만든다.

playlist.json: 이 사이트가 쓰는 전체 목록 (잠긴 곡 포함)
songs.json:    메타버스 등 외부용 목록 (잠긴 곡과 metaverse_hidden.json 의 곡 제외, 전체 주소)

정렬: 저장소에 처음 추가된 시각 순(새 곡은 맨 뒤), 같은 시각이면 파일명 순.
GitHub Actions 배포 때마다 자동 실행되므로 직접 돌릴 필요는 없다.
"""
import hashlib
import json
import pathlib
import subprocess
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
MUSIC = ROOT / "music"
EXTS = {".mp3", ".m4a", ".aac", ".ogg", ".oga", ".wav", ".flac", ".opus", ".webm"}
SITE = "https://playlist-6r3.pages.dev/"  # index.html 의 SITE_URL 과 같아야 한다
AUDIO = "https://edos0077-create.github.io/playlist/"  # index.html 의 AUDIO_BASE (구간 이동 지원)
MOVED = {"71520fd8"}  # index.html 의 PLAY_MOVED 와 같아야 한다: 새 카운터(p1224-)로 옮긴 곡
PLAYED = "https://abacus.jasoncameron.dev/hit/naemain-playlist-k7q2/p-"  # index.html 의 LIKE_API·LIKE_NS·playKey 와 같아야 한다


def song_id(src: str) -> str:
    """index.html 의 songId 와 같은 FNV-1a 해시."""
    h = 0x811C9DC5
    for c in src.encode("utf-8"):
        h = ((h ^ c) * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def added_time(path: pathlib.Path, follow: bool = True) -> int:
    try:
        out = subprocess.run(
            ["git", "log", "--diff-filter=A", *(["--follow"] if follow else []), "--format=%at", "--", str(path)],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout.split()
        return int(out[-1]) if out else 2**62
    except Exception:
        return 2**62  # git 이 없으면 파일명 순으로만 정렬


# 곡 제목 → 프로듀서 이름 (music/producers.json)
pf = MUSIC / "producers.json"
producers = json.loads(pf.read_text(encoding="utf-8")) if pf.exists() else {}
# 잠긴 곡 제목 → 원래 경로·추가 시각 (music/locks.json, scripts/lock_song.py 가 만든다)
lf = MUSIC / "locks.json"
locks = json.loads(lf.read_text(encoding="utf-8")) if lf.exists() else {}

def modified_time(path: pathlib.Path) -> int:
    """곡을 처음 올린 뒤 내용(음원·가사)을 마지막으로 고친 시각. 이름만 바꾼 것은 치지 않는다. 없으면 0."""
    try:
        out = subprocess.run(["git", "log", "--follow", "--diff-filter=M", "-1", "--format=%at", "--", str(path)],
                             cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
        return int(out[0]) if out else 0
    except Exception:
        return 0


files = [p for p in MUSIC.iterdir() if p.is_file() and p.suffix.lower() in EXTS | {".locked"} and not p.stem.endswith(".mr")]  # 곡이름.mr.m4a 는 노래방 반주
for p in files:  # 잠근 곡의 원본이 실수로 함께 올라가는 것을 막는다
    if p.suffix != ".locked" and p.stem in locks:
        sys.exit(f"잠긴 곡의 원본이 music 폴더에 있어요: {p.name} (scripts/lock_song.py 로 암호화하세요)")
    if p.suffix == ".locked" and p.stem not in locks:
        sys.exit(f"music/locks.json 에 없는 잠긴 곡이에요: {p.name}")
added = {p: locks[p.stem].get("added", 2**62) if p.suffix == ".locked" else added_time(p) for p in files}
# 이름을 바꾼 곡끼리 처음 추가 시각이 같으면, 지금 이름이 먼저 생긴 곡을 앞에 둔다
files.sort(key=lambda p: (added[p], added_time(p, follow=False), p.name))

tracks = []
for p in files:
    locked = p.suffix == ".locked"
    t = {"title": p.stem, "src": locks[p.stem]["src"] if locked else f"music/{p.name}"}
    if added[p] < 2**62:
        t["added"] = added[p]  # 업데이트순 정렬용 (처음 올린 시각)
    if producers.get(p.stem):
        t["producer"] = producers[p.stem]
    if not locked:  # 수정곡 안내용: 음원이나 가사를 고친 시각 (처음 올린 뒤 10분 넘게 지나서 고친 것만)
        lrc0 = p.with_suffix(".lrc")
        mt = max(modified_time(p), modified_time(lrc0) if lrc0.exists() else 0)
        if mt and mt > t.get("added", 0) + 600:
            t["updated"] = mt
    if locked:
        t["locked"] = f"music/{p.name}"  # 암호화된 파일 (src 의 원본은 없다)
    lrc = p.with_suffix(".lrc")  # 같은 이름의 가사 파일이 있으면 연결
    if lrc.exists():
        t["lrc"] = f"music/{lrc.name}"
    for ext in (".jpg", ".jpeg", ".png", ".webp"):  # 같은 이름의 이미지 = 앨범 커버
        img = p.with_suffix(ext)
        if img.exists():
            t["cover"] = f"music/{img.name}"
            break
    # 곡·가사·커버 내용으로 만든 짧은 버전 값: 파일을 바꾸면 브라우저가 새로 받는다
    h = hashlib.sha1()
    for key in ("locked" if locked else "src", "lrc", "cover"):
        if key in t:
            h.update((ROOT / t[key]).read_bytes())
    t["v"] = h.hexdigest()[:8]
    tracks.append(t)
# 메타버스 목록에서 뺄 곡 제목 (music/metaverse_hidden.json)
hf = MUSIC / "metaverse_hidden.json"
hidden = set(json.loads(hf.read_text(encoding="utf-8"))) if hf.exists() else set()
for title in sorted(hidden - {t["title"] for t in tracks}):
    print(f"주의: metaverse_hidden.json 의 '{title}' 곡이 music 폴더에 없어요 (제목을 확인하세요)")
for t in tracks:
    if t["title"] in hidden:
        t["metaHidden"] = True  # 다른 사이트 안에서 열린 플레이어도 이 곡을 뺀다

(ROOT / "playlist.json").write_text(
    json.dumps({"tracks": tracks}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)

def url(base: str, t: dict, key: str) -> str:
    return f"{base}{urllib.parse.quote(t[key])}?v={t['v']}" if key in t else ""


songs = [{
    "id": song_id(t["src"]), "title": t["title"], "producer": t.get("producer", ""),
    "audio": url(AUDIO, t, "src"), "cover": url(SITE, t, "cover") or SITE + "cover.jpg",
    "lyrics": url(SITE, t, "lrc"), "added": t.get("added", 0),
    "played": (PLAYED[:-2] + "p1224-" if song_id(t["src"]) in MOVED else PLAYED) + song_id(t["src"]),  # 20초 이상 들었을 때 한 번 부르면 재생 횟수가 1 늘어난다
} for t in tracks if "locked" not in t and t["title"] not in hidden]
(ROOT / "songs.json").write_text(json.dumps({"songs": songs}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"playlist.json: {len(tracks)} tracks, songs.json: {len(songs)} songs")
for t in tracks:
    print(" -", t["title"], f"[{t.get('producer', '-')}]", "(가사)" if "lrc" in t else "",
          "(커버)" if "cover" in t else "", "(잠금)" if "locked" in t else "")
