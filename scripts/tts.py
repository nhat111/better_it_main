"""Make the natural-voice clips for every spoken line (Edge TTS), as in KoDevTalk.

Usage:  npm run tts
Needs:  pip install edge-tts ; ffmpeg and ffprobe

Only new lines are synthesized, clips no longer used are deleted, and
src/voice/clips.json lists each clip with its length in seconds. Edge TTS is an
unofficial endpoint: if it stops working, the phone's own voice reads any line
without a clip. Behind a TLS-inspecting proxy, set TTS_CA_FILE to its CA bundle.
"""

import asyncio
import json
import os
import ssl
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts
import edge_tts.communicate as communicate

VOICES = {"female": "vi-VN-HoaiMyNeural", "male": "vi-VN-NamMinhNeural"}
RATE = "-12%"  # a little slower than normal speech, to follow while moving
OUT = Path("public/audio/voice")
INDEX = Path("src/voice/clips.json")
# Edge pads every clip with silence; without it short cues land on the beat.
TRIM = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03"
FILTER = f"{TRIM},areverse,{TRIM},areverse"

if os.environ.get("TTS_CA_FILE"):
    communicate._SSL_CTX = ssl.create_default_context(cafile=os.environ["TTS_CA_FILE"])
PROXY = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")


def seconds(f: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True, check=True)
    return round(float(out.stdout), 2)


async def synth(sem: asyncio.Semaphore, name: str, key: str, text: str, failed: list) -> None:
    async with sem:
        with tempfile.TemporaryDirectory() as d:
            raw = Path(d) / "raw.mp3"
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(text, VOICES[name], rate=RATE, proxy=PROXY).save(str(raw))
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(raw), "-af", FILTER, "-ac", "1", "-ar", "24000", "-b:a", "40k", str(OUT / name / f"{key}.mp3")], check=True)
                    return
                except Exception as e:  # network hiccups: retry with backoff
                    if attempt == 3:
                        failed.append(text)
                        print(f"FAILED {name} {text}: {e}", file=sys.stderr)
                    await asyncio.sleep(2**attempt)


async def main() -> None:
    jobs = {j["key"]: j["text"] for j in json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))}
    for name in VOICES:
        (OUT / name).mkdir(parents=True, exist_ok=True)
        for f in (OUT / name).glob("*.mp3"):
            if f.stem not in jobs:
                f.unlink()
    todo = [(n, k, t) for n in VOICES for k, t in jobs.items() if not (OUT / n / f"{k}.mp3").exists()]
    print(f"{len(jobs)} lines, {len(todo)} clips to make")
    failed: list = []
    sem = asyncio.Semaphore(8)
    await asyncio.gather(*(synth(sem, n, k, t, failed) for n, k, t in todo))
    INDEX.write_text(json.dumps({n: {f.stem: seconds(f) for f in sorted((OUT / n).glob("*.mp3"))} for n in VOICES}, indent=0) + "\n", encoding="utf-8")
    if failed:
        sys.exit(f"{len(failed)} clips failed")


if __name__ == "__main__":
    asyncio.run(main())
