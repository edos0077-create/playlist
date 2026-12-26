"""바니 둥둥의 쿵·딱 소리를 휴대폰·노트북의 작은 스피커에서도 들리게 만든다 (소리를 바꿀 때만 손으로 실행).
원래 녹음은 git 기록(74c987f)의 arcade/don.wav, ka.wav. 저장소 맨 위에서: python scripts/drum_sound.py
작은 스피커는 200Hz 아래를 거의 못 내므로, 쿵에 그 위의 울림(배음)과 북채가 닿는 소리를 더한다."""
import io, subprocess, wave
import numpy as np
R = 44100

def load(f):
    w = wave.open(io.BytesIO(subprocess.check_output(["git", "show", f"74c987f:arcade/{f}.wav"])))
    return np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768

def band(x, lo, hi):
    F = np.fft.rfft(x, len(x) * 2); f = np.fft.rfftfreq(len(x) * 2, 1 / R)
    return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4))[: len(x)]

def save(f, x):
    n = len(x); x = np.tanh(x / abs(x).max() * 1.5); x = x / abs(x).max() * 0.92; x[-600:] *= np.linspace(1, 0, 600)
    w = wave.open(f"arcade/{f}.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype("<i2").tobytes())

if __name__ == "__main__":
    rng = np.random.default_rng(1)
    d = load("don"); t = np.arange(len(d)) / R; n = lambda x: x / abs(x).max()
    skin = sum(a * np.sin(2 * np.pi * f * (t + 0.004 * (1 - np.exp(-t * 60)))) * np.exp(-t * k) for f, a, k in ((235, 1, 15), (372, .7, 20), (545, .45, 28), (790, .25, 38)))
    stick = band(rng.standard_normal(len(d)), 900, 3200) * np.exp(-t * 170)
    save("don", 0.55 * n(d) + 0.75 * n(skin) + 0.45 * n(stick))
    k = load("ka"); t = np.arange(len(k)) / R
    wood = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * q) for f, a, q in ((980, 1, 45), (1730, .7, 60), (2650, .4, 80)))
    save("ka", 0.8 * n(k) + 0.8 * n(wood))
