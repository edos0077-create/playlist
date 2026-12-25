"""무한성 스킨의 "함께 연주" 악보: 비파가 노래 멜로디를 따라 뜯을 음을 정한다. make_mr.py 가 쓴다.

노래방 채점용 멜로디(n)는 목소리를 있는 그대로 적은 것이라 꾸밈음·미끄러짐·말하듯 부른 곳까지 들어 있어, 악기로 치면 틀린 음처럼 들린다.
여기서는 곡의 조율과 조, 그 순간의 반주 화음을 함께 보고 목소리가 "부르려던 음" 을 고른다 (비터비).
결과: (조율 어긋남(반음 단위), [[시작, 길이, MIDI], ...])
"""
import numpy as np

BVER = "1"  # 만드는 방법을 바꾸면 올린다
SR, HOP, N = 11025, 256, 1024
STEP = HOP / SR
LO, HI = 45, 84  # 다루는 음
MAJOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR = np.array([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
SCALE = {0: (0, 2, 4, 5, 7, 9, 11), 1: (0, 2, 3, 5, 7, 8, 10)}


def track(m):
    """0.023초마다의 음 높이(소수 MIDI, 없으면 0), 또렷함, 크기."""
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(m, (N // 2, N)), N)[::HOP]
    lo, hi = SR // 900, SR // 75
    pitch, clear = np.zeros(len(fr)), np.zeros(len(fr))
    rms = np.sqrt((fr ** 2).mean(1))
    gate = float(np.percentile(rms, 90)) * 0.16
    lag = np.arange(hi + 2)
    for a in range(0, len(fr), 1024):
        b = fr[a:a + 1024] - fr[a:a + 1024].mean(1, keepdims=True)
        ac = np.fft.irfft(np.abs(np.fft.rfft(b, 2 * N, axis=1)) ** 2, axis=1)[:, :hi + 2]
        e = np.cumsum(b ** 2, 1)
        den = np.where(lag > 0, e[:, N - 1 - lag] + e[:, -1:] - np.where(lag > 0, e[:, np.maximum(lag - 1, 0)], 0), 2 * e[:, -1:])
        c = 2 * ac / (den + 1e-9)
        for i in np.flatnonzero(rms[a:a + 1024] >= gate):
            r = c[i]
            pk = np.flatnonzero((r[lo:hi] > r[lo - 1:hi - 1]) & (r[lo:hi] >= r[lo + 1:hi + 1])) + lo
            if len(pk) and r[pk].max() >= 0.6:
                p = pk[r[pk] >= 0.9 * r[pk].max()][0]
                d = r[p - 1] - 2 * r[p] + r[p + 1]
                pitch[a + i] = 69 + 12 * np.log2(SR / (p + (0.5 * (r[p - 1] - r[p + 1]) / d if d else 0)) / 440)
                clear[a + i] = r[p]
    return pitch, clear, rms


def chroma(b, frames, tune):
    """반주의 12음 세기, 목소리와 같은 칸마다. 0.37초 창, 한 칸 합이 1"""
    size, hop = 4096, HOP * 8
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(b, (size // 2, size)), size)[::hop]
    f = np.fft.rfftfreq(size * 2, 1 / SR)
    use = (f > 100) & (f < 2000)
    pos = 69 + 12 * np.log2(f[use] / 440) - tune
    near = np.round(pos)
    w = np.zeros((use.sum(), 12))
    w[np.arange(use.sum()), near.astype(int) % 12] = np.exp(-((pos - near) / 0.25) ** 2) / np.sqrt(f[use])
    mag = np.concatenate([np.abs(np.fft.rfft(fr[a:a + 256] * np.hanning(size), size * 2, axis=1))[:, use] @ w for a in range(0, len(fr), 256)])
    mag = mag / (mag.sum(1, keepdims=True) + 1e-6)
    return mag[np.minimum(np.arange(frames) // 8, len(mag) - 1)]


def key_of(h):
    return max((np.corrcoef(h, np.roll(p, k))[0, 1], k, q) for q, p in enumerate((MAJOR, MINOR)) for k in range(12))[1:]


def scale_at(ch, h):
    """칸마다 조 안의 음인지 [칸, 12]. 중간에 조가 바뀌는 곡도 있어 앞뒤 12초를 보고, 뚜렷하게 다를 때만 바꾼다."""
    whole = ch.mean(0) + 0.6 * h / max(h.sum(), 1e-6)
    root, minor = key_of(whole)
    tone = lambda k, q: np.isin((np.arange(12) - k) % 12, SCALE[q])
    base, out, w = tone(root, minor), np.empty((len(ch), 12), bool), int(12 / STEP)
    sums = np.vstack([np.zeros(12), np.cumsum(ch, 0)])
    for a in range(0, len(ch), 86):
        i, j = max(0, a - w), min(len(ch), a + w)
        c = (sums[j] - sums[i]) / (j - i)
        k = tone(*key_of(c + 0.15 * whole))
        out[a:a + 86] = k if c[k].sum() > c[base].sum() + 0.035 * c.sum() else base
    return out


def beat_grid(b):
    """반주에서 16분음표 간격과 시작점(초), 박자가 얼마나 또렷한지."""
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(b, (N // 2, N)), N)[::HOP // 2]
    mag = np.concatenate([np.log1p(30 * np.abs(np.fft.rfft(fr[a:a + 2048] * np.hanning(N), axis=1))) for a in range(0, len(fr), 2048)])
    o = np.maximum(np.diff(mag, axis=0), 0).sum(1)
    o = np.maximum(o - np.convolve(o, np.ones(43) / 43, "same"), 0)
    t = (np.arange(len(o)) + 1) * STEP / 2
    best = (0, 0, 0)
    size = 1 << 19
    f = np.fft.rfftfreq(size, STEP / 2)
    F = np.fft.rfft(o, size) / (o.sum() + 1e-9)
    ok = np.flatnonzero((f > 65 / 60) & (f < 170 / 60))
    total = sum(np.abs(np.interp(f[ok] * k, f, np.abs(F))) for k in (1, 2, 4))
    f0 = f[ok][total.argmax()]
    for g in f0 * 4 * (1 + np.linspace(-4e-4, 4e-4, 81)):  # 16분음표
        z = (o * np.exp(-2j * np.pi * g * t)).sum() / (o.sum() + 1e-9)
        if abs(z) > best[0]:
            best = (abs(z), 1 / g, (-np.angle(z) / (2 * np.pi * g)) % (1 / g))
    # 소리가 창에 들어오는 순간 먼저 커지므로 실제보다 0.028초 이르게 나온다 (시각을 아는 시험 소리로 잰 값)
    return best[0], best[1], (best[2] + 0.028) % (best[1] or 1)


def smooth_octaves(n, mid):
    """한 옥타브씩 튀는 곳을 편다. 음 이름은 그대로 두고 앞 음과 가까운 높이를 고른다."""
    if not n:
        return n
    up = np.array([-12, 0, 12])
    m = np.array([x[2] for x in n])[:, None] + up
    own = np.array([1.6, 0, 1.6]) + 0.22 * np.maximum(np.abs(m - mid) - 8, 0)
    s, bk = own[0], []
    for i in range(1, len(n)):
        far = np.abs(m[i - 1][:, None] - m[i])
        z = s[:, None] + 0.4 * np.maximum(far - 5, 0) * (0.5 if n[i][0] - n[i - 1][1] > 0.8 else 1)
        bk.append(z.argmin(0))
        s = z.min(0) + own[i]
    k = int(s.argmin())
    for i in range(len(n) - 1, -1, -1):
        n[i][2] = int(m[i][k])
        k = int(bk[i - 1][k]) if i else k
    return n


def score(voice, back, words=None):
    """voice, back: 11025Hz 목소리와 반주. words: word_times 의 결과 [[줄 시각, [글자 시각], 끝], ...]"""
    p, clear, rms = track(voice)
    on = p > 0
    if on.sum() < 40:
        return 0.0, []
    calm = on & (np.abs(np.gradient(p)) < 0.25)  # 미끄러지지 않는 곳만으로 조율을 잰다
    tune = float(np.angle((np.exp(2j * np.pi * p[calm]) * rms[calm]).sum()) / (2 * np.pi))
    ch = chroma(back, len(p), tune)
    q = np.where(on, p - tune, 0)
    h = np.bincount(np.round(q[calm]).astype(int) % 12, rms[calm], 12)
    inside = scale_at(ch, h)[:, np.arange(LO, HI + 1) % 12]

    # 비터비: 상태 = 음 40개 + 쉼. 부른 높이에 가깝고, 조 안에 있고, 반주와 어울리는 음을 고르되 음을 자주 바꾸면 벌점
    notes = np.arange(LO, HI + 1)
    d = np.abs(q[:, None] - notes)
    fold = np.minimum(d, np.abs(d - 12) + 1.6)  # 한 옥타브 튄 값도 조금 손해 보고 받아들인다
    cost = np.minimum(fold / 0.55, 5.0) ** 1.35 * np.clip((clear[:, None] - 0.45) * 2.2, 0.25, 1)
    cost += np.where(inside, 0, 0.75) - np.minimum(ch[:, notes % 12] * 12, 3) * 0.16
    cost[~on] = 1.6
    rest = np.where(on, 2.6, 0.0)
    cost = np.c_[cost, rest]
    K = len(notes)
    gap = np.abs(notes[:, None] - notes)
    move = np.full((K + 1, K + 1), 3.2)
    move[:K, :K] = np.where(gap == 0, 0, 4.2 + 0.16 * gap + np.where(gap > 7, 0.35 * (gap - 7), 0))
    move[K, K] = 0
    s, back_ = cost[0].copy(), np.zeros((len(cost), K + 1), "i2")
    for t in range(1, len(cost)):
        z = s[:, None] + move
        back_[t] = z.argmin(0)
        s = z.min(0) + cost[t]
    path = np.empty(len(cost), int)
    path[-1] = s.argmin()
    for t in range(len(cost) - 1, 0, -1):
        path[t - 1] = back_[t, path[t]]

    cut = np.flatnonzero(np.diff(path)) + 1
    runs = [[a * STEP, b * STEP, int(notes[path[a]])] for a, b in zip(np.r_[0, cut], np.r_[cut, len(path)]) if path[a] < K]
    # 같은 음을 이어 부르는 곳은 글자가 바뀔 때마다 다시 뜯는다
    syl = np.array(sorted({x for _, at, _ in (words or []) for x in at}))
    out = []
    for a, b, m in runs:
        inner = [float(x) for x in syl[(syl > a + 0.13) & (syl < b - 0.1)]] if len(syl) else []
        edge = [a]
        for x in inner:
            if x - edge[-1] >= 0.17:
                edge.append(x)
        out += [[x, y, m] for x, y in zip(edge, edge[1:] + [b])]
    # 스쳐 가는 짧은 음은 이어진 앞뒤 음에 붙이고, 홀로 있으면 버린다
    done = []
    for a, b, m in out:
        if b - a < 0.105:
            if done and a - done[-1][1] < 0.03:
                done[-1][1] = b
            continue
        if done and m == done[-1][2] and a - done[-1][1] < 0.05 and not (len(syl) and np.abs(syl - a).min() < 0.07):
            done[-1][1] = b
            continue
        done.append([a, b, m])
    # 음 높이가 자리 잡지 않은 곳(말하듯 부른 랩·추임새·숨소리)은 악기로 칠 음이 아니다
    keep = []
    for a, b, m in done:
        x = q[int(a / STEP):int(b / STEP) + 1]
        x = x[x > 0]
        if len(x) and np.mean(np.abs((x - m + 6) % 12 - 6) < 0.7) >= 0.5:
            keep.append([a, b, m])
    if not keep:
        return round(tune, 3), []
    keep = smooth_octaves(keep, float(np.median([x[2] for x in keep])))
    # 박자가 또렷한 곡은 뜯는 때를 16분음표 자리로 끌어당긴다
    sure, unit, first = beat_grid(back)
    if unit > 0.17:  # 느린 곡은 32분음표까지
        unit /= 2
        first %= unit
    out = []
    for a, b, m in keep:
        if sure > 0.12:
            g = first + round((a - first) / unit) * unit
            a += (g - a) * 0.8
        if out and a - out[-1][0] < 0.09:
            continue
        out.append([a, max(b, a + 0.1), m])
    return round(tune, 3), [[round(a, 2), round(b - a, 2), m] for a, b, m in out]
