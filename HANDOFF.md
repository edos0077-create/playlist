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
- 이야기 곡 2개: **오늘 퇴근이야**(`bdfb35b1`, 고슴도치 회사원, `arcade/s1`), **딱 한 잔만**(`a44789ed`, 너구리 포장마차, `arcade/s2`)
- 원작 게임을 베끼지 않는다. 장르의 재미만 살리고 이름·캐릭터·이야기·그림은 우리 것으로 만든다

### 그 전에 한 일
플레이어 스킨들, 노래방, DJ 콘트롤러, 투표 페이지, 프로듀서 직접 올리기, 바니 비트. 플레이어 쪽 설명은 `README.md` 에 있다.

## 주요 파일
| 파일 | 하는 일 |
|---|---|
| `arcade.html` `arcade.css` `arcade.js` | 오락실 화면과 두 게임. 이야기 글은 `arcade.js` 의 `STORY` |
| `arcade/notes.js` | 노래 박자를 게임 노트로 바꾸는 규칙. **게임과 순위표 서버가 함께 쓴다** |
| `functions/rank.js` | 순위표 서버 (바니 비트 + 오락실). 판정 수를 다시 세어 거짓 점수를 거절 |
| `arcade/*.webp`, `arcade/s1`, `arcade/s2` | 게임 그림, 이야기별 장면 |
| `rhythm/<곡 id>.json`, `rhythm/list.json` | 곡마다 박자. 새 곡은 배포 때 `scripts/charts.mjs` 가 만든다 |
| `rhythm.*` | 바니 비트 |
| `scripts/story_cut.py` | 이야기 그림 두 장을 장면 12개로 자르기 |
| `scripts/arcade-test/` | 시험 서버와 검사 6종 |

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

node scripts/arcade-test/menu.mjs            # 통과 60
node scripts/arcade-test/play.mjs            # 통과 10
node scripts/arcade-test/slide.mjs           # 통과 2
node scripts/arcade-test/sticks.mjs          # 통과 12
node scripts/arcade-test/rank.mjs            # 통과 46 (서버를 새로 켠 뒤)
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

## 남은 일
1. **이야기 3 "AI는 병들고 내 일감만 늘어"**, **이야기 4 "한여름의 물보라"**: 아래 GPT 요청글은 사용자에게 전달했고 그림을 기다리는 중
2. **등급과 메달 그림** (SS·S·A·B·C, 금·은·동): 요청글 전달함. 오면 결과 화면과 순위표에 넣는다
3. 다음 이야기 후보: 납땜질로 갈아엎어, 네 생일을 눌러, 쿨거래, 내일 쉰다, 어제는 됐는데. 가사는 `music/*.lrc`
4. GPT 그림을 직접 만들게 연결할지(OpenAI API, 유료) 사용자가 아직 정하지 않았다. 키는 채팅에 붙이지 않게 한다
5. 사용자 의견을 기다리는 것: 게이지가 줄어드는 빠르기, 응원단 앞의 원이 잘 보이는지, 북 치는 느낌과 소리 크기
6. 바니 비트: 게임 그림 묶음 `rhythm.bunny` 를 관리자 페이지 → 리듬게임 → "2. 게임 그림 파일" 에 다시 올렸는지 확인되지 않음
7. 좋다고 하면 할 것: 플레이어 스킨 화면에 오락실 입구 넣기

### 전달한 GPT 요청글
공통 앞부분: "첨부한 토끼들과 같은 그림체(굵은 남색 먹선, 선명한 색)로 만화 장면. 가로 1536 x 세로 1024, 모든 칸 같은 크기, 칸 사이는 흰 선, 표정은 크고 과장되게, 글자와 말풍선 금지". 시작 그림에는 `arcade/team.webp` 의 토끼들을, 결과 그림에는 시작 그림을 함께 첨부한다.

**AI는 병들고**: 주인공은 동그란 안경에 회색 후드를 입은 두더지 개발자, 조수는 네모난 흰색 꼬마 로봇
- 시작 4칸: 물수건을 올리고 쓰러진 로봇 옆에서 울부짖음 / 빨간 경고창 가득한 모니터에 기겁 / 로봇이 불을 내 책상이 연기투성이 / 날이 새는데 일감이 쏟아짐
- 성공 4칸: 키보드를 두드리자 화면이 모두 초록빛 / 소화기로 불을 끔 / 일감을 척척 정리 / 나은 로봇과 커피 들고 만세
- 실패 4칸: 모니터가 펑 / 그을린 얼굴로 콜록 / 서류 더미에 깔림 / 로봇과 나란히 쓰러짐

**한여름의 물보라**: 주인공은 빨간 모자, 구명조끼, 호루라기의 주황 줄무늬 고양이 안전요원 (물을 무서워함). 네온이 빛나는 여름밤 물놀이장
- 시작 4칸: 의자 꼭대기에서 벌벌 떪 / 물총 세례에 기겁 / 거대한 파도 / 튜브를 탄 아기 펭귄이 떠내려감
- 성공 4칸: 우산으로 막음 / 서핑으로 파도 질주 / 펭귄을 안아 올림 / 친구들과 물보라 속 만세
- 실패 4칸: 흠뻑 젖어 홀쭉 / 파도에 휩쓸림 / 자기가 튜브에 낌 / 수건 두르고 훌쩍임

**등급과 메달**: 투명 PNG, 4x2 칸. SS 무지개, S 금색, A 빨강, B 파랑 / C 초록, 금·은·동메달(토끼 얼굴)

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
