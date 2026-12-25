"""무한성 스킨의 "함께 연주" 악보: 비파가 노래 멜로디를 따라 뜯을 음을 정한다. make_mr.py 가 쓴다.

노래방 채점용 멜로디(n)는 목소리를 있는 그대로 적은 것이라 꾸밈음·미끄러짐·말하듯 부른 곳까지 들어 있어, 악기로 치면 틀린 음처럼 들린다.
여기서는 곡의 조율과 조, 그 순간의 반주 화음을 함께 보고 목소리가 "부르려던 음" 을 고른다 (비터비).
가락만 한 음씩 치면 연습하는 것처럼 들리므로, 화음을 잡고 기타 치듯 편곡한다 (guitar). 박자를 찾지 못한 곡만 예전 방식(perform)으로 한다.
결과: (조율 어긋남(반음 단위), 단독 연주, 함께 연주, 거문고). 연주는 [[시작, 길이, MIDI, 세기 0~1, 1: 미끄러져 들어감 + 2: 떨림], ...]
단독 연주는 비파가 노래하듯 가락을 이끌고, 함께 연주는 가락을 가수에게 맡기고 노래가 쉴 때만 나선다.
"""
import collections
import re

import numpy as np

BVER = "6"  # 만드는 방법을 바꾸면 올린다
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


def score(voice, back, words=None, lyrics=""):
    """voice, back: 11025Hz 목소리와 반주. words: word_times 의 결과 [[줄 시각, [글자 시각], 끝], ...], lyrics: 가사 파일 내용 (후렴을 찾는다)"""
    p, clear, rms = track(voice)
    on = p > 0
    if on.sum() < 40:
        return 0.0, [], [], []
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
    done, quick = [], []
    for a, b, m in out:
        if b - a < 0.105:
            if b - a >= 0.06:
                quick.append([a, b, m])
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
        if len(x) and np.mean(np.abs((x - m + 6) % 12 - 6) < 0.7) >= 0.5 or (len(x) > 4 and np.std(x) < 0.3):
            real = x + np.round((m - x) / 12) * 12  # 또렷하게 다른 음으로 불렀으면 조보다 목소리를 따른다
            c = int(np.round(np.median(real)))
            if c != m and np.mean(np.abs(real - c) < 0.35) >= 0.55:
                m = c
            keep.append([a, b, m])
    if not keep:
        return round(tune, 3), [], [], []
    keep = smooth_octaves(keep, float(np.median([x[2] for x in keep])))
    # 박자가 또렷한 곡은 뜯는 때를 16분음표 자리로 끌어당긴다
    sure, unit, first = beat_grid(back)
    steady = sure > 0.12
    div = 4  # 한 박을 몇 칸으로 나눴는지
    if unit > 0.17:  # 느린 곡은 32분음표까지
        unit, div = unit / 2, 8
    out = []
    for a, b, m in keep:
        if steady:
            g = first + round((a - first) / unit) * unit
            a += float(np.clip((g - a) * 0.6, -0.03, 0.03))  # 목소리에서 멀어지지 않을 만큼만
        if out and a - out[-1][0] < 0.09:
            continue
        out.append([a, max(b, a + 0.1), m])
    g = grid(back)
    if g:
        inside, loud, extra = scale_at(ch, h), chorus(lyrics, len(back) / SR), interlude(back, ch, g, out, tune)
        solo, low = guitar(out, ch, inside, back, g, q, loud, extra, rms)
        return round(tune, 3), solo, guitar(out, ch, inside, back, g, q, loud, extra, rms, False)[0], low
    return round(tune, 3), perform(out, ch, scale_at(ch, h), back, unit, first, div, steady, q, quick), [], []


def downbeat(back, ch, unit, first, div):
    """(0.01초마다의 크기, 첫 마디가 시작하는 때)"""
    end = len(back) / SR
    # 박의 첫 칸과 마디의 첫 박: 소리가 새로 커지는 곳, 화음이 바뀌고 낮은 소리가 나는 곳
    env = np.sqrt(np.convolve(back.astype("f8") ** 2, np.ones(220) / 220, "same")[::110])
    rise = np.maximum(np.diff(env, prepend=env[0]), 0)
    cells = int((end - first) / unit)
    hit = np.array([rise[int((first + i * unit) / 0.009977) - 1:int((first + i * unit) / 0.009977) + 4].sum() for i in range(cells)])
    p0 = int(np.argmax([hit[i::div].mean() for i in range(div)])) if cells > div * 8 else 0
    first += p0 * unit
    beats = int((end - first) / (unit * div))
    seg = [ch[int((first + i * unit * div) / STEP):max(int((first + (i + 1) * unit * div) / STEP), int((first + i * unit * div) / STEP) + 1)].mean(0) for i in range(beats)]
    turn = np.array([0] + [np.abs(seg[i] - seg[i - 1]).sum() for i in range(1, beats)])
    b0 = int(np.argmax([turn[i::4].mean() for i in range(4)])) if beats > 16 else 0
    first += b0 * unit * div
    return env, first


GVER = "2"


def onsets(b):
    """0.0116초마다 소리가 새로 커지는 정도 (느린 흐름은 뺀다)와 그 시각"""
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(b, (N // 2, N)), N)[::HOP // 2]
    mag = np.concatenate([np.log1p(30 * np.abs(np.fft.rfft(fr[a:a + 2048] * np.hanning(N), axis=1))) for a in range(0, len(fr), 2048)])
    o = np.maximum(np.diff(mag, axis=0), 0)
    o = o.sum(1) + 1.5 * o[:, 1:14].sum(1) * o.shape[1] / 60  # 북처럼 낮은 소리를 더 친다
    o = np.maximum(o - np.convolve(o, np.ones(43) / 43, "same"), 0)
    return np.minimum(o / (np.sqrt(np.convolve(o ** 2, np.ones(431) / 431, "same")) + 0.15 * o.std() + 1e-9), 4), STEP / 2


def grid(back):
    """박을 하나하나 따라간다 (곡 중간에 빠르기가 조금 달라져도 맞게): [첫 마디가 시작하는 박의 번호, 첫 박(ms), 다음 박까지(ms), ...]"""
    o, dt = onsets(back)
    _, unit, _ = beat_grid(back)
    beat = unit * 4
    while beat > 0.72:
        beat /= 2
    while beat < 0.36:
        beat *= 2
    P = beat / dt
    near = np.arange(int(P * 0.6), int(P * 1.6) + 1)
    cost = 130 * np.log(near / P) ** 2
    z = np.convolve(o, np.hanning(7) / np.hanning(7).sum(), "same")
    C, bk = np.zeros(len(z)), np.full(len(z), -1)
    for t in range(len(z)):
        k = t - near
        k = k[k >= 0]
        C[t] = z[t]
        if len(k):
            q = C[k] - cost[:len(k)]
            m = int(q.argmax())
            if q[m] > 0:
                C[t] += q[m]
                bk[t] = k[m]
    t = len(z) - int(P) + int(C[-int(P):].argmax())
    path = []
    while t >= 0:
        path.append(t)
        t = int(bk[t])
    x = np.array(path[::-1], float)
    if len(x) < 32:
        return None
    # 이웃 박들과 고르게 이어지도록 편다 (앞뒤 네 박의 직선)
    y = x.copy()
    for i in range(len(x)):
        a, b = max(0, i - 4), min(len(x), i + 5)
        w = np.arange(a, b) - i
        y[i] = np.polyfit(w, x[a:b], 1)[1]
    sec = (y + 1) * dt + 0.028
    while sec[0] - beat > 0:
        sec = np.concatenate([[sec[0] - (sec[1] - sec[0])], sec])
    ch = chroma(back, int(len(back) / HOP) + 1, 0)
    at = np.minimum((sec / STEP).astype(int), len(ch) - 1)
    seg = np.array([ch[a:max(b, a + 1)].mean(0) for a, b in zip(at[:-1], at[1:])])
    turn = np.concatenate([[0], np.abs(np.diff(seg, axis=0)).sum(1)])
    b0 = int(np.argmax([turn[k::4].mean() for k in range(4)]))
    ms = np.round(sec * 1000).astype(int)
    return [b0, int(ms[0]), *np.diff(ms).tolist()]


def chords(ch, inside, unit, first, div, bars):
    """반 마디마다의 화음 [근음, 구성음 셋]. 조 안의 화음을 좋아하고, 자주 바뀌지 않게 한다."""
    kinds = [(k, [(k + x) % 12 for x in t]) for k in range(12) for t in ((0, 4, 7), (0, 3, 7))]
    tpl = np.zeros((24, 12))
    for i, (k, t) in enumerate(kinds):
        tpl[i, t] = (1.1, 0.8, 0.9)
    half = unit * div * 2
    cost = []
    for n in range(bars * 2):
        a, b = (int(min(max((first + (n + x) * half) / STEP, 0), len(ch) - 1)) for x in (0, 1))
        c = ch[a:b + 1].mean(0)
        c = c / (np.linalg.norm(c) + 1e-6)
        ok = inside[a]
        cost.append([-3 * float(c @ tpl[i]) / 1.63 + 0.35 * sum(not ok[x] for x in t) for i, (_, t) in enumerate(kinds)])
    cost = np.array(cost)
    s, bk = cost[0].copy(), []
    for c in cost[1:]:
        z = s[:, None] + 0.12 * (1 - np.eye(24))
        bk.append(z.argmin(0))
        s = z.min(0) + c
    k, path = int(s.argmin()), []
    for i in range(len(cost) - 1, -1, -1):
        path.append(kinds[k])
        k = int(bk[i - 1][k]) if i else k
    return path[::-1]


SWEET = (0, 3, 4, 5, 7, 8, 9)  # 목소리와 함께 울려도 부딪히지 않는 간격(반음)


def perform(mel, ch, inside, back, unit, first, div, steady, q, quick=()):
    """가락 [[시작, 끝, MIDI], ...] 을 비파 연주로 편곡한다. 노래하는 동안에는 목소리를 바짝 따라가고, 화려한 연주는 노래가 쉴 때 한다.
    q: 칸마다 부른 음 높이(조율을 뺀 것, 없으면 0)"""
    if not mel:
        return []
    rnd = np.random.default_rng(len(mel) * 7 + 1)
    # 가락이 가운데 줄에 오게 옥타브를 정한다
    med = np.median([x[2] for x in mel])
    up = 12 if med < 60 else -12 if med > 74 else 0
    mel = [[a, b, m + up] for a, b, m in mel]
    end = len(back) / SR
    first %= unit
    env, first = downbeat(back, ch, unit, first, div)
    bars = max(1, int((end - first) / (unit * div * 4)) + 1)
    chord = chords(ch, inside, unit, first, div, bars)
    bar = unit * div * 4
    cell = lambda t: int(round((t - first) / unit))
    at = lambda i: first + i * unit
    chord_at = lambda t: chord[int(np.clip((t - first) / (bar / 2) + 0.02, 0, len(chord) - 1))]
    loud = np.array([env[int(max(0, at(i)) / 0.009977):int(max(0, at(i)) / 0.009977) + 200].mean() if at(i) < end - 2 else 0 for i in range(-div * 4, bars * div * 4 + 1)])
    top = np.percentile(loud, 90) + 1e-6
    push = lambda t: float(np.clip(loud[int(np.clip(cell(t) + div * 4, 0, len(loud) - 1))] / top, 0.25, 1))  # 곡이 조용하면 연주도 조용하고 성기게
    out = []

    def tone(m, pcs, lo=48):
        """m 아래로 가장 가까운 화음 음들 (높은 것부터)."""
        return [x for x in range(m - 1, lo - 1, -1) if x % 12 in pcs]

    def add(t, l, m, v, slide=0):
        if t >= 0.05 and t < end - 0.1 and 40 <= m <= 88:
            out.append([t + float(rnd.normal(0, 0.003)), l, int(m), float(np.clip(v * (1 + rnd.normal(0, 0.05)), 0.12, 1)), slide])

    def strum(t, m, v, n=3):
        """낮은 줄부터 긁어 올려 마지막에 가락이 닿게."""
        k, pcs = chord_at(t + 0.05)
        low = [x for x in tone(m - 2, pcs, 45) if (m - x) % 12 in SWEET][:n][::-1]
        for j, x in enumerate(low):
            add(t - (len(low) - j) * 0.017, 0.3, x, v * 0.42)

    def scale_run(a, z, start, goal, v0, v1):
        """a 칸부터 z 칸 앞까지 음계로 훑어 goal 로 간다."""
        n = z - a
        if n < 1:
            return
        ok = inside[int(np.clip(at(a) / STEP, 0, len(inside) - 1))]
        k, pcs = chord_at(at(a))
        five = [x for x in range(48, 87) if ok[x % 12]]
        idx = lambda m: min(range(len(five)), key=lambda q: abs(five[q] - m))
        g = idx(goal)
        up_ = start <= goal
        # 목표에서 거꾸로 센다. 거리가 남으면 가운데서 한 번 꺾는다
        path = []
        q = g
        far = max(3, abs(g - idx(start)))
        for j in range(n):
            leg = (j // far) % 2
            q += (-1 if up_ else 1) * (1 if leg == 0 else -1)
            path.append(five[int(np.clip(q, 0, len(five) - 1))])
        for j, m in enumerate(path[::-1]):
            i = a + j
            add(at(i), unit * 1.1, m, (v0 + (v1 - v0) * j / max(1, n - 1)) * (1.15 if (i % (div // 2)) == 0 else 0.85))

    prev_end = -9
    for i, (a, b, m) in enumerate(mel):
        nxt = mel[i + 1][0] if i + 1 < len(mel) else min(end, b + bar)
        c, p = cell(a), push(a)
        open_ = a - prev_end > 3 * unit  # 소절의 시작
        pos = c % div
        v = (0.95 if pos == 0 else 0.82 if pos == div // 2 else 0.7) * (0.72 + 0.28 * p)
        hold = min(b, nxt) - a
        k, pcs = chord_at(a + 0.02)
        if open_ or (c % (div * 4) == 0 and hold > 2.5 * unit):
            strum(a, m, v, 3 if p > 0.55 else 2)
        # 목소리가 아래에서 밀고 올라올 때만 비파도 밀어 올린다
        head = q[int(a / STEP):int(a / STEP) + 5]
        head = (head[head > 0] + up - m + 6) % 12 - 6
        add(a, max(hold, 0.12), m, v, 1 if hold > 0.2 and len(head) > 1 and -2.2 < head[0] < -0.6 else 0)
        # 다음 음까지 남은 칸을 채운다
        n = cell(nxt) - c if steady else int((nxt - a) / unit)
        ring = max(1, int(round((min(b, nxt) - a) / unit)))
        sung = min(n, ring)  # 목소리가 이 음을 내고 있는 칸
        near = [x for x in tone(m, pcs, 50) if (m - x) % 12 in SWEET][:2] or [m - 12]
        time = (lambda j: at(c + j)) if steady else (lambda j: a + j * unit)
        shaking = hold > div * unit * 0.9 and p > 0.4
        if shaking:  # 길게 끄는 음은 같은 음을 떨어 쳐서 목소리와 함께 끈다: 작게 시작해 커졌다가 잦아든다
            t, stop = a + unit, a + hold - 0.05
            while t < stop:
                w = (t - a) / (stop - a)
                add(t, 0.1, m, (0.26 + 0.3 * np.sin(np.pi * min(1, w * 1.1))) * (0.6 + 0.4 * p))
                t += unit / 2 if unit > 0.135 else unit * 2 / 3 if unit > 0.12 else unit
        else:  # 같은 음을 빠르게 되뜯고, 사이에 어울리는 낮은 음을 하나씩
            for j in range(1, sung):
                left = a + hold - time(j)
                if left < 0.07 or (p < 0.62 and (c + j) % max(2, div // 2)):
                    continue
                x = m if j % 2 == 0 else near[(j // 2 + i) % len(near)]
                add(time(j), min(left, unit * 1.5), x, (0.4 if x == m else 0.27) * (0.55 + 0.45 * p))
        free = c + ring + 1  # 노래가 쉬는 곳: 여기서부터 비파가 나선다
        z0 = c + n
        if steady and z0 - free >= 2:
            goal = mel[i + 1][2] if i + 1 < len(mel) else m
            run = min(z0 - free, div * 2 if n >= div * 3 else div)
            if n > div * 9:
                riff(add, at, chord_at, push, inside, free, z0 - run, m, div, unit)
            else:
                for j in range(free, z0 - run):
                    if p < 0.62 and j % 2:
                        continue
                    _, pc = chord_at(at(j))
                    low = tone(m, pc) or [m - 12]
                    add(at(j), unit * 1.8, low[(0, 1, 2, 1)[(j - free) % 4] % len(low)], (0.5 if (j - free) % 2 == 0 else 0.38) * push(at(j)))
            if i + 1 < len(mel) and push(at(z0 - 1)) > 0.35:
                scale_run(z0 - run, z0, goal - 7 if n > div * 9 else m, goal, 0.34, 0.62)  # 다음 소절로 훑어 간다
        prev_end = min(b, nxt)
    for a, b, m in quick:  # 목소리가 스치듯 지나간 꾸밈음
        if any(x[0] - 0.3 < a < x[1] + 0.05 for x in mel):
            add(a, b - a, m + up, 0.45)
    busy = lambda t: next((x[2] for x in mel if x[0] - 0.05 <= t < x[1]), None)
    if steady:
        for n in range(bars):
            for half in (0, 2):
                t = first + n * bar + half * unit * div
                if mel[0][0] - bar < t < mel[-1][1] + bar and push(t) > 0.4:
                    k, _ = chord_at(t)
                    x = busy(t)
                    if x is not None and (x - k) % 12 not in SWEET:
                        continue
                    add(t, 0.4, 45 + (k - 45) % 12, (0.5 if half == 0 else 0.38) * push(t))
        if mel[0][0] - first > bar * 1.5:  # 전주
            z = cell(mel[0][0])
            riff(add, at, chord_at, push, inside, max(cell(0.4), z - div * 4 * 8), z - div * 2, mel[0][2], div, unit)
            scale_run(z - div * 2, z, mel[0][2] - 9, mel[0][2], 0.3, 0.6)
    out.sort(key=lambda x: x[0])
    # 같은 음이 한순간에 겹치면 센 것만
    done = []
    for e in out:
        same = next((q for q in done[-6:] if q[2] == e[2] and e[0] - q[0] < 0.045), None)
        if same is not None:
            same[3] = max(same[3], e[3])
            continue
        done.append(e)
    return [[round(t, 3), round(l, 2), m, round(v, 2), k] for t, l, m, v, k in done]


OPEN = (40, 45, 50, 55, 59, 64)  # 기타 여섯 줄


def shape(k, t):
    """근음 k, 구성음 t 의 화음을 여섯 줄에서 네 칸 안에 짚는 자리. 근음이 맨 아래에 온다. 안 쓰는 줄은 None"""
    pcs, best = {(k + x) % 12 for x in t}, None
    for pos in range(9):
        s = [next((o + f for f in ([0] if pos <= 1 else []) + list(range(max(pos, 1), pos + 4)) if (o + f) % 12 in pcs), None) for o in OPEN]
        for lo in (0, 1, 2):
            if s[lo] is None or s[lo] % 12 != k or None in s[lo:]:
                continue
            cost = pos * 0.55 + lo * 0.8 + (3 - len({x % 12 for x in s[lo:]})) * 4
            if best is None or cost < best[0]:
                best = cost, [None] * lo + s[lo:]
    return best and best[1]


def chorus(lyrics, end):
    """후렴 [[시작, 끝], ...]: 가사에서 똑같이 되풀이되는 줄이 이어지는 곳"""
    line = [(int(m) * 60 + float(x), re.sub(r"\W", "", t)) for m, x, t in re.findall(r"^\[(\d+):([\d.]+)\](.*)$", lyrics or "", re.M)]
    many = collections.Counter(t for _, t in line if len(t) > 3)
    out = []
    for i, (a, t) in enumerate(line):
        if many[t] < 2:
            continue
        b = min(line[i + 1][0] if i + 1 < len(line) else end, a + 7)
        if out and a - out[-1][1] < 6:
            out[-1][1] = b
        else:
            out.append([a, b])
    return [x for x in out if x[1] - x[0] > 7]


def interlude(back, ch, g, mel, tune):
    """노래가 쉬는 곳(전주·간주)에서 반주의 앞선 가락을 8분음표 자리마다 고른다. [[시작, 끝, 음], ...]"""
    beats, size, hop = np.cumsum(g[1:]) / 1000, 4096, HOP * 4
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(back, (size // 2, size)), size)[::hop]
    f, notes = np.fft.rfftfreq(size * 2, 1 / SR), np.arange(62, 80)
    mag = np.concatenate([np.log1p(np.abs(np.fft.rfft(fr[a:a + 256] * np.hanning(size), size * 2, axis=1))) for a in range(0, len(fr), 256)])
    at = lambda m: mag[:, np.minimum(np.round(440 * 2 ** ((m + tune - 69) / 12) * size * 2 / SR).astype(int), len(f) - 1)]
    sal = at(notes) + 0.5 * at(notes + 12) + 0.3 * at(notes + 19) - 0.35 * at(notes - 12)
    bt = lambda x: float(np.interp(x, np.arange(len(beats)), beats))
    out, free = [], []
    edge = [0.0] + [x for a, b, _ in mel for x in (a, b)] + [min(len(back) / SR, bt(len(beats) - 1))]
    for a, b in zip(edge[::2], edge[1::2]):
        if b - a > 2.2:
            free.append((a + (0.25 if a else 0), b - 0.35))
    for a, b in free:
        cells = [(bt(k / 2), bt(k / 2 + 0.5)) for k in range(int(g[0]) * 2, len(beats) * 2 - 2) if bt(k / 2) >= a and bt(k / 2 + 0.5) <= b]
        cost = []
        for x, y in cells:
            z = sal[int(x * SR / hop) + 1:max(int(y * SR / hop) + 1, int(x * SR / hop) + 2)]
            z = z.mean(0) if len(z) else np.zeros(len(notes))
            c = ch[min(int(x / STEP), len(ch) - 1):int(y / STEP) + 1].mean(0)
            rank = (c[None, :] > c[notes % 12][:, None]).sum(1)
            cost.append(-(z - z.mean()) / (z.std() + 1e-6) + np.where(rank > 5, 4, 0.12 * rank))
        if len(cells) < 3:
            continue
        gap = np.abs(notes[:, None] - notes)
        move = np.where(gap == 0, 0, 0.35 + 0.09 * gap + np.where(gap > 7, 0.4 * (gap - 7), 0))
        s, bk = cost[0], []
        for c in cost[1:]:
            z = s[:, None] + move
            bk.append(z.argmin(0))
            s = z.min(0) + c
        k = [int(s.argmin())]
        for p in bk[::-1]:
            k.append(int(p[k[-1]]))
        for n, ((x, y), i) in enumerate(zip(cells, k[::-1])):
            if out and out[-1][2] == notes[i] and x - out[-1][1] < 0.02 and y - out[-1][0] < (y - x) * 4.2:
                out[-1][1] = y
            else:
                out.append([x, y, int(notes[i])])
    return out


def guitar(mel, ch, inside, back, g, q, loudly, extra, loud, solo=True):
    """기타 치듯: 화음을 잡고 엄지는 낮은 줄, 손가락은 높은 줄을 뜯는다. 줄은 다시 뜯거나 화음이 바뀔 때까지 울려 서로 겹친다.
    후렴(loudly)은 여러 줄을 긁어 친다. g: grid 의 결과, extra: 노래가 쉬는 곳의 가락, loud: 목소리의 크기
    solo: 가락을 맨 위에 또렷이 세운다. 아니면 가락을 가수에게 맡기고 성기게 받친다"""
    rnd = np.random.default_rng(len(mel) * 7 + 5)
    beats, b0, end = np.cumsum(g[1:]) / 1000, g[0], len(back) / SR
    bt = lambda x: float(np.interp(x, np.arange(len(beats)), beats))  # 박 번호를 시각으로
    pace = float(np.median(np.diff(beats)))
    fast = pace < 0.47  # 빠른 곡은 8분음표까지만
    bars = (len(beats) - b0 - 1) // 4
    env = np.sqrt(np.convolve(back.astype("f8") ** 2, np.ones(SR) / SR, "same")[::SR // 10])
    top = np.percentile(env, 90) + 1e-9
    push = lambda t: float(np.clip(env[min(len(env) - 1, int(max(t, 0) * 10))] / top, 0.4, 1))
    if not loudly:  # 되풀이되는 가사가 없으면 반주가 큰 곳
        size = np.array([push(bt(b0 + 4 * n + 2)) for n in range(bars)])
        size = np.convolve(np.pad(size, 2, "edge"), np.ones(5) / 5, "valid") if bars else size
        loudly = [[bt(b0 + 4 * n), bt(b0 + 4 * n + 4)] for n in range(bars) if size[n] >= max(0.8, np.percentile(size, 55))]
    # 반 마디마다의 화음. 마디 가운데서는 덜 바꾼다
    kinds = [(k, t) for k in range(12) for t in ((0, 4, 7), (0, 3, 7))]
    shapes = [shape(*x) for x in kinds]
    tpl = np.zeros((24, 12))
    for i, (k, t) in enumerate(kinds):
        tpl[i, [(k + x) % 12 for x in t]] = (1.1, 0.8, 0.9)
    fit = []
    for n in range(bars * 2):
        a, b = (min(int(bt(b0 + (n + x) * 2) / STEP), len(ch) - 1) for x in (0, 1))
        c = ch[a:max(b, a + 1)].mean(0)
        ok = inside[a]
        fit.append([99 if shapes[i] is None else -3 * float(c @ tpl[i]) / (np.linalg.norm(c) + 1e-6) / 1.63 + 0.5 * sum(not ok[(k + x) % 12] for x in t) for i, (k, t) in enumerate(kinds)])
    if not fit:
        return [], []
    s, bk = np.array(fit[0]), []
    for n, c in enumerate(fit[1:], 1):
        z = s[:, None] + (0.32 if n % 2 else 0.14) * (1 - np.eye(24))
        bk.append(z.argmin(0))
        s = z.min(0) + c
    path = [int(s.argmin())]
    for p in bk[::-1]:
        path.append(int(p[path[-1]]))
    path = path[::-1]
    # 가락: 글자마다 되뜯지 않고 이어 울린다
    med = np.median([x[2] for x in mel])
    up = 12 if med < 60 else -12 if med > 74 else 0
    line = []
    for a, b, m in mel:
        m += up
        if line:
            p = line[-1]
            gap = a - p[0]
            if a - p[1] < 0.12 and ((m == p[2] and gap < 0.45) or gap < 0.2 or (b - a < 0.13 and gap < 0.3)):
                p[1] = max(p[1], b)
                continue
        line.append([a, b, m])
    shown = sorted(line + [[a, b, m] for a, b, m in extra])
    starts = np.array([x[0] for x in shown])

    def sung(t):
        i = int(np.searchsorted(starts, t + 0.09)) - 1
        return shown[i] if i >= 0 and t < shown[i][1] + 0.05 else None

    def real(t, stop, m):  # 그 순간 반주에 없는 음이면 가까운 있는 음으로 바꾼다. 마땅한 것이 없으면 None
        a = min(int(t / STEP), len(ch) - 1)
        c = ch[a:max(a + 4, int(min(stop, t + 0.7) / STEP))].mean(0)
        rank = lambda x: int((c > c[x % 12]).sum())
        if rank(m) < 5:
            return m
        return next((m + d for d in (-1, 1, -2, 2, -3, 3) if rank(m + d) < 4), None)

    hits, tick = onsets(back)
    clash = lambda m, y: y and (m > y[2] - 2 or (y[2] - m) % 12 in (1, 2, 10, 11))
    ev = []  # [시각, 줄, 음, 세기, 울림이 끝나는 때, 미끄러짐]

    def pluck(t, st, m, v, stop, slide=0, sd=0.005):
        if 0.05 < t < end - 0.2:
            if st < 9:
                m = real(t, stop, m)
                y = q[int(t / STEP) + 2:int((t + 0.25) / STEP) + 2]
                y = y[y > 0]
                if m is None or (len(y) > 2 and 0.6 < abs((m - np.median(y) + 6) % 12 - 6) < 1.5):  # 가수의 음과 반음으로 부딪히면 쉰다
                    return
                k = int(t / tick)
                v *= (0.8 if solo else 1) * (0.72 + 0.4 * min(1, hits[max(0, k - 3):k + 5].max(initial=0) / 1.6))  # 원곡이 치는 자리에서 더 세게
            ev.append([t + float(np.clip(rnd.normal(0, sd), -0.012, 0.012)), st, int(m), float(np.clip(v * (1 + rnd.normal(0, 0.07)), 0.1, 1)), stop, slide])

    for n in range(bars):
        base = b0 + n * 4
        t0 = bt(base)
        if t0 > line[-1][1] + 8 * pace:  # 노래가 끝나고 두 마디 뒤에 멈춘다
            break
        wide = any(a - 0.4 <= t0 < b for a, b in loudly)
        rest = n % 2 == 1 and not any(sung(bt(base + x)) for x in (2.25, 2.75, 3.25, 3.75))
        for h in (0, 1):
            j = n * 2 + h
            sh, same = shapes[path[j]], h and path[j - 1] == path[j]
            low = next(i for i in range(6) if sh[i] is not None)
            stop = bt(base + h * 2 + 2) + (1.6 if j + 1 < len(path) and path[j + 1] == path[j] else 0)
            p = 0.62 + 0.38 * push(bt(base + h * 2))
            when = lambda x: bt(base + h * 2 + x) + (0.007 if x * 4 % 2 else 0)

            def one(x, st, v):
                t, m = when(x), sh[st]
                y = sung(t)
                if y and st >= 3:  # 노래와 부딪히거나 가락보다 높은 줄은 비운다
                    if clash(m, y):
                        st, m = 2, sh[2]
                    v *= 0.85
                if m is not None:
                    pluck(t, st, m, v * p, stop)

            def sweep(x, down, v, lo, hi):
                ss = [i for i in range(lo, hi + 1) if sh[i] is not None][::1 if down else -1]
                t = when(x)
                y, gap = sung(t), (0.011 if down else 0.009) + rnd.random() * 0.004
                for i, st in enumerate(ss):
                    if y and (sh[st] > y[2] - 2 or (y[2] - sh[st]) % 12 in (1, 11)):
                        continue
                    pluck(t + (i - (len(ss) - 1) * 0.4) * gap, st, sh[st], v * p * (1 - 0.06 * i) * (0.9 if st > 3 else 1), stop, 0, 0.0015)

            if not solo:  # 함께 연주: 노래하는 동안은 성기게, 쉬는 동안은 조금 더 채운다
                busy = any(sung(when(x)) for x in (0, 0.5, 1, 1.5))
                if wide and (h == 0 or not same):
                    sweep(0, True, 0.5, low, 4)
                else:
                    one(0, low + 1 if same else low, 0.46)
                for x, st, v in ((1, 3, 0.34), (1.5, 4, 0.3)) if busy else ((0.5, 3, 0.32), (1, 4, 0.36), (1.5, 3, 0.32)):
                    one(x, max(st, low + 1), v)
                continue
            if wide:  # 후렴: 긁어 치기
                if h == 0:
                    sweep(0, True, 0.62, low, 5)
                    sweep(1, True, 0.4, 2, 4)
                    sweep(1.5, False, 0.33, 2, 5)
                else:
                    if same:
                        one(0, low, 0.5)
                    else:
                        sweep(0, True, 0.5, low, 5)
                    sweep(0.5, False, 0.3, 3, 5)
                    sweep(1, True, 0.44, low + 1, 4)
                    sweep(1.5, False, 0.33, 2, 5)
                    if not fast and rnd.random() < 0.5:
                        sweep(1.75, True, 0.22, 2, 4)
                continue
            if n % 4 == 0 and h == 0:  # 네 마디의 첫 박은 화음을 천천히 굴려 연다
                y = sung(t0)
                for i, st in enumerate([low, 3, 4, 5]):
                    if not (st >= 3 and clash(sh[st], y)):
                        pluck(t0 + i * 0.028, st, sh[st], (0.62 if i == 0 else 0.36) * p, stop, 0, 0.002)
                pat = ((0.5, 3, 0.3), (1, 2, 0.36), (1.5, 4, 0.32))
            else:
                fifth = low + 1 if sh[low + 1] % 12 != sh[low] % 12 else low + 2
                one(0, fifth if same else low, 0.5 if h else 0.6)
                pat = (((0.5, 3, 0.32), (1, 4, 0.36), (1.5, 3, 0.3)), ((0.5, 2, 0.32), (0.75, 3, 0.26), (1, 4, 0.38), (1.5, 3, 0.3)),
                       ((0.5, 3, 0.32), (1, 5, 0.36), (1.25, 4, 0.26), (1.5, 3, 0.32)), ((0.5, 4, 0.33), (1, 3, 0.33), (1.5, 5, 0.33), (1.75, 4, 0.24)))[int(rnd.choice(4, p=(0.4, 0.25, 0.2, 0.15)))]
            for x, st, v in pat:
                if not (fast and x * 4 % 2):
                    one(x, max(st, low + 1), v)
            if rest and h:  # 노래가 쉬는 끝에 짧은 꾸밈
                t = bt(base + 3.5)
                ok = inside[min(int(t / STEP), len(inside) - 1)]
                hi = next((m for m in range(sh[4] + 1, sh[4] + 4) if ok[m % 12]), sh[4])
                for x, m, v in ((0, sh[4], 0.36), (0.085, hi, 0.24), (0.2, sh[4], 0.26)):
                    pluck(t + x, 4, m, v * p, stop)
    size = np.array([loud[int(a / STEP):int(b / STEP) + 1].max() for a, b, _ in line])
    size = np.clip(size / (np.percentile(size, 85) + 1e-9), 0.3, 1.1) ** 0.6
    tune = [(a, b, m, float(v), True) for (a, b, m), v in zip(line, size)] if solo else []
    tune = sorted(tune + [(a, b, m, 0.62 + 0.25 * push(a), False) for a, b, m in extra if a < line[-1][1] + 8 * pace])
    for i, (a, b, m, v, voice) in enumerate(tune):  # 가락: 부른 세기를 따라 숨 쉬듯 커졌다 작아진다
        nxt = tune[i + 1][0] if i + 1 < len(tune) else b + 1
        head = q[int(a / STEP):int(a / STEP) + 5] if voice else np.zeros(0)
        head = (head[head > 0] + up - m + 6) % 12 - 6
        slide = 1 if b - a > 0.3 and len(head) > 1 and -2.2 < head[0] < -0.6 else 0
        v *= (0.94 if solo else 0.72) * (1.05 if np.abs(beats - a).min() < 0.12 * pace else 0.96)
        stop, long = max(nxt + 0.05, b + 0.5), min(b, nxt) - a
        pluck(a, 9, m, v, stop, slide + (2 if long > 0.55 else 0), 0.004)
        if solo and long > max(1.0, 1.6 * pace) and any(x - 0.4 <= a < y for x, y in loudly):  # 후렴의 긴 음은 잘게 굴려 끝까지 이어 간다
            step, x = pace / (4 if fast else 8 if pace > 0.75 else 6), a + 0.75 * pace
            n = int((a + long - 0.06 - x) / step)
            for k in range(n):
                pluck(x + k * step, 9, m, v * (0.3 + 0.28 * np.sin(np.pi * (k + 1) / (n + 1))), stop, 0, 0.004)
    ev.sort()
    done, next_at = [], {}
    for e in ev[::-1]:  # 같은 줄을 다시 뜯을 때까지 울린다
        e.append(next_at.get(e[1], 1e9))
        next_at[e[1]] = e[0]
    for t, st, m, v, stop, slide, again in ev:
        l = float(np.clip(min(stop, again) - t, 0.15, 2.6))
        same = next((x for x in done[-8:] if x[2] == m and t - x[0] < 0.06), None)
        if same:
            same[1], same[3] = max(same[1], round(l, 2)), max(same[3], round(v, 2))
            continue
        done.append([round(t, 3), round(l, 2), m, round(v, 2), slide])
    return done, deep([kinds[i] for i in path], bt, b0, bars, loudly, push, line[-1][1] + 8 * pace)


def level(x):
    """노래가 얼마나 큰 소리로 만들어졌는지. 함께 연주할 때 비파 크기를 여기에 맞춘다 (보통 1)"""
    n = len(x) // SR
    return round(float(np.clip(np.percentile(np.sqrt((x[:n * SR].reshape(n, -1) ** 2).mean(1)), 75) / 0.22, 0.6, 1.4)), 2)


def deep(path, bt, b0, bars, loudly, push, last):
    """거문고: 비파 아래를 받치는 낮은 줄. 화음의 뿌리음을 마디 첫 박에 길게 울리고, 후렴에서는 더 자주 친다.
    path: 반 마디마다의 화음 (뿌리, 음들). 돌려주는 것: [[시작, 길이, 음, 세기, 농현], ...]"""
    root = lambda j: 35 + (path[min(j, len(path) - 1)][0] - 35) % 12
    five = lambda r: r + 7 if r < 41 else r - 5
    out = []

    def add(a, b, m, v, shake=0):
        out.append([round(bt(a), 3), round(bt(b) - bt(a), 2), int(m), round(float(v), 2), shake])

    for n in range(bars):
        a = b0 + n * 4
        if bt(a) > last:
            break
        r, r2, same, p = root(2 * n), root(2 * n + 1), path[2 * n] == path[2 * n + 1], 0.6 + 0.4 * push(bt(a))
        if any(x - 0.4 <= bt(a) < y for x, y in loudly):
            add(a, a + 1.5, r, p)
            add(a + 1.5, a + 2, r, 0.55 * p)
            add(a + 2, a + 3.5, five(r) if same else r2, 0.88 * p)
            if n % 2:  # 다음 마디로 건너가는 음
                nx, k = root(2 * n + 2), path[2 * n + 1][0]
                add(a + 3.5, a + 4, nx + 2 if (nx + 2 - k) % 12 in (0, 2, 5, 7, 9) else five(nx), 0.5 * p)
        else:
            add(a, a + (3.8 if same else 1.95), r, 0.85 * p, int(n % 4 == 0))
            if not same:
                add(a + 2, a + 3.9, r2, 0.7 * p)
            elif n % 2:
                add(a + 3, a + 3.9, five(r), 0.42 * p)
    return [x for x in out if x[0] > 0.05 and x[1] > 0.05]


def c_odd(i, div):
    return i % max(2, div // 4) != 0


def riff(add, at, chord_at, push, inside, a, z, m, div, unit):
    """간주: 네 마디를 한 묶음으로 주고받는다. 굴리는 화음 두 마디, 짧은 말 한 마디, 떨어 치며 쉬는 마디."""
    whole = div * 4
    for i in range(a, z):
        t = at(i)
        p = push(t)
        if p < 0.3 or (p < 0.5 and c_odd(i, div)):
            continue
        k, pcs = chord_at(t)
        n, c = (i // whole) % 4, i % whole
        lad = [x for x in range(52, 80) if x % 12 in pcs]
        beat = c % div
        if n in (0, 1):  # 3+3+2 로 끊어 올라가는 굴림
            step = c % (div * 2) * 8 // (div * 2) if div == 8 else c % 8
            if div == 8 and c % 2 and n == 0:
                continue
            j = (0, 2, 4, 1, 3, 5, 2, 4)[step]
            add(t, unit * 3, lad[min(j + n, len(lad) - 1)], (0.68 if step in (0, 3, 6) else 0.42) * p)
        elif n == 2:  # 음계로 짧게 말하고 멈춘다
            ok = [x for x in range(57, 84) if inside[int(min(max(t, 0) / STEP, len(inside) - 1))][x % 12]]
            half = c % (div * 2)
            if half < div * 1.5:
                q = len(ok) // 2 + (half if c < div * 2 else int(div * 1.5) - half)
                add(t, unit * 2.4, ok[int(np.clip(q, 0, len(ok) - 1))], (0.66 if beat == 0 else 0.48) * p)
        else:  # 화음을 긁고 떨어 친다
            if c == 0:
                for j, x in enumerate(lad[1:5]):
                    add(t + j * 0.018, 1.2, x, 0.6 * p)
            elif c >= div:
                add(t, 0.22, lad[min(4, len(lad) - 1)], (0.26 + 0.36 * (c - div) / (div * 3)) * p)
