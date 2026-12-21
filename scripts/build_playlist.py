"""music/ 폴더의 음악 파일을 읽어 playlist.json 을 만든다.

정렬: 저장소에 처음 추가된 시각 순(새 곡은 맨 뒤), 같은 시각이면 파일명 순.
GitHub Actions 배포 때마다 자동 실행되므로 직접 돌릴 필요는 없다.
"""
import hashlib
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
MUSIC = ROOT / "music"
EXTS = {".mp3", ".m4a", ".aac", ".ogg", ".oga", ".wav", ".flac", ".opus", ".webm"}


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
# 곡 제목 → 비밀번호 해시 (music/locks.json, 해시는 scripts/lock_hash.py 로 만든다)
lf = MUSIC / "locks.json"
locks = json.loads(lf.read_text(encoding="utf-8")) if lf.exists() else {}

files = [p for p in MUSIC.iterdir() if p.is_file() and p.suffix.lower() in EXTS]
added = {p: added_time(p) for p in files}
# 이름을 바꾼 곡끼리 처음 추가 시각이 같으면, 지금 이름이 먼저 생긴 곡을 앞에 둔다
files.sort(key=lambda p: (added[p], added_time(p, follow=False), p.name))

tracks = []
for p in files:
    t = {"title": p.stem, "src": f"music/{p.name}"}
    if added[p] < 2**62:
        t["added"] = added[p]  # 업데이트순 정렬용 (처음 올린 시각)
    if producers.get(p.stem):
        t["producer"] = producers[p.stem]
    if locks.get(p.stem):
        t["lock"] = locks[p.stem]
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
    for key in ("src", "lrc", "cover"):
        if key in t:
            h.update((ROOT / t[key]).read_bytes())
    t["v"] = h.hexdigest()[:8]
    tracks.append(t)
(ROOT / "playlist.json").write_text(
    json.dumps({"tracks": tracks}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(f"playlist.json: {len(tracks)} tracks")
for t in tracks:
    print(" -", t["title"], f"[{t.get('producer', '-')}]", "(가사)" if "lrc" in t else "",
          "(커버)" if "cover" in t else "", "(잠금)" if "lock" in t else "")
