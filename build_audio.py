"""
Pre-generate the spoken lines (web/lines.json) as web/voice/<id>.mp3 with Piper.

    PIPER=/path/to/piper PIPER_VOICE=/path/to/voice.onnx python3 build_audio.py

Defaults reuse the Kinder Type checkout next to this project. Piper (GPL-3.0) is run as a
separate program and never imported; only the audio it produces is shipped. Needs ffmpeg.
"""
import json
import os
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
KINDER = os.path.join(ROOT, "..", "kinder_type")
PIPER = os.environ.get("PIPER", os.path.join(KINDER, ".venv", "bin", "piper"))
VOICE = os.environ.get("PIPER_VOICE", os.path.join(KINDER, "voices", "en_US-amy-medium.onnx"))
OUT = os.path.join(ROOT, "web", "voice")


def main():
    with open(os.path.join(ROOT, "web", "lines.json"), encoding="utf-8") as f:
        lines = json.load(f)
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "line.wav")
        for name, text in lines.items():
            subprocess.run([PIPER, "-m", VOICE, "-f", wav], input=text + "\n", text=True,
                           check=True, capture_output=True)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1",
                            "-codec:a", "libmp3lame", "-b:a", "40k",
                            os.path.join(OUT, name + ".mp3")], check=True)
            print("made", name)


if __name__ == "__main__":
    main()
