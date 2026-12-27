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

- 첫 화면(포스터 3장) → 게임 타이틀(`#tap`, `#drum`) → 자유 플레이(`#tap-free`: 곡 고르기) 또는 스토리 모드(`#tap-story`) → 게임 → 결과. 휴대폰 뒤로 가기로 한 화면씩 돌아간다. `?song=곡id#tap` 링크는 바로 곡 고르기로 간다
- **스토리 모드**: 게임마다 이미 있는 노래 이야기 10개를 이어 한 편으로 엮었다. 글과 순서는 `arcade.js` 의 `SAGA`. 히어로는 「토끼 응원단의 긴 하루」(끝까지 응원하면 다음 화), 둥둥은 「눈꽃 축제를 깨워라」(C 이상이면 다음 화). 진행은 그 기기의 `arc-tale` 에만 남는다. 점수·순위 규칙은 자유 플레이와 같다
- 스토리의 처음·마지막 그림 `arcade/title/*.webp` 네 장은 있던 그림을 겹쳐 만든 임시 그림이다. GPT 그림을 받으면 같은 이름으로 바꾼다
- 순위표: 게임·곡·난이도마다 따로. 시범과 중간 실패는 올릴 수 없다
- **올라온 34곡 모두 이야기가 있다.** 글은 `arcade.js` 의 `STORY`, 그림은 `arcade/s1`~`s33`. 관리실의 밤(오소리, `s12`)은 두 곡이 함께 쓴다. 새로 올린 곡은 이야기 없이 나오다가, 아래 '새 이야기 넣는 법'대로 하면 켜진다
- 메뉴는 만화 칸 모양이다(굵은 먹선, 비뚤어진 모서리, 망점, 딱 떨어지는 그림자, 단계별 색). `arcade.css` 맨 아래에 모아 두었다. 제목 글꼴은 무료 공개 글꼴 블랙한산스(`fonts/arcade/title.woff2`), 작은 글자는 읽기 쉬운 예전 글꼴
- 응원단 새 옷 네 벌: `arcade/team1`(우주) `team2`(해적) `team3`(한복) `team4`(스키). `team.webp` 와 칸·자세가 같다. 상점에서 포인트로 사서 입는다
- 두 게임의 배경은 10장(`stage`, `yard`, `back1`~`back8`) 가운데 판마다 무작위로 나온다. 둥둥은 바니 북일 때만 무작위고, 다른 북은 어울리는 곳만 나온다(`PLACE`: 우주 `back9`·`back4`, 해적 `back10`, 풍물 `back11`, 겨울 `back3`). 바로 앞판과 같은 것은 피한다(`arcade.js` 의 `BACK`). 거친 먹선, 강한 명암, 납작한 색의 힘 있는 만화책 느낌으로 맞춘다. 둥둥에 이야기 그림을 배경으로 쓰던 것은 흐려 보여서 뺐다. 마디 세로선은 사용자 요청으로 없앴고, 북채는 GPT 로 새로 받았다
- 결과와 순위표에 등급·메달 그림(`arcade/grade`)이 나온다
- **홈 화면** = 플레이어를 켜면 나오는 스킨 고르는 화면(`index.html` 의 `#skinSheet`). 사용자가 정한 이름이다. 디제이·노래방·바니 비트·오락실의 시작 화면에서 뒤로 가기(휴대폰 단추와 화면의 ←, 주소 `./#home`)를 하면 홈 화면으로 온다. 홈 화면의 바니 비트 칸은 그 게임 시작 화면(네온 오락기) 모습이다(`arcade/beat-wide.webp`)
- 원작 게임을 베끼지 않는다. 장르의 재미만 살리고 이름·캐릭터·이야기·그림은 우리 것으로 만든다

### 그 전에 한 일
플레이어 스킨들, 노래방, DJ 콘트롤러, 투표 페이지, 프로듀서 직접 올리기, 바니 비트. 플레이어 쪽 설명은 `README.md` 에 있다.

노래방(`karaoke.html/css/js`, 그림 `skins/karaoke/`): 타이틀은 입구 그림(`door-p/l`)의 카운터 자리에 시작 메뉴를 맞춰 놓았다. 리모컨 단추는 `key-*`(낮)·`glow-*`(어두울 때) 그림을 `border-image` 로 입히고, 노래가 나오거나 조명을 켜면 `#remote.uv`, 야광 단추를 누르면 `.uvx` 가 붙는다. 노래책은 줄을 눌러 고르고 `#pick` 의 단추로 예약·시작한다. 실제 노래방 회사의 상표는 그림에 넣지 않는다.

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
| `scripts/arcade-test/` | 시험 서버와 검사들 |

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

node scripts/arcade-test/krk.mjs             # 모두 통과 (노래방: 타이틀·리모컨·야광·노래책)
node scripts/arcade-test/shop.mjs            # 상점 93/93 (포인트·상점·홈 화면으로 돌아가기)
node scripts/arcade-test/login.mjs           # 124/124 (게임 룸 로그인)
node scripts/arcade-test/drums.mjs           # 통과 9 (드럼 소리)
node scripts/arcade-test/menu.mjs            # 통과 72
node scripts/arcade-test/saga.mjs            # 통과 132 (타이틀 화면, 스토리 모드)
node scripts/arcade-test/play.mjs            # 통과 10
node scripts/arcade-test/slide.mjs           # 통과 2
node scripts/arcade-test/scratch.mjs         # 통과 8 (턴테이블, 콤보 30)
node scripts/arcade-test/kits.mjs            # 통과 20 (북 다섯)
node scripts/arcade-test/chang.mjs           # 통과 30 (챙·쾅, 박자 맞춰 주기)
node scripts/arcade-test/unlock.mjs          # 통과 81 (히어로·둥둥 난이도 해금)
node scripts/arcade-test/unlock-beat.mjs     # 통과 43 (바니 비트 난이도 해금)
node scripts/arcade-test/sticks.mjs          # 통과 12
node scripts/arcade-test/grade.mjs           # 통과 18 (둥둥 판정, 결과 숫자 줄. 컴퓨터가 바쁘면 누르는 때가 밀리니 혼자 돌린다)
node scripts/arcade-test/pops.mjs   # 통과 40 (시작·멈춤·점수판)
node scripts/arcade-test/more.mjs run         # 통과 13 (dance, copy 는 12씩. 새 게임 셋)
node scripts/arcade-test/beat.mjs            # 통과 52 (바니 비트 자동 버튼. 순위 시험 전에 서버를 새로 켠다)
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
- 시작·잠깐 멈춤·점수판은 `.card` 안에 있다. 히어로는 만화 원고(`menu/desk`), 둥둥은 밤 축제의 나무 간판(`menu/night`) 모양이다.
- 콤보 30마다 히어로는 필살 응원(게이지 +0.2), 둥둥은 축제 시간(꾸미기만). 점수에 영향이 없다

## 난이도 해금과 북
- 처음에는 쉬움만 열린다. 아무 곡이나 A(860점) 이상을 받으면 그 게임의 모든 곡에서 다음 단계가 열린다. 두 게임은 따로. 잠긴 단계도 골라서 시범은 볼 수 있다. 바니 비트도 같은 방식이며(A 는 870만 점, 기록 `rb2-best`) 자동을 켠 판은 해금에 치지 않는다. 해금 전에 해 본 단계는 열어 둔다. 기록(`arc-best`)으로 그때그때 셈하므로 따로 저장하는 것은 없다. 검사는 `common.mjs` 가 모든 단계를 열어 두고 시작한다
- 둥둥의 북 다섯(바니·우주·해적·풍물·겨울)은 북·북채·음표 그림(`arcade/drum*.webp`, `stick*.webp`, `n01~n14.webp`: 앞 숫자 0 쿵·1 딱, 뒤 숫자 북 번호)과 글자(우주는 뿅, 겨울은 띵)와 소리(`arcade/snd/`, `scripts/drum_kits.py`)가 한 벌이다. 지금은 모두 공짜로 고른다
- 둥둥의 챙(심벌, `arcade/snd/chang.wav`)은 `arcade.js` 의 `chang` 이 네 마디 첫 박 음표에 붙인다. 챙은 북 양옆 심벌(`cym*.webp`, S·L 키)을 쳐야 맞는다. 강한 박 음표(`big`)는 쾅(`kwang*.wav`)으로, 두 손으로 북 가운데를 0.1초 안에 함께 치면 맞고 한 손이면 배드다. 쉬움에는 쾅이 없다. 음표 자리와 점수는 그대로라 순위표가 이어진다
- 박자 점검(2026-12-27): 34곡의 음표를 실제 소리와 견주니 가운데 값 차이가 모두 0.02초 안이고 뒤로 가도 밀리지 않았다. 늘 늦거나 일찍 치면 결과 화면에서 박자를 맞춰 주는 단추가 나온다

## 새 게임 셋
- **진짜 드럼 소리(2026-12-27):** 바니 북(기본)과 히어로·달리기·댄스·따라 하기는 치는 순간이 마디의 어디인지에 따라 큰북·작은북·하이햇·톰·크래시가 섞여 난다(`arcade.js` 의 `drumHit`·`strike`). 소리만 고르고 노트·판정·RULE 과는 상관없다. 파일은 `arcade/kit/`, 만든 법은 `scripts/drum_real.py`: Virtuosity Drums(CC0, github.com/sfzinstruments/virtuosity_drums)의 녹음을 다듬은 것. 우주·해적·풍물·겨울 북은 제 소리(`arcade/snd/`)를 그대로 쓰고, 바니 비트는 사용자가 버튼 소리를 빼 달라고 해서 넣지 않았다
- **상점(2026-12-27):** 한 판 하면 점수의 10분의 1만큼 포인트를 받는다(920점 → 92P, 시범과 실패한 판은 없음, 바니 비트는 자동 단추 4개를 다 켠 판만 빼고). 화면은 `arcade/shop.js`(`/arcade#shop`), 그림은 `arcade/shop/`, 포인트 셈은 `play.js` 의 `Play.earn/points/buy/owns/wear`, 기기끼리 합치기는 `functions/play.js` 의 `merge`. 곡 150P, 의상 500P. 잠긴 곡 23개는 `arcade.js` 의 `LOCK` 에 있고 여기에 없는 새 곡은 처음부터 열려 있다. 이미 해 본 곡과 `?song=` 링크로 받은 곡도 열려 있다. 스토리와 시범은 잠기지 않는다. 단계는 팔지 않는다(A 등급으로 연다)
- **로그인 화면 새 단장(2026-12-27):** 뼈대는 하나(`play.js`)이고 모양만 둘이다. 오락실은 `#play0.arc`(오락실 정문과 토끼 친구들, 전구 판), 바니 비트는 `#play0.beat`(네온 오락기 방, 금속 판, `b-` 로 시작하는 그림). 처음 온 기기에서는 큰 단추 "처음 왔어요 / 다시 왔어요"로 먼저 고르고, 들어온 적 있는 기기는 바로 로그인 칸이 나온다. 회원증에 포인트와 해 본 곡 수가 나온다. 바니 비트의 계정 메뉴는 설정·조작 맨 위의 "내 계정"에서 연다. 그림은 전부 GPT 로 받았다.
- **게임 룸 로그인(2026-12-27):** 오락실과 바니 비트에 처음 들어가면 아이디(영어·숫자 4~12자)·닉네임·비밀번호 숫자 4자리로 회원증을 만든다. 화면은 `play.js`·`play.css`(그림 `arcade/play/`), 서버는 `functions/play.js`(KV `play:`·`pnick:`·`psave:`). 최고 점수·해금·이야기 진행이 기기끼리 합쳐지고(좋은 쪽만 남긴다), 순위표에는 계정의 닉네임으로 올라간다. 가입 전에 이 기기에서 한 기록과 순위도 이어진다. 비밀번호를 15분에 5번, 하루에 30번 틀리면 막힌다. 잊은 사람은 관리자 페이지 → 사람·권한 맨 위 칸에서 새로 정해 준다. 바니 비트의 게임 비밀번호는 그대로 따로 묻는다. 서버가 멈추면 로그인 없이 할 수 있다. 저장소 쓰기가 하루 1,000번쯤이라 기록은 20초 모았다가 바뀐 것만 보낸다. 검사는 `login.mjs` 78개, 다른 검사는 `common.mjs` 의 `__noPlay` 로 로그인을 건너뛴다
- 달리기(run)·댄스(dance)·따라 하기(copy)는 `arcade/more.js` 에 있고, 노트는 `arcade/notes.js` 의 `more` 가 만든다(예전 두 게임의 노트는 그대로라 RULE 은 올리지 않았다). 소리·판정·순위·해금·결과는 `arcade.js` 가 함께 맡는다
- 달리기: 오른쪽(Space) 뛰기, 왼쪽(↓) 숙이기. 놓치면 뒤의 커다란 당근이 다가오고, 보통부터는 잡히면 끝난다. 노래를 셋으로 나눠 배경이 바뀐다
- 댄스: 화살표 쪽으로 밀기(화살표 키), 네 마디 첫 박은 톡 눌러 포즈(Space). 콤보 8마다 춤 친구가 한 명씩, 넷까지
- 따라 하기: 선생님이 한 마디, 내가 다음 마디. 쉬움은 답이 보이고, 보통은 자리만, 어려움부터는 안 보이며 "얍"과 넷째 판마다 쿵·짝을 바꿔 치는 "반대로"가 나온다. 한 판을 다 맞히면 도장
- 그림은 모두 GPT 로 받아 입혔다: 게임 안은 `arcade/run`·`arcade/dance`·`arcade/copy`(`more.js` 의 `init` 이 돌려준 이름을 받아 `put`·`fit`·`bar` 로 그린다), 메뉴는 `arcade/menu/<게임>*.webp`(바탕, `-go` 시작 단추, `-row` 곡 줄, 0~3 난이도), 이름은 `arcade/logo-<게임>.webp`. 배경은 `arcade.js` 의 `LAND` 에서 고른다. 타이틀 화면은 있고 스토리 모드는 아직 없다(`SAGA` 에 넣으면 단추가 나온다)

## 카카오톡 스킨 (2026-12-28)
- `chart-talk`: 화면은 `talk.js`(기능) + `talk.css`(모양)가 `#talk` 안에 그리고, 원래 플레이어는 감춘 채 `index.html` 의 `talkOn` 이 재생·좋아요·공유 같은 일을 넘겨준다. 고를 때만 내려받는다. 고치면 `talkOn` 의 `?v=` 를 올린다
- 기본모드·다크모드는 `html[data-talk]`·`localStorage.talk`·주소의 `?talk=`. 홈에서 누르면 `podPick` 의 "talk" 고르기 화면(미리보기 그림 `skins/talk/t-light.webp`·`t-dark.webp`)
- 친구 = 프로듀서, 대화방 = 단톡방 하나와 프로듀서마다 하나. 곡 목록에서 저절로 만들어지고 새 곡은 단톡방에 "신곡 올렸어요" 로 뜬다. 꾸민 대화는 `talk.js` 의 `SAY`·`BYE`·`CHAT`·`REACT`·`HELLO`. 새 프로듀서는 글이 없어도 기본 글로 나온다
- 재생 중에는 그 곡 프로듀서 방과 단톡방에 가사가 말풍선으로 온다(`tick`). AI 가 꺼져 있으면 내가 쓴 글과 답장은 그 기기 안에서만 돈다
- 이모티콘은 GPT 가 새로 그린 것(`scripts/talk.py`: 바니 16, 작은 얼굴 20). 카카오의 이모티콘 그림은 저작물이라 공개 저장소에 넣지 않고, 대신 "내 이모티콘" 에 직접 넣으면 그 기기(IndexedDB `talk`)에만 남는다
- **AI 프로듀서(2026-12-28):** `functions/talk.js`. Cloudflare 비밀 값 `GEMINI_API_KEY` 가 있어야 켜지고, 없으면 `talk.js` 의 `PERS`(성격별 꾸민 말)로 답한다. 구글 제미나이 (Interactions API, `store: false`). `MODELS` 순서대로 부르고 막히거나 늦으면 다음 모델이 답한다. 무료 열쇠는 모델마다 하루 횟수가 따로이고(Flash-Lite 500번, Hydrogen 20번) 검색이 안 된다. 답의 `use` 에 쓴 모델·걸린 시간·검색이 막힌 번호(`noweb`)가 적힌다. 단톡방에서는 여럿이 다른 시각으로, 1:1 방에서는 그 사람만 답한다. 성격·MBTI 는 서버의 `CAST` 와 화면의 `PERS` 두 곳을 같이 고친다(새 프로듀서는 이름으로 MBTI 가 정해진다). 레드라인은 여자다. 화남·꽃개·졸라바쁜 어피치는 곡 없이 이야기만 하는 친구(`MATES`, 두 파일 모두). 성격은 사용자가 준 실제 단톡방에서 말투만 뽑아 적었다. 대화 원문·실명·사적인 내용은 저장소에 넣지 않는다
- 가사 이야기는 곡마다 세 벌까지 만들어 KV `talk:l:` 에, 날씨는 open-meteo.com(서울), 뉴스는 제미나이의 구글 검색(유료 열쇠에서만 된다. 안 되면 날씨 이야기만). **구글 약관:** 검색으로 만든 답은 물어본 사람에게만 보이고 저장하지 않으며 출처와 구글 검색어 줄(`srcBox`)을 같이 보여야 한다. 그래서 오늘 이야기는 사람마다 새로 만든다. 만 18세 미만에게는 쓰면 안 되므로 처음 방에 들어올 때 묻고(`aiAsk`, `localStorage.talkAge`) 켠 사람에게만 AI 를 쓴다. 언론사 RSS 는 AI 활용을 금지해서 쓰지 않는다. 하루 한도는 전체 100번(환경 변수 `TALK_DAY`), 한 사람 40번
- 쓴 글은 답장을 만들 때만 AI(구글)로 가고 우리 서버에는 저장하지 않는다. 대화는 그 기기의 `localStorage.talkLog` 에만 있고, 길게 누르기·☰·채팅 화면의 휴지통으로 하나씩·방 전체·모두 지운다. 캡처는 `paper()` 가 그림으로 그려 휴대폰은 공유 창, PC 는 복사(Ctrl+V)로 보낸다
- 시간: 서버의 `HOURS`·`clock()` 이 지금 시간대의 이야깃거리를 AI 에 알려 주고, AI 가 꺼져 있을 때는 `talk.js` 의 `NOW` 를 섞는다. 말투는 `CAST` 의 '말버릇'과 '말투 보기'(새로 지은 문장)로 고친다
- 기억: AI 가 답과 함께 `memo` 를 주면 그 기기의 `talkMem` 에만 적고(1:1 방에서 들은 것은 그 방에서만) 다음에 같이 보낸다. 방 메뉴 'AI 가 기억하는 것' 에서 지운다. 방을 비우면 그 방의 기억도 지운다
- 지운 글: 레드라인의 말풍선은 가끔 '메시지가 삭제되었습니다' 로 바뀐다(`unsay`, 검사에서는 `window.talkDel` 로 확률을 정한다)
- 말하는 양: 실제 단톡방에서 센 비중·이어 보내기·글자 수(숫자만)를 `PACE` 에 적고, 서버의 `turns()` 가 말할 사람과 순서를 그 비중대로 뽑아 AI 에 준다. `functions/talk.js` 와 `talk.js` 두 곳의 숫자를 같이 고친다
- 프로필 그림 `skins/talk/p1~8.webp` 는 GPT 가 새로 그린 것. 실제 얼굴 사진과 카카오 캐릭터는 공개 사이트에 올리지 않고, 프로필의 "사진 바꾸기"로 그 기기(IndexedDB `talk` 의 `av:이름`)에서만 바꾼다
- 검사는 `node scripts/arcade-test/talk.mjs`. 시험 서버가 AI 와 날씨를 가짜로 답하므로 요금이 들지 않는다
- **유튜브 홈(2026-12-28):** 휴대폰은 늘, PC 는 곡을 틀기 전에 큰 썸네일 목록(`.yt-feed`, index.html 의 `ytLook`·`ytRow`)이 나온다. 썸네일은 앨범 그림을 자르고 글을 얹은 것으로, 자리와 말은 `YT_CUT` 에 적는다. 새 곡은 안 적어도 제목이 얹힌다. 앨범·정렬·이퀄라이저는 "더보기" 안에 있다. 검사는 `node scripts/arcade-test/tube.mjs`

## 레트로 카세트 (2026-12-27)
- 본체·콘·단추·손잡이를 GPT 사진풍 그림으로 바꿨다. 자리는 예전 3D 그림(`scripts/boombox3d.py`)과 같고, 만드는 순서는 `boombox_photo.py`(GPT 그림을 자리에 맞춤, 불 켜진 주파수 창) → `boombox_deck2.py`(가로 본체 5종을 더블 데크로). 그림을 바꾸면 `skins.css` 와 `story.js` 의 `?v=` 를 올린다
- 가로 화면은 더블 데크: `index.html` 의 `deck`·`deckTurn`·`deckNext`. 자리 값(`--r --sx --sy --dx --ds`)은 `skins.css` 와 `boombox_deck2.py` 의 `LAY` 가 같아야 한다
- 테이프는 GPT 가 그린 케이스 여섯 색(`skins/tape/c<n>.webp` 데크·`s<n>.webp` 목록)에 앨범 그림 라벨, 감긴 테이프(`pack`), 바퀴(`hub`)를 겹친 것이다. `scripts/tapeart.py` 가 초록(창·배경)과 마젠타(라벨)를 오려 내고 자리를 찍어 준다(→ `index.html` 의 `SHELL`). 색을 더하려면 같은 규칙의 그림을 받아 돌리고 값을 바꾼다. 감긴 양과 도는 각도는 `tapeReel`, 공유 그림·영상은 `story.js` 의 `reels`. 전에 쓰던 실제 사진 37가지는 커밋 48615da 에 있다
- 베이직(`basic`)은 `SKINS` 의 `off: 1` 로 목록에서만 뺐다. 다시 넣으려면 `off` 를 지운다
- 재생 속도는 0.8~1.2배를 0.05씩(심야 드라이브는 예전대로 0.25씩 0.5~2배). 라디오 안테나는 `scripts/boombox_ant.py` 가 GPT 그림을 다섯 마디로 나눈 것
- 소리바다 스킨은 GPT 가 그린 금속 몸체·단추로 바꿨다. `scripts/wave.py` 가 그림 두 장을 오려 `skins/wave/` 로 내보내고, 규칙은 `skins.css` 맨 아래 "소리바다 3차". 판은 위·가운데(되풀이)·아래 세 조각이라 높이가 달라도 맞는다. 파형은 `index.html` 의 `wvWave` 가 `lv/<id>.bin` 을 재생 위치에 맞춰 그리고, Mode 는 물결 세 가지, Spect. 는 음역 막대다. 공유 그림은 `story.js` 의 `wave-silver`
- 레트로 앰프는 열세 가지 모습 중에서 고른다. 홈에서 누르면 아이팟과 같은 고르기 화면(`podPick`, `kind = "amp"`)이 나오고, 고른 이름은 `html[data-amp]` 와 `localStorage.amp`, 주소의 `?amp=`. 목록은 `index.html` 의 `AMPS`(맨 앞 이름 검사식도 함께 고친다). 클래식(`navy`)·아쿠아(`aqua`)·윈도우 미디어 플레이어(`win`)는 GPT 가 그린 창과 단추를 `scripts/amp_classic.py <그림 폴더>` 로 오려 두고, `skins.css` 의 "클래식" 블록이 칸 수(`--w`)로 자리를 잡는다 (클래식과 아쿠아는 같은 275×116칸, 윈도우는 398×448칸). 사용자가 개인용이라 WINAMP·Windows Media Player·Mac OS X 이름을 그대로 쓰라고 했다. 화면(`#ampVis`)을 누르면 효과 세 가지가 차례로 바뀐다(`localStorage.ampFx`, 그리는 곳은 `classic()`·`media()`·`bars()`). 스타 포토(`star`)는 `skins.css` 로만 그리고, 나머지는 GPT 가 그린 부품 모음을 `scripts/amps.py` 로 오려 `skins/amp/<이름>/` 에 둔다. 찍혀 나오는 `--f-*`, `--l-*` 값을 `skins.css` 의 그 이름 줄에 넣는다. 고르기 화면의 작은 그림은 `skins/amp/t-<이름>.webp`. 스타 포토의 사진은 `.star-bg` 한 장이 플레이어 창부터 이퀄라이저 창 가운데까지 이어진다(이퀄라이저 높이가 바뀌면 `inset` 의 -98px 도 맞춘다). "내 사진"은 `localStorage.starPhoto` 에만 두고 어디로도 보내지 않으며 공유 그림(`story.js`)에도 쓰지 않는다. 실제 연예인 사진·회사 로고·원본 스킨 그림은 저장소에 넣지 않는다
- 레트로 오디오: 홈의 `chart-tape` 칸을 누르면 `podPick` 의 "tape" 고르기 화면이 나오고, 레트로 카세트(`chart-tape`)와 소니 릴 데크(`chart-reel`)를 고른다. 인켈·데논 같은 오디오를 더할 때는 `SKINS` 에 `in: "chart-tape"` 로 넣고 `FAM.tape.list` 와 `skins/reel/t-<스킨>.webp` 를 더한다. 릴 데크는 `reel.js`(기능) + `skins.css` 끝의 블록(자리) + `scripts/reel.py`(GPT 그림 오리기). PC(900px 이상)는 원래 크기 그림, 휴대폰은 `-m` 이 붙은 가벼운 그림을 쓴다. 사용자가 SONY 이름을 그대로 쓰라고 했다.
- 릴 데크의 감기 단추는 톡 누르면 끝까지 빠르게(한 번 더 누르면 앞뒤 곡), 꾹 누르는 동안은 2배(`holdOn`: 앞은 소리를 내며, 뒤는 소리 없이). 몸체나 릴을 누르면 전체 화면(`reel-full`). 휴대폰은 같은 조작부를 아래에 크게 한 번 더 두고(`rl-top`·`rl-low`, 글씨와 눈금은 SVG), 같은 `data-r` 끼리 함께 움직인다. 메뉴의 금속 판·단추·표시창은 `g-face.png` 에서 오린 것
- 가로 화면은 움직이는 표시창도 데크마다 하나씩(`#casViz`, `#casViz2`). 모양은 창마다 따로 고르고(`modes`, 기기에 `casViz5`·`casViz5b`) 세로 화면은 왼쪽 것을 쓴다. 바늘 미터는 왼쪽 LOW·오른쪽 HIGH 로 나눈다. 너비는 `vizFit` 이 화면에서 재서 맞춘다
- 자막은 아이팟 1~3세대와 같은 도트 글꼴(`Dot11`)을 또렷하게 그린다(`dotStrip`·`fitCasLine`). 글꼴을 받았는지는 `dotOn` 으로 본다(`document.fonts.check` 는 등록 안 된 글꼴에도 참이라고 답한다). 긴 줄은 옆으로 흐른다. 스토리 그림도 같은 글씨를 쓴다

## 아이팟 세대 (2026-12-27)
- 홈 화면에서 아이팟을 누르면 `#podPick` 이 열리고, 기기를 누르면 바뀐다. 목록은 `index.html` 의 `PODS`, 고르는 일은 `podSet`·`podPick`
- 몸체 그림은 GPT 사진풍 그림 9장을 `scripts/pods.py` 가 오려 색을 입힌 19장(`skins/pod/<이름>.webp`), `t-<이름>.webp` 는 실제 화면을 찍은 고르기용 작은 그림. 그림을 바꾸면 `PV` 를 올린다
- 자리 값은 `skins.css` 의 `[data-pod]`, `scripts/pods.py` 의 `G`, `story.js` 의 `PODG` 세 곳이 같아야 한다
- 1~3세대와 미니는 흑백 액정(그림 없이 도트 글씨), 3세대는 단추 네 개가 화면 아래 줄에 있고 휠은 돌리기만 한다. 화면이 없는 셔플은 뺐다. 머리말에 애플 로고와 iPod 이름을 쓴다(사용자가 허락)
- 제목이 길 때는 `fitPodNow` 가 MY PLAYLIST 를 접고 제목을 줄여 가사 줄과 겹치지 않게 한다. 긴 가사는 `fitPodLine` 이 10px 까지 줄이고 그래도 길면 옆으로 흘린다
- 아이팟 플레이어에서 뒤로 가면 세대 고르기, 한 번 더 가면 홈 화면. 방문 기록을 `stay` → `podPick` → `podPlay` 로 쌓고, 다른 스킨으로 바꾸면 걷는다(`podPick` 안의 `arm`·`under`)

## 이름과 로고 (2026-12-27)
- 사용자가 정식 이름과 로고를 그대로 쓰라고 했다: 유튜브(`tube-dark`)·멜론차트(`chart-light`)·소리바다(`wave-silver`)·아이팟(`chart-pod`)·윈앰프 번개(`amp-classic` 클래식)·브리츠(`chart-tape`)·무한성(`chart-castle`). 로고는 `skins/logo/`, 다듬는 법은 `scripts/logos.py <로고 원본 폴더> [body] [wave]` (body 는 카세트 BUNNY → 브리츠, wave 는 금속 몸체 이름판. 둘 다 옛 글자가 있는 그림에 한 번만)
- 유튜브·멜론차트는 PC(1000px 이상)에서 왼쪽은 지금 곡, 오른쪽은 목록 두 칸이다. 목록 묶음 `.side` 는 다른 스킨에서는 `display: contents` 라 없는 것과 같다
- 베이직은 바니 오락실 모습이다: `skins.css` 끝의 `html:not([data-skin])` 블록과 `scripts/room.py`(GPT 배경·부품 → `skins/room/`, 홈 칸). 공유 그림은 `story.js` 의 `basic`
- 유튜브·멜론·아이팟·브리츠의 메뉴는 `skins.css` 의 "원작 메뉴" 블록. 유튜브·멜론은 "모두 재생·셔플" 줄(`.playall`)과 휴대폰 아래 메뉴 줄(`#btab`), 아이팟은 MENU 단계별 메뉴(`index.html` 의 `M`), 브리츠 부품은 `scripts/britz.py` → `skins/britz/`
- 앰프와 소리바다의 글씨는 모두 Pretendard 로 맞췄다(`skins.css` 끝 "로고와 맑은 글씨"). 클래식·아쿠아 그림 속 작은 글씨도 `scripts/amp_classic.py` 가 맑은 글꼴로 새긴다
- 무한성은 잠금을 풀었다. 그림은 여전히 저장소에 없고 서버(KV)에만 있다. 비밀번호가 남은 것은 리듬게임뿐이다

## 남은 일
0. 사용자가 요청한 다음 일(순서대로): 나중에 레트로 오디오에 인켈·데논
1. 새 곡이 올라오면 이야기 만들기. 사용자가 크롬의 ChatGPT 에 직접 요청하고 파일을 내려받아도 된다고 했다. 한꺼번에 많이 요청하면 사용 한도에 걸린다
2. 이야기를 새로 켜면 그 곡의 리듬 히어로 노트가 바뀐다 (쉬는 마디가 들어감). 바니 둥둥 노트는 그대로다
3. GPT 그림을 직접 만들게 연결할지(OpenAI API, 유료) 사용자가 아직 정하지 않았다. 키는 채팅에 붙이지 않게 한다
4. 사용자 의견을 기다리는 것: 게이지가 줄어드는 빠르기, 응원단 앞의 원이 잘 보이는지, 북 치는 느낌과 소리 크기
5. 바니 비트: 버튼 누름 소리(탁·틱)는 넣었다가 사용자 요청으로 뺐다(되살리려면 커밋 c78c992). 게임 그림 묶음 `rhythm.bunny` 를 관리자 페이지 → 리듬게임 → "2. 게임 그림 파일" 에 다시 올렸는지 확인되지 않음. 자동 버튼(휠 · FX · 4버튼)은 곡 고르는 화면과 게임 화면 왼쪽 줄(`#rail`, 멈춤 단추 아래)에 있고(조작판 위에는 두지 않는다), 그림은 꾸러미의 `i0`~`i2`·`sm` 을 쓴다(사용자가 이 모습으로 확정. 새로 요청하지 않는다), 곡 중간에도 켜고 끈다. 휠·FX 를 켠 기록은 순위표에 표시와 함께 따로 하나 남고, 4버튼을 한 번이라도 켠 판은 순위에 못 올린다(서버도 거절). 자동을 켠 판은 내 최고 기록에는 넣지 않는다. 그림 스킨을 입힌 모습은 시험 서버에서 볼 수 없어 확인하지 못했다
6. 좋다고 하면 할 것: 플레이어 스킨 화면에 오락실 입구 넣기

### 전달한 GPT 요청글
공통 앞부분: "첨부한 토끼들과 같은 그림체(굵은 남색 먹선, 선명한 색)로 만화 장면. 가로 1536 x 세로 1024, 모든 칸 같은 크기, 칸 사이는 흰 선, 표정은 크고 과장되게, 글자와 말풍선 금지". 시작 그림에는 `arcade/team.webp` 의 토끼들을, 결과 그림에는 시작 그림을 함께 첨부한다.

두 장을 한 장에 합쳐 그리는 일이 있으니 "1536x1024 이미지 두 장을 따로따로, 옷과 소품 색은 두 장이 똑같게" 라고 쓴다.

## 주의할 점
**사용자와 일하는 법**
- 한국어로, 개발 용어 없이 쉽게 설명한다. 휴대폰과 Windows PC 크롬을 쓴다
- **그림을 새로 만들거나 고칠 때는 항상 GPT 에 붙여 넣을 요청글을 써 준다.** 사용자가 그림을 올리면 맞춰 넣는다. 직접 그려서 대신하지 않는다
- 검사한 뒤 바로 배포해도 된다. 소리·손맛·실제 휴대폰은 직접 확인할 수 없으니 그렇게 말한다
- 메뉴·버튼 같은 화면 디자인은 기준 그림을 붙여 GPT 에 요청해 받는다(사용자 요청). 코드로 대충 그리지 않는다.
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
