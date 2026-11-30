"""Check that a fresh SolveLab instance serves the app and recognises speech."""

import argparse
import json
import re
import time
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


def request(url, *, audio=None):
    headers = {"Content-Type": "audio/wav"} if audio is not None else {}
    with urlopen(Request(url, data=audio, headers=headers), timeout=30) as response:
        return response.read().decode("utf-8")


def wait_for_model(base_url):
    deadline = time.monotonic() + 90
    while time.monotonic() < deadline:
        try:
            status = json.loads(request(f"{base_url}/api/status"))["speech"]
        except OSError as error:
            status = str(error)
        if status == "ready":
            return
        if status == "unavailable":
            raise SystemExit("SolveLab started, but the speech model failed to load.")
        time.sleep(2)
    raise SystemExit(f"SolveLab did not become ready. Last status: {status}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:3000")
    base_url = parser.parse_args().url.rstrip("/")

    wait_for_model(base_url)
    page = request(f"{base_url}/")
    if "<title>SolveLab · Similar Triangles</title>" not in page:
        raise SystemExit("The app port did not serve the SolveLab lesson.")

    clip = (ROOT / "public/audio/student-answer.wav").read_bytes()
    result = json.loads(request(f"{base_url}/api/transcribe?language=en", audio=clip))
    if result["uncertain"] or not re.search(r"\b(?:three|3)\b", result["transcript"], re.I):
        raise SystemExit(f"Speech sample did not yield the expected multiplier: {result}")
    print("SolveLab served the lesson and transcribed the English practice answer.")


if __name__ == "__main__":
    main()
