"""Import Ascension V3 audio and synthesize eight independent ambient loops."""
from pathlib import Path
import math
import subprocess
from shutil import copyfile
import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe

RATE = 32000
TAU = 2 * math.pi
OUT = Path(__file__).resolve().parents[1] / "game" / "assets" / "audio"


def clock(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def envelope(t, attack=.018, decay=1., release=.09):
    return (1 - np.exp(-t / attack)) * np.exp(-t / decay) * np.clip((t[-1] - t) / release, 0, 1)


def add(buffer, seconds, signal, pan=0.):
    """Mix across the loop boundary, preserving release tails on repetition."""
    pos = round(seconds * RATE) % len(buffer)
    signal = signal[:len(buffer)]
    for channel, gain in enumerate((math.sqrt((1-pan)/2), math.sqrt((1+pan)/2))):
        count = min(len(signal), len(buffer)-pos)
        buffer[pos:pos+count,channel] += gain * signal[:count]
        if count < len(signal):
            buffer[:len(signal)-count,channel] += gain * signal[count:]


def filtered_noise(t, rng, smoothing):
    noise = rng.uniform(-1, 1, len(t))
    return np.convolve(noise, np.ones(smoothing) / smoothing**.6, "same")


def ambience(texture,index):
    rng = np.random.default_rng(43100+index)
    length = 12.
    mix = np.zeros((round(length*RATE),2))
    for i in range(18):
        t = clock(rng.uniform(.42,2.7))
        start = rng.uniform(0,length)
        env = np.sin(np.pi*t/(t[-1]+1/RATE))**2
        if texture in ("air","wind","void","rumble"):
            f = {"air":190,"wind":265,"void":95,"rumble":58}[texture]
            wavelet = .25*np.sin(TAU*f*t + .7*np.sin(5*t)) + filtered_noise(t,rng,90)
        elif texture == "leaves":
            wavelet = filtered_noise(t,rng,9)*.3
            if i%4==0:
                wavelet += np.sin(TAU*(1650*t+90*t*t)) * np.maximum(0,np.sin(25*t))**10*.22
        elif texture == "drops":
            wavelet = np.sin(TAU*(550*t + 34*(1-np.exp(-8*t)))) * np.exp(-10*t)
            env = envelope(t,.007,.5,.12)
        else:
            wavelet = filtered_noise(t,rng,18)*.48
            if i%3==0:
                wavelet += filtered_noise(t,rng,3)*np.exp(-24*t)
        add(mix,start,.06*env*wavelet,rng.uniform(-.8,.8))
    return mix


def pcm(signal):
    return (np.clip(signal,-.93,.93)*32767).astype("<i2").tobytes()


def encode(name,signal,kbps):
    cmd = [get_ffmpeg_exe(),"-hide_banner","-loglevel","error","-y","-f","s16le",
           "-ar",str(RATE),"-ac","2","-i","pipe:0","-c:a","aac","-profile:a","aac_low",
           "-b:a",f"{kbps}k","-movflags","+faststart",str(OUT/name)]
    subprocess.run(cmd,input=pcm(signal),check=True)


if __name__=="__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    source = OUT.parents[2] / "Nexus_Ascension_Assets_V3" / "Nexus_Ascension_Assets"
    for directory, ext in [(source / "music", "*.mp3"), (source / "audio/sfx", "*.wav")]:
        for file in directory.glob(ext):
            copyfile(file, OUT / file.name)
    for i, texture in enumerate(("air", "leaves", "wind", "torch", "drops", "embers", "void", "rumble")):
        encode(f"air{i}.m4a", ambience(texture,i), 40)
