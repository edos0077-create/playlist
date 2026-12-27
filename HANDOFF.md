# 인수인계 (2026-12-26)

새 세션에서 이어서 작업하기 위한 문서. 이 저장소와 사이트는 **누구나 볼 수 있으므로** 비밀번호·키·개인 정보는 여기에 적지 않는다.

- 사이트: https://playlist-6r3.pages.dev/ (Bunny Player, 노래 플레이어)
- 저장소: `edos0077-create/playlist`
- 작업 브랜치: `claude/protect-locked-metaverse` → 같은 커밋을 `main` 에도 푸시한다. **`main` 푸시 = 바로 배포** (GitHub Actions + Cloudflare Pages, 2~8분)
- 이 문서를 쓸 때 두 브랜치는 같은 커밋이고, 올리지 않은 작업은 없다

## 지금까지 한 일

### 바니 오락실 (`/arcade`), 최근 작업
| 게임 | 주소 | 내용 |
|---|---|---|
| 바니 리듬 히어로 | `/arcade#tap` | 원을 박자에 맞춰 누르고, 길을 따라가고, 원판을 돌린다. 세 막짜리 이야기와 응원 게이지 |
| 바니 둥둥 | `/arcade#drum` | 쿵(가운데)·딱(테두리) 북 치기. 친 손의 북채가 내려온다 |
| 바니 비트 | `/rhythm` | 먼저 만든 리듬게임. 비밀번호로 잠겨 있고 오락실에는 포스터 링크만 있다 |

- 첫 화면(포스터 3장) → 곡 고르기 → 게임 → 결과. 휴대폰 뒤로 가기로 한 화면씩 돌아간다
- 순위표: 게임·곡·난이도마다 따로. 시범과 중간 실패는 올릴 수 없다
- **올라온 34곡 모두 이야기가 있다.** 글은 `arcade.js` 의 `STORY`, 그림은 `arcade/s1`~`s33`. 관리실의 밤(오소리, `s12`)은 두 곡이 함께 쓴다. 새로 올린 곡은 이야기 없이 나오다가, 아래 '새 이야기 넣는 법'대로 하면 켜진다
- 메뉴는 만화 칸 모양이다(굵은 먹선, 비뚤어진 모서리, 망점, 딱 떨어지는 그림자, 단계별 색). `arcade.css` 맨 아래에 모아 두었다. 제목 글꼴은 무료 공개 글꼴 블랙한산스(`fonts/arcade/title.woff2`), 작은 글자는 읽기 쉬운 예전 글꼴
- 응원단 새 옷 네 벌: `arcade/team1`(우주) `team2`(해적) `team3`(한복) `team4`(스키). `team.webp` 와 칸·자세가 같다. **아직 게임에 연결하지 않았다.** 상점에서 포인트로 사서 골라 입게 할 예정
- 두 게임의 배경은 10장(`stage`, `yard`, `back1`~`back8`) 가운데 판마다 무작위로 나온다. 둥둥은 바니 북일 때만 무작위고, 다른 북은 어울리는 곳만 나온다(`PLACE`: 우주 `back9`·`back4`, 해적 `back10`, 풍물 `back11`, 겨울 `back3`). 바로 앞판과 같은 것은 피한다(`arcade.js` 의 `BACK`). 거친 먹선, 강한 명암, 납작한 색의 힘 있는 만화책 느낌으로 맞춘다. 둥둥에 이야기 그림을 배경으로 쓰던 것은 흐려 보여서 뺐다. 마디 세로선은 사용자 요청으로 없앴고, 북채는 GPT 로 새로 받았다
- 결과와 순위표에 등급·메달 그림(`arcade/grade`)이 나온다
- 첫 화면의 뒤로 가기 단추는 스킨 선택으로 나가 버려서 사용자 요청으로 뺐다
- 원작 게임을 베끼지 않는다. 장르의 재미만 살리고 이름·캐릭터·이야기·그림은 우리 것으로 만든다

### 그 전에 한 일
플레이어 스킨들, 노래방, DJ 콘트롤러, 투표 페이지, 프로듀서 직접 올리기, 바니 비트. 플레이어 쪽 설명은 `README.md` 에 있다.

## 주요 파일
| 파일 | 하는 일 |
|---|---|
| `arcade.html` `arcade.css` `arcade.js` | 오락실 화면과 두 게임. 이야기 글은 `arcade.js` 의 `STORY` |
| `arcade/notes.js` | 노래 박자를 게임 노트로 바꾸는 규칙. **게임과 순위표 서버가 함께 쓴다** |
| `functions/rank.js` | 순위표 서버 (바니 비트 + 오락실). 판정 수를 다시 세어 거짓 점수를 거절 |
| `arcade/*.webp`, `arcade/s1`~, `arcade/grade` | 게임 그림, 이야기별 장면 |
| `rhythm/<곡 id>.json`, `rhythm/list.json` | 곡마다 박자. 새 곡은 배포 때 `scripts/charts.mjs` 가 만든다 |
| `rhythm.*` | 바니 비트 |
| `scripts/story_cut.py` | 이야기 그림 두 장을 장면 12개로 자르기 |
| `scripts/arcade-test/` | 시험 서버와 검사 7종 |

## 실행 방법
필요한 것: Git, Node 22 이상, Python 3.12 이상. 명령은 저장소 맨 위에서 실행한다.

```bash
git clone https://github.com/edos0077-create/playlist.git
cd playlist
git checkout claude/protect-locked-metaverse

python scripts/build_playlist.py             # playlist.json 만들기 (저장소에 없는 파일이라 처음에 꼭 필요)
node scripts/arcade-test/server.mjs          # http://127.0.0.1:8772/arcade.html
```

이미 받아 둔 폴더라면 `git fetch origin` 후 위 브랜치로 바꾸고 `git pull` 한다. 시험 서버는 기록을 메모리에만 두므로 진짜 순위표를 건드리지 않는다. 바니 비트의 게임 그림은 저장소에 없어서 시험 서버에서는 기본 모양으로 나온다.

검사 (시험 서버를 켠 채 다른 창에서):

```bash
npm i --no-save playwright && npx playwright install chromium   # 처음 한 번

node scripts/arcade-test/menu.mjs            # 통과 72
node scripts/arcade-test/play.mjs            # 통과 10
node scripts/arcade-test/slide.mjs           # 통과 2
node scripts/arcade-test/scratch.mjs         # 통과 8 (턴테이블, 콤보 30)
node scripts/arcade-test/kits.mjs            # 통과 20 (북 다섯)
node scripts/arcade-test/chang.mjs           # 통과 30 (챙·쾅, 박자 맞춰 주기)
node scripts/arcade-test/unlock.mjs          # 통과 81 (히어로·둥둥 난이도 해금)
node scripts/arcade-test/unlock-beat.mjs     # 통과 43 (바니 비트 난이도 해금)
node scripts/arcade-test/sticks.mjs          # 통과 12
node scripts/arcade-test/grade.mjs           # 통과 18 (둥둥 판정, 결과 숫자 줄)
node scripts/arcade-test/beat.mjs            # 통과 48 (바니 비트 자동 버튼. 순위 시험 전에 서버를 새로 켠다)
node scripts/arcade-test/rank.mjs            # 통과 49 (서버를 새로 켠 뒤)
node scripts/arcade-test/install.mjs         # 통과 55
node scripts/arcade-test/story.mjs           # 통과 6
node scripts/arcade-test/story.mjs a44789ed  # 통과 6
```

`play` 는 실제 시간으로 박자를 재므로 **한 번에 하나씩** 돌린다. 동시에 돌리면 박자가 밀려 실패할 수 있다.

배포:

```bash
git fetch origin main
git merge-base --is-ancestor origin/main HEAD   # 실패하면 먼저 origin/main 을 합친다 (사이트에서 곡을 올리면 main 이 앞서 간다)
git push origin HEAD:claude/protect-locked-metaverse
git push origin HEAD:main
```

푸시한 뒤 사이트에서 새 파일이 열리는지 확인하고 사용자에게 알린다.

## 새 이야기 넣는 법
1. 사용자가 GPT 로 그림 두 장을 만든다: 시작(2x2: intro a0 a1 a2), 결과(4x2: w0 w1 w2 great / l0 l1 l2 fail)
2. `python scripts/story_cut.py s3 시작.webp 결과.webp`
3. `arcade.js` 의 `STORY` 에 곡 id 로 글을 넣는다. `run`·`trip`·`end` 그림이 없으면 딱 한 잔만처럼 `endPic: "w2"` 를 쓴다
4. `arcade/notes.js` 의 `TALE` 에 같은 id 를 넣는다 (빠뜨리면 순위 올리기가 거절된다)
5. `arcade.html` 의 `arcade.js?v=`, `arcade.js` 안의 `notes.js?v=` 숫자를 올린다. 이미 있는 그림을 바꿀 때는 그 그림의 `?v=` 도 올린다
6. `story.mjs <곡 id>` 와 `rank.mjs` 로 검사

## 곡 고르는 화면
두 게임이 같은 뼈대(`#pick`)를 쓰고 모양만 `body[data-g]` 로 나눈다. 히어로는 만화가의 책상(만화 칸, 옆으로 넘기는 만화책 표지, 토끼 표정 스티커, 폭발 모양 시작 단추), 둥둥은 밤 축제(나무 팻말, 고른 단계까지 켜지는 등불, 큰북 시작 단추). 그림은 `arcade/menu/`. 시작 단추가 쉬지 않고 움직이면 자동 검사가 누르지 못하니 튄 뒤 멈추게 둔다.

## 재미 요소
- 히어로의 원판은 턴테이블(`arcade/lp.webp`, `arm.webp`)이다. 문지르면 그 순간의 노래를 손 빠르기로 앞뒤로 재생하고(`scratch`), 노래는 잠깐 작아진다. 반 박마다 방향을 바꾸면 더 빨리 찬다. 채워야 하는 양(`need`)과 점수 셈은 그대로라 순위표가 이어진다
- 히어로·둥둥은 1,000점 만점으로 보여 준다(`arcade.js` 의 `pt`). 저장과 순위표 안의 값은 예전처럼 100만 단위라서 기록이 이어진다.
- 응원단(`crowd1`~`crowd4`)은 고른 북에 맞춰 우주복·해적 옷·한복·겨울옷으로 바뀐다. 새 그림을 GPT 에 부탁할 때는 기준 그림(`drum`, `n0`, `crowd`, `back1`)을 함께 올리고 굵은 남색 먹선, 납작한 면 채색, 번짐 없음, 테두리는 매끈한 원이라고 자세히 적는다.
- 콤보 30마다 히어로는 필살 응원(게이지 +0.2), 둥둥은 축제 시간(꾸미기만). 점수에 영향이 없다

## 난이도 해금과 북
- 처음에는 쉬움만 열린다. 아무 곡이나 A(860점) 이상을 받으면 그 게임의 모든 곡에서 다음 단계가 열린다. 두 게임은 따로. 잠긴 단계도 골라서 시범은 볼 수 있다. 바니 비트도 같은 방식이며(A 는 870만 점, 기록 `rb2-best`) 자동을 켠 판은 해금에 치지 않는다. 해금 전에 해 본 단계는 열어 둔다. 기록(`arc-best`)으로 그때그때 셈하므로 따로 저장하는 것은 없다. 검사는 `common.mjs` 가 모든 단계를 열어 두고 시작한다
- 둥둥의 북 다섯(바니·우주·해적·풍물·겨울)은 북·북채·음표 그림(`arcade/drum*.webp`, `stick*.webp`, `n01~n14.webp`: 앞 숫자 0 쿵·1 딱, 뒤 숫자 북 번호)과 글자(우주는 뿅, 겨울은 띵)와 소리(`arcade/snd/`, `scripts/drum_kits.py`)가 한 벌이다. 지금은 모두 공짜로 고른다
- 둥둥의 챙(심벌, `arcade/snd/chang.wav`)은 `arcade.js` 의 `chang` 이 네 마디 첫 박 음표에 붙인다. 챙은 북 양옆 심벌(`cym*.webp`, S·L 키)을 쳐야 맞는다. 강한 박 음표(`big`)는 쾅(`kwang*.wav`)으로, 두 손으로 북 가운데를 0.1초 안에 함께 치면 맞고 한 손이면 배드다. 쉬움에는 쾅이 없다. 음표 자리와 점수는 그대로라 순위표가 이어진다
- 박자 점검(2026-12-27): 34곡의 음표를 실제 소리와 견주니 가운데 값 차이가 모두 0.02초 안이고 뒤로 가도 밀리지 않았다. 늘 늦거나 일찍 치면 결과 화면에서 박자를 맞춰 주는 단추가 나온다

## 남은 일
0. 사용자가 요청한 다음 일(순서대로): 게임을 하면 포인트를 얻는 상점(곡 해금, 의상 구매. 단계는 상점이 아니라 A 등급으로 연다. 가격과 처음부터 열어 둘 것은 사용자에게 먼저 묻는다) → 새 게임 바니 달리기, 바니 댄스, 바니 따라 하기
1. 새 곡이 올라오면 이야기 만들기. 사용자가 크롬의 ChatGPT 에 직접 요청하고 파일을 내려받아도 된다고 했다. 한꺼번에 많이 요청하면 사용 한도에 걸린다
2. 이야기를 새로 켜면 그 곡의 리듬 히어로 노트가 바뀐다 (쉬는 마디가 들어감). 바니 둥둥 노트는 그대로다
3. GPT 그림을 직접 만들게 연결할지(OpenAI API, 유료) 사용자가 아직 정하지 않았다. 키는 채팅에 붙이지 않게 한다
4. 사용자 의견을 기다리는 것: 게이지가 줄어드는 빠르기, 응원단 앞의 원이 잘 보이는지, 북 치는 느낌과 소리 크기
5. 바니 비트: 게임 그림 묶음 `rhythm.bunny` 를 관리자 페이지 → 리듬게임 → "2. 게임 그림 파일" 에 다시 올렸는지 확인되지 않음. 자동 버튼(휠 · FX · 4버튼)은 곡 고르는 화면과 조작판 아래 줄에 있고 곡 중간에도 켜고 끈다. 휠·FX 를 켠 기록은 순위표에 표시와 함께 따로 하나 남고, 4버튼을 한 번이라도 켠 판은 순위에 못 올린다(서버도 거절). 자동을 켠 판은 내 최고 기록에는 넣지 않는다. 그림 스킨을 입힌 모습은 시험 서버에서 볼 수 없어 확인하지 못했다
6. 좋다고 하면 할 것: 플레이어 스킨 화면에 오락실 입구 넣기

### 전달한 GPT 요청글
공통 앞부분: "첨부한 토끼들과 같은 그림체(굵은 남색 먹선, 선명한 색)로 만화 장면. 가로 1536 x 세로 1024, 모든 칸 같은 크기, 칸 사이는 흰 선, 표정은 크고 과장되게, 글자와 말풍선 금지". 시작 그림에는 `arcade/team.webp` 의 토끼들을, 결과 그림에는 시작 그림을 함께 첨부한다.

두 장을 한 장에 합쳐 그리는 일이 있으니 "1536x1024 이미지 두 장을 따로따로, 옷과 소품 색은 두 장이 똑같게" 라고 쓴다.

## 주의할 점
**사용자와 일하는 법**
- 한국어로, 개발 용어 없이 쉽게 설명한다. 휴대폰과 Windows PC 크롬을 쓴다
- **그림을 새로 만들거나 고칠 때는 항상 GPT 에 붙여 넣을 요청글을 써 준다.** 사용자가 그림을 올리면 맞춰 넣는다. 직접 그려서 대신하지 않는다
- 검사한 뒤 바로 배포해도 된다. 소리·손맛·실제 휴대폰은 직접 확인할 수 없으니 그렇게 말한다
- 너무 복잡하게 만들지 않는다. 기계 스킨에는 바깥에서 비치는 인위적인 빛을 넣지 않는다

**하면 안 되는 것**
- 비밀번호, API 키, GitHub 토큰을 채팅에서 묻거나 저장소에 넣지 않는다
- 강제 푸시(`--force`)를 하지 않고, 저장소를 지우는 일을 하거나 권하지 않는다
- 사용자가 내린 곡의 음원, `rhythm.bunny` 와 그 안의 게임 그림, 무한성 스킨의 그림·음원, 참고용으로 받은 다른 게임의 화면, 투표 명부 같은 개인 정보가 든 문서는 이 저장소에 넣지 않는다
- 검사에서 진짜 사이트의 순위표나 관리자 기능에 글을 쓰지 않는다
- Windows 화면에 WebGL 을 쓰지 않는다. 성(castle) 스킨의 모습은 건드리지 않는다

**알아 둘 것**
- `playlist.json`, `songs.json`, `s/`, `og/`, `lv/`, `mr/` 는 배포 때 만들어지고 저장소에는 없다
- 곡 id 는 음원 경로로 계산한다. 파일 이름을 바꾸면 id, 기록, 이야기 연결이 끊긴다
- `arcade/notes.js` 에서 노트가 달라지게 고치면 `RULE` 을 올린다. 오락실 순위표가 새로 시작하므로 사용자에게 먼저 알린다
- `functions/rank.js` 를 고치면 바니 비트 순위표에도 영향이 있다
- 한글 제목 글꼴 `fonts/rhythm/ko.woff2` 는 글자를 추린 것이다. 드문 글자는 다른 글꼴로 보일 수 있다
- `_redirects` 는 2026-12-31 이후 지워도 된다 (파일 안에 설명 있음)
