"""곡 비밀번호를 music/locks.json 에 넣을 해시로 바꾼다.

사용법:  python scripts/lock_hash.py 5600
출력된 값을 music/locks.json 에  "곡 제목": "출력값"  형태로 넣는다.
비밀번호 자체는 저장소에 남기지 않는다 (페이지는 입력값을 같은 방식으로 바꿔 비교한다).
"""
import hashlib
import sys

SALT = "naemain-lock:"  # index.html 의 LOCK_SALT 와 같아야 한다

if len(sys.argv) != 2:
    sys.exit("사용법: python scripts/lock_hash.py 비밀번호")
print(hashlib.sha256((SALT + sys.argv[1]).encode("utf-8")).hexdigest())
