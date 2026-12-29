# Bunny Player 🎵

링크를 열면 바로 들을 수 있는 플레이리스트입니다.

주소: https://playlist-6r3.pages.dev/
- 배포 때 완성본이 `site` 브랜치에 올라가고, Cloudflare Pages 가 그 브랜치를 배포합니다.
- 예전 주소(github.io)로 들어오면 위 주소로 자동으로 넘어갑니다. 공유 링크도 항상 위 주소로 만들어집니다.

## 곡 추가하는 법
1. GitHub에서 이 저장소의 `music` 폴더로 들어갑니다.
2. **Add file → Upload files** 로 mp3(또는 m4a·ogg·wav) 파일을 올리고 **Commit changes** 를 누릅니다.
3. 1~2분 뒤 페이지를 새로고침하면 새 곡이 목록 맨 뒤에 추가돼 있습니다.

- 곡 제목은 파일 이름(확장자 제외)으로 표시됩니다.
- 곡을 지우려면 `music` 폴더에서 파일을 삭제하면 됩니다.
- 순서는 올린 순서대로입니다. 배포 상태는 **Actions** 탭에서 볼 수 있습니다.

## 곡 관리 페이지
https://playlist-6r3.pages.dev/admin 에서 곡 추가, 음원·가사·커버 수정을 할 수 있습니다.
- 프로듀서: 운영자가 준 코드로 들어와 **자기 곡만** 다룹니다. 올리거나 고치거나 지운 내용은 승인 없이 바로 사이트에 반영됩니다.
- 운영자: 모든 곡을 바로 고치고 지우고, 사람마다 권한(곡 추가·음원 교체·가사 수정·커버 수정)을 켜고 끕니다.
- 가사: 글자만 붙여 넣으면 배포할 때 `scripts/sync_lyrics.py` 가 노래에 맞춰 시간을 넣고 저장소에 커밋합니다. 반복되는 후렴도 부르는 순서대로 모두 적어야 합니다. (저장소에 글자만 있는 `.lrc` 를 올려도 똑같이 됩니다)
- 잠근 곡은 이 페이지에서 바꿀 수 없습니다.
- 서버는 `functions/api/[[path]].js` (Cloudflare Pages Functions) 입니다. Cloudflare 프로젝트 설정에 세 가지가 필요합니다. **값은 저장소에 적지 마세요.**
  - 비밀 값 `ADMIN_PASSWORD`: 운영자 비밀번호 (10자 이상)
  - 비밀 값 `GITHUB_TOKEN`: 이 저장소만, Contents 읽기·쓰기 권한만 준 fine-grained 토큰
  - 비밀 값 `GEMINI_API_KEY` (선택, 구글 제미나이): 카카오톡 스킨의 AI 대화. 쓴 만큼 요금이 든다. 없으면 꾸민 말로 답한다. 하루 한도는 `TALK_DAY` (기본 100)
  - KV 연결 `BUNNY_KV`: 올리는 중인 파일과 계정을 보관하는 KV 네임스페이스

## 프로듀서 표시
`music/producers.json` 에 `"곡 제목": "프로듀서 이름"` 한 줄을 추가하면 제목 아래에 `Producer. 이름` 이 작게 나옵니다. 곡 제목은 파일 이름(확장자 제외)과 똑같이 적어 주세요.

## 곡 잠그기
`python scripts/lock_song.py "곡 제목"` 을 실행하면 음악과 가사를 비밀번호로 암호화한 `music/곡 제목.locked` 파일로 바꿉니다. (먼저 `pip install cryptography`)
- 비밀번호는 4자 이상이면 되지만, 짧으면(숫자 4자리 등) 작정한 사람이 금방 알아낼 수 있습니다. 확실히 지키려면 12자 이상으로 하세요. 저장소에는 남지 않으니 따로 적어 두세요.
- 원본 mp3 도 따로 보관하세요. 잠그면 `music` 폴더에서 지워집니다.
- **올리기 전에** 잠그세요. 한 번이라도 원본을 커밋하면 예전 기록에서 받을 수 있습니다.

## 메타버스·외부에서 쓰기
- 곡 목록: `https://playlist-6r3.pages.dev/songs.json` (잠긴 곡과 숨긴 곡 제외, 음악·커버·가사의 전체 주소 포함)
- 숨기기: `music/metaverse_hidden.json` 에 적은 제목은 메타버스 목록과, 메타버스 안에서 연 플레이어·노래방·게임에 나오지 않습니다. (플레이리스트 사이트에는 그대로 나옵니다)
- 자동 업데이트: 플레이리스트에 곡을 추가하면 배포가 끝난 뒤 메타버스 목록에도 나옵니다. 화면을 열어 둔 상태에서도 1분마다 새 목록을 확인합니다.
- 웹: 곡 선택 화면을 iframe 으로 넣고, 고른 곡을 받아 재생합니다.

```html
<iframe src="https://playlist-6r3.pages.dev/picker.html" width="360" height="640" allow="autoplay; fullscreen; microphone; clipboard-write; web-share; screen-wake-lock"></iframe>
<audio id="bgm" controls></audio>
<script src="https://playlist-6r3.pages.dev/metaverse.js" data-audio="#bgm"></script>
```

- 재생 횟수: 위의 `metaverse.js` 와 Unity 코드는 20초 이상 들으면 플레이리스트의 재생 횟수를 1 올립니다. 재생을 직접 만들었다면 `data-audio` 를 빼고 재생할 때 `PlaylistPlays.track(audio, song)` 을 부르거나, 20초를 들은 뒤 `song.played` 주소를 한 번 호출하세요.
- 스킨: 화면 위쪽 버튼을 눌러 미리보기 그림으로 고르거나 주소로 정합니다. `picker.html?skin=amp-classic`
  (메타버스에서는 베이직을 고를 수 없고 아이팟으로 시작한다. `basic` 베이직 · `tube-dark` 유튜브 · `chart-light` 멜론차트 · `amp-classic` 레트로 앰프 · `wave-silver` 소리바다 · `chart-pod` 아이팟 · `chart-tape` 레트로 카세트 · `chart-reel` 소니 릴 데크 · `chart-talk` 카카오톡 · `chart-drive` 심야 드라이브 · `chart-castle` 무한성: 잠금 없이 열리고, 그림은 저장소에 없이 KV 에만 있다. 관리자 화면의 "무한성" 에서 넣는다)
  심야 드라이브의 그림은 `drive.js` 가 그린다 (창밖은 WebGL, 계기판·오디오·HUD 가사는 2D). 재료는 `skins/drive/`, 만드는 법은 `scripts/drive_assets.py`.
  레트로 카세트의 가로 화면은 누를 때마다 가로로 크게 → 전체 화면 → 원래대로 바뀌고, `stageFit` 이 화면 비율에 맞는 본체(`skins/boombox/body-*.webp`)를 고른다. 가로 화면은 더블 데크라서 한쪽에 지금 곡, 다른 쪽에 다음 곡 테이프가 꽂히고 번갈아 돈다. 그림은 `scripts/boombox3d.py` 의 배치에 GPT 사진풍 그림을 맞춘 것이다(`boombox_photo.py` → `boombox_deck2.py`). 빨간 띠의 자막은 도트 전광판(`dotStrip`, 글꼴 Galmuri11).
  아이팟은 홈 화면에서 누르면 세대(1~5세대·미니·나노·클래식)와 색을 고른다. 고른 값은 기기에 `pod`("nano-red" 처럼)로 남고 주소의 `?pod=` 로도 정한다. 그림은 `skins/pod/`, 만드는 법은 `scripts/pods.py`.
  레트로 카세트의 `FM` 단추는 방송국이 공개한 실시간 주소를 튼다 (`index.html` 의 `STATIONS`). KBS·SBS 는 공식 플레이어를 라디오 아래에 넣고, MBC 는 넣는 것을 막아 두어 새 창으로 연다. `vendor/hls.light.min.js` 는 hls.js 1.7.5 (Apache-2.0).
  - 사용자가 스킨을 바꾸면 `{ type: "playlist:skin", skin }` 메시지가 옵니다. 같은 메시지를 iframe 에 보내면 스킨이 바뀝니다.

- 플레이어로 전환: 곡 선택 화면의 단추를 누르면 그 자리에서 가사·노래방까지 되는 플레이어로 바뀐다. iframe 의 `allow` 가 있어야 노래방 마이크·전체 화면이 된다. 그때 `{ type: "playlist:player", open }` 메시지가 오고(`metaverse.js` 는 배경음악을 멈췄다가 돌아오면 이어 준다), 같은 메시지를 보내 여닫을 수도 있다.
- Unity: `metaverse/PlaylistPicker.cs` 를 프로젝트에 넣고 파일 위쪽 설명대로 연결합니다.

## 하이라이트만 듣기
앨범 고르기 위의 단추. 곡마다 후렴만 무작위 순서로 이어서 틀고, 곡이 바뀔 때 소리를 서서히 줄이고 키운다. 앨범이나 장르를 골라 놓으면 그 안에서만 고른다. 단추 모양은 `skins.css` 맨 아래에 스킨별로 있다.

구간은 `highlights.json` 에 `곡 id: [시작 초, 끝 초, 파일 판]` 으로 있고, 새 곡은 배포할 때 `scripts/highlights.py` 가 가사 반복·소리 크기·화음을 보고 찾는다. 마음에 안 드는 곡은 숫자를 고치고 맨 뒤에 `1` 을 붙이면(`[49.9, 80.0, "판", 1]`) 음원이 바뀌지 않는 한 그대로 둔다.
