"""곡을 비밀번호로 암호화해서 잠근다 (비밀번호 없이는 파일을 받아도 들을 수 없다).

사용법:  pip install cryptography
         python scripts/lock_song.py "곡 제목"        (비밀번호는 실행하면 물어본다)

music/곡 제목.mp3 와 .lrc 를 music/곡 제목.locked 하나로 바꾸고 원본은 지운다.
원본은 저장소 밖에 따로 보관할 것. 비밀번호를 바꾸려면 원본을 music 에 다시 넣고
커밋하지 않은 채로 이 스크립트를 한 번 더 실행한다.

주의: 공개 저장소에 이미 올린 적이 있는 곡은 예전 커밋에 원본이 남아 있다.

파일 형식: "PLK1" | 반복 횟수(4바이트) | salt(16) | iv(12) | AES-256-GCM 암호문
암호문 내용: JSON 길이(4바이트) | JSON {mime, lrc} | 음악 파일
"""
import getpass
import json
import os
import pathlib
import subprocess
import sys

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ROOT = pathlib.Path(__file__).resolve().parent.parent
MUSIC = ROOT / "music"
MIME = {".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".oga": "audio/ogg",
        ".wav": "audio/wav", ".flac": "audio/flac", ".opus": "audio/ogg", ".webm": "audio/webm"}
ITERATIONS = 600_000
MIN_LENGTH = 4
SAFE_LENGTH = 12  # 암호화된 파일은 누구나 받을 수 있어서 이보다 짧으면 프로그램으로 금방 알아낼 수 있다


def encrypt(password: str, plain: bytes) -> bytes:
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(hashes.SHA256(), 32, salt, ITERATIONS).derive(password.encode("utf-8"))
    return b"PLK1" + ITERATIONS.to_bytes(4, "big") + salt + iv + AESGCM(key).encrypt(iv, plain, None)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit('사용법: python scripts/lock_song.py "곡 제목"')
    title = sys.argv[1]
    audio = next((p for p in MUSIC.iterdir() if p.stem == title and p.suffix.lower() in MIME), None)
    if not audio:
        sys.exit(f"music 폴더에 '{title}' 음악 파일이 없어요")
    password = (os.environ.get("LOCK_PASSWORD") or getpass.getpass("비밀번호: ")).strip()
    if len(password) < MIN_LENGTH:
        sys.exit(f"비밀번호는 {MIN_LENGTH}자 이상이어야 해요")
    if len(password) < SAFE_LENGTH:
        print(f"주의: {SAFE_LENGTH}자보다 짧은 비밀번호는 작정한 사람이 금방 알아낼 수 있어요")

    lf = MUSIC / "locks.json"
    locks = json.loads(lf.read_text(encoding="utf-8")) if lf.exists() else {}
    old = locks.get(title)
    entry = {"src": f"music/{audio.name}"}  # 공유 링크·좋아요 키가 이 경로로 만들어진다
    if isinstance(old, dict) and "added" in old:
        entry["added"] = old["added"]
    else:
        out = subprocess.run(["git", "log", "--diff-filter=A", "--follow", "--format=%at", "--", str(audio)],
                             cwd=ROOT, capture_output=True, text=True).stdout.split()
        if out:
            entry["added"] = int(out[-1])

    lrc = audio.with_suffix(".lrc")
    head = json.dumps({"mime": MIME[audio.suffix.lower()],
                       "lrc": lrc.read_text(encoding="utf-8-sig") if lrc.exists() else ""}, ensure_ascii=False).encode("utf-8")
    plain = len(head).to_bytes(4, "big") + head + audio.read_bytes()
    (MUSIC / f"{title}.locked").write_bytes(encrypt(password, plain))
    locks[title] = entry
    lf.write_text(json.dumps(locks, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    audio.unlink()
    lrc.unlink(missing_ok=True)
    print(f"잠금 완료: music/{title}.locked (원본 음악·가사 파일은 지웠어요)")


if __name__ == "__main__":
    main()
