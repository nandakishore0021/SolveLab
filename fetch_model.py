"""Fetch the public speech weights at image build time, then verify the main file."""
import hashlib
import shutil
import sys
from pathlib import Path
from urllib.request import urlopen

MODEL_URL = "https://huggingface.co/Systran/faster-whisper-base/resolve/ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66"
WEIGHT_HASH = "d01c3014881c9c6f3133c182f3d2887eb6ca1c789a7538c5c007196857a0a6a9"


def download(destination: Path):
    destination.mkdir(parents=True, exist_ok=True)
    for filename in ("config.json", "tokenizer.json", "vocabulary.txt", "model.bin"):
        with urlopen(f"{MODEL_URL}/{filename}?download=true", timeout=120) as reply:
            with (destination / filename).open("wb") as output:
                shutil.copyfileobj(reply, output)
    with (destination / "model.bin").open("rb") as weights:
        if hashlib.file_digest(weights, "sha256").hexdigest() != WEIGHT_HASH:
            raise ValueError("Whisper weights did not match the expected SHA-256.")


if __name__ == "__main__":
    download(Path(sys.argv[1]))
