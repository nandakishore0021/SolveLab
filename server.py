"""Serve SolveLab and transcribe short turns without an external API."""
import io
import json
import os
import threading
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

PUBLIC = Path(__file__).resolve().parent / "public"
MODEL_DIR = Path(os.environ.get("MODEL_DIR", "models/whisper")).resolve()
MAX_BYTES = 750_000
ALLOWED_LANGUAGES = {"auto": None, "en": "en", "hi": "hi"}
TRANSCRIBING = threading.BoundedSemaphore(1)

model = None
model_error = False


def load_model():
    global model, model_error
    try:
        from faster_whisper import WhisperModel

        model = WhisperModel(
            str(MODEL_DIR), device="cpu", compute_type="int8",
            cpu_threads=4, local_files_only=True,
        )
        print("Offline speech ready.", flush=True)
    except Exception as exc:
        model_error = True
        print(f"Offline speech unavailable: {type(exc).__name__}", flush=True)


def decode(audio: bytes, language):
    segments, info = model.transcribe(
        io.BytesIO(audio),
        language=language,
        beam_size=3,
        condition_on_previous_text=False,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 300},
    )
    spoken = [segment for segment in segments if segment.text.strip()]
    transcript = " ".join(segment.text.strip() for segment in spoken)
    uncertain = bool(spoken) and min(segment.avg_logprob for segment in spoken) < -0.8
    return {"transcript": transcript, "uncertain": uncertain, "language": info.language}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def send_json(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if urlsplit(self.path).path == "/api/status":
            stage = "ready" if model is not None else "unavailable" if model_error else "loading"
            self.send_json(HTTPStatus.OK, {"speech": stage})
            return
        super().do_GET()

    def do_POST(self):
        url = urlsplit(self.path)
        if url.path != "/api/transcribe":
            self.send_json(HTTPStatus.NOT_FOUND, {"error": "Unknown endpoint."})
            return

        language = parse_qs(url.query).get("language", ["auto"])[0]
        if language not in ALLOWED_LANGUAGES:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Choose English, Hindi, or Auto."})
            return

        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0

        if size <= 0 or size > MAX_BYTES:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Send one short voice turn."})
            return

        if model is None:
            self.send_json(HTTPStatus.SERVICE_UNAVAILABLE, {
                "error": "Speech is unavailable." if model_error else "Speech is starting. Try again shortly.",
            })
            return

        if not TRANSCRIBING.acquire(blocking=False):
            self.send_json(HTTPStatus.TOO_MANY_REQUESTS, {"error": "Speech is busy. Try again in a moment."})
            return

        try:
            result = decode(self.rfile.read(size), ALLOWED_LANGUAGES[language])
        except Exception as exc:
            print(f"Audio decode failed: {type(exc).__name__}", flush=True)
            self.send_json(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": "That recording could not be read."})
        else:
            self.send_json(HTTPStatus.OK, result)
        finally:
            TRANSCRIBING.release()


if __name__ == "__main__":
    threading.Thread(target=load_model, daemon=True).start()
    host = os.environ.get("HOST", "0.0.0.0")
    server = ThreadingHTTPServer((host, int(os.environ.get("PORT", "3000"))), Handler)
    server.serve_forever()
