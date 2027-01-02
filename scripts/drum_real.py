# 진짜 드럼 소리(arcade/kit/): Virtuosity Drums(CC0, github.com/sfzinstruments/virtuosity_drums)의 녹음을 게임용으로 다듬는다
# 가까운 마이크와 머리 위 마이크를 섞고, 때린 순간부터 시작하게 자르고, 휴대폰 스피커에서도 들리게 가볍게 누른다. 소리를 새로 만들지는 않는다
# 저장소 맨 위에서: python scripts/drum_real.py <flac 을 받아 둔 폴더>   (numpy, scipy, ffmpeg 필요)
import sys, subprocess, wave, os
import numpy as np
from scipy.signal import butter, sosfilt
D, O, R = sys.argv[1], "arcade/kit/", 44100
os.makedirs(O, exist_ok=True)
def load(n): b = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}/{n}.flac", "-f", "f32le", "-ac", "1", "-ar", str(R), "-"], capture_output=True, check=True).stdout; return np.frombuffer(b, "f4").astype(float)
def hp(x, f): return sosfilt(butter(2, f, "high", fs=R, output="sos"), x)
def lp(x, f): return sosfilt(butter(1, f, "low", fs=R, output="sos"), x)
def hit(x): x = x / np.abs(x).max(); return x[max(0, int(np.argmax(np.abs(x) > 0.12)) - 40):]  # 마이크마다 소리가 닿는 때가 달라서 때린 순간을 맞춘다
def peak(x): return x / np.abs(x).max()
def mix(parts, L, cut=30, drive=1.4, body=None):
    m = [(hit(load(n)), g) for n, g in parts]; N = max(len(x) for x, _ in m); x = sum(np.pad(peak(a), (0, N - len(a))) * g for a, g in m); x = peak(hp(x, cut))
    if body: lo, hi, g = body; x = peak(x + g * hp(lp(x, hi), lo))
    i = int(np.argmax(np.abs(x) > 0.06)); x = x[max(0, i - 22):][: int(L * R)]; x[:22] *= np.linspace(0, 1, 22)[: len(x[:22])]
    k = min(len(x), int(L * R * 0.45)); x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return peak(np.tanh(x * drive)) * 0.97
def save(n, x):
    with wave.open(f"{O}{n}.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype("<i2").tobytes())
    c = np.abs(np.fft.rfft(x)); f = np.fft.rfftfreq(len(x), 1 / R); print(f"{n} {len(x)/R:.2f}초 때린 뒤 {np.argmax(np.abs(x))/R*1000:.0f}ms 중심 {int((c*f).sum()/c.sum())}Hz 크기 {np.sqrt((x[:R//10]**2).mean()):.2f}")
two = lambda a, n, b, g: [(f"{a}_{n}", 1), (f"{b}_{n}", g)]
for i in (0, 1): save(f"k{i}", mix(two("kickmic", f"kick_snon_vl4_rr{i+1}", "oh", .45), .5, 32, 2.2, (90, 400, .5)))
for i, v in enumerate((36, 34)): save(f"s{i}", mix(two("snaremic", f"snare_center_vl{v}", "oh", .6), .5, 90, 2.6))
save("g0", mix(two("snaremic", "snare_center_vl25", "oh", .6), .3, 110, 1.6))
for i, v in enumerate((12, 10)): save(f"r{i}", mix(two("snaremic", f"snare_rimshot_vl{v}", "oh", .6), .55, 90, 2.4))
for i, v in enumerate((16, 13)): save(f"t{i}", mix(two("mid", f"htom_center_vl{v}", "oh", .7), .65, 60, 1.6)); save(f"f{i}", mix(two("mid", f"ltom_center_vl{v}", "oh", .7), .85, 45, 1.8, (90, 500, .4)))
for i in (0, 1): save(f"h{i}", mix(two("oh", f"hh_closed_vl4_rr{i+1}", "snaremic", .5), .16, 350, 1.1)); save(f"o{i}", mix(two("oh", f"hh_open_vl4_rr{i+1}", "snaremic", .4), .5, 350, 1.1)); save(f"c{i}", mix([(f"oh_crash_crash_vl3_rr{i+1}", 1)], 2, 180, 1.3))
