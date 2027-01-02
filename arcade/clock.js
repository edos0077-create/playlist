// 게임 시계(오락실·바니 비트가 함께 쓴다): 스피커에서 지금 나오는 소리의 시각을 화면 시계(performance.now)로 바꾼다.
// 블루투스 이어폰이나 일부 휴대폰은 소리 시계가 뭉텅이로 가거나 늦음 값이 오락가락한다. 그 값을 그대로 따라가면 음표·화살표가 앞뒤로 튄다.
// 그래서 최근 0.7초의 가운데 값만 믿고, 화면 시계 위에서 천천히 다가간다. 다가가는 빠르기가 언제나 1보다 작아 음표가 거꾸로 가지 않는다
window.steadyClock = () => {
  let K = null; const mid = (l) => { const s = l.map((q) => q[1]).sort((a, b) => a - b); return s[s.length >> 1]; };
  const read = (ac, p) => {
    const c = ac.currentTime, late = ac.outputLatency || ac.baseLatency || 0, o = c - (late > 0 && late < 0.6 ? late : 0.03) - p; // 기기가 엉뚱한 값을 주면 음표가 화면 밖에 머문다
    const t = ac.getOutputTimestamp?.(); if (t && t.contextTime > 0 && t.performanceTime > 0) { const q = t.contextTime - t.performanceTime / 1000; if (Math.abs(q - o) < 0.35) return { c, o: q, good: 1 }; } return { c, o, good: 0 };
  };
  return {
    reset() { K = null; },
    at(ac, perf) {
      const p = performance.now() / 1000;
      if (!K || p - K.p > 0.004) {
        const r = read(ac, p); if (!K) K = { o: r.o, p, from: p, q: [], good: r.good, seen: p, c: r.c, moved: p };
        const dt = Math.min(0.1, p - K.p); K.p = p; if (r.c !== K.c) { K.c = r.c; K.moved = p; }
        if (p - K.moved > 0.4) { K.q = []; K.o = Math.min(K.o, r.o); } // 소리가 정말 멈췄으면(전화 등) 음표도 멈춘다
        else {
          if (r.good >= K.good || p - K.seen > 1) { if (r.good !== K.good) { K.q = []; K.good = r.good; } K.seen = p; K.q.push([p, r.o]); } // 두 가지 값을 섞어 쓰지 않는다
          while (K.q.length > 1 && K.q[0][0] < p - 0.7) K.q.shift();
          if (K.q.length) { const d = mid(K.q) - K.o, lim = p - K.from < 2 ? 0.2 : 0.06; if (Math.abs(d) > 0.5) K.o += d; else K.o += Math.max(-lim * dt, Math.min(lim * dt, d * dt * 4)); }
        }
      }
      return perf / 1000 + K.o;
    },
  };
};
