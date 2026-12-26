// 메타버스(웹)에서 플레이리스트 곡을 재생하고 재생 횟수를 센다.
//   <iframe src="https://playlist-6r3.pages.dev/picker.html"></iframe>
//   <audio id="bgm" controls></audio>
//   <script src="https://playlist-6r3.pages.dev/metaverse.js" data-audio="#bgm"></script>
// 곡 선택 화면에서 고른 곡을 data-audio 의 <audio> 로 재생한다.
// 직접 재생하고 싶으면 data-audio 를 빼고 PlaylistPlays.track(audio, song) 만 부르면 횟수를 세어 준다.
(() => {
  const LISTEN_SEC = 20; // index.html 과 같은 기준: 20초(40초보다 짧은 곡은 절반) 이상 들으면 1회
  const script = document.currentScript, SITE = new URL(script.src).origin;
  const states = new WeakMap();

  async function count(url) {
    for (let n = 1; n <= 5; n++) {
      try { if ((await fetch(url, { cache: "no-store", keepalive: true })).ok) return; } catch (_) {}
      await new Promise((done) => setTimeout(done, 1500 * n));
    }
  }

  function watch(audio) {
    const s = { song: null, listened: 0, lastT: 0, lastClock: 0, counted: false };
    const mark = () => { s.lastT = audio.currentTime; s.lastClock = Date.now(); };
    s.reset = () => { s.listened = 0; s.counted = false; mark(); };
    const looped = () => audio.loop && s.lastT > audio.duration - 2 && audio.currentTime < 1.5; // 반복 재생은 한 바퀴마다 1회
    audio.addEventListener("seeked", () => { if (looped()) s.reset(); else mark(); });
    audio.addEventListener("ended", s.reset);
    audio.addEventListener("timeupdate", () => {
      if (looped()) s.reset();
      const d = audio.currentTime - s.lastT, wall = (Date.now() - s.lastClock) / 1000;
      const real = !audio.seeking && !audio.paused && d > 0 && d <= wall * audio.playbackRate + 5;
      mark();
      if (!s.song || s.counted || !real) return;
      s.listened += d;
      const dur = audio.duration, need = isFinite(dur) && dur > 0 ? Math.min(LISTEN_SEC, dur / 2) : LISTEN_SEC;
      if (s.listened < need || audio.currentSrc !== new URL(s.song.audio).href) return;
      s.counted = true;
      count(s.song.played);
    });
    return s;
  }

  // audio 가 song 을 재생하기 시작할 때 부른다
  function track(audio, song) {
    if (!states.has(audio)) states.set(audio, watch(audio));
    const s = states.get(audio);
    s.song = song;
    s.reset();
    s.lastT = 0;
  }
  window.PlaylistPlays = { track };

  const target = script.dataset.audio;
  let paused = false; // 플레이어로 전환하느라 멈췄는지
  if (target) addEventListener("message", (e) => {
    if (e.origin !== SITE || !e.data) return;
    const audio = document.querySelector(target), song = e.data.song;
    if (!audio) return;
    if (e.data.type === "playlist:player") { // 플레이어를 여는 동안 배경음악을 멈추고, 목록으로 돌아오면 이어서
      if (e.data.open) { paused = !audio.paused; audio.pause(); } else if (paused) { paused = false; audio.play().catch(() => {}); }
      return;
    }
    if (e.data.type !== "playlist:select") return;
    audio.src = song.audio;
    track(audio, song);
    audio.play().catch(() => {}); // 자동재생이 막히면 재생 버튼을 누르면 된다
  });
})();
