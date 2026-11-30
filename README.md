# SolveLab

SolveLab is a voice-first whiteboard tutor for Indian students in Classes 10–12. The Round 2 prototype teaches one geometry concept, similar triangles. Learners can speak to start the lesson, interrupt narration, explain their reasoning, and answer a new problem. The tutor changes what the board highlights based on what it hears.

## Run from a fresh clone

Docker Engine and the Docker Compose plugin are required. The first image build downloads Python dependencies and the public multilingual Whisper base model (about 145 MB for the weights). Allow time for that build and ensure Docker has network access.

```sh
docker compose up
```

Open <http://localhost:3000>. The page loads during model startup. Wait for **Speech model ready** in the tutor panel before using voice. Stop the app with `docker compose down`. Use `docker compose up --build` to rebuild after editing the source.

On a second device, place the app behind HTTPS before using the microphone. For local judging, open the mapped port on localhost. If the microphone is unavailable, **Try sample audio** sends recorded turns through the same live transcription endpoint. **Type instead** uses the same lesson logic. Wispr Flow can dictate into that field on a device with Flow installed.

## Environment variables and API keys

**Required environment variables and API keys: none.** The default Compose command starts from a fresh clone without a `.env` file. Speech is transcribed locally with publicly available model weights.

| Variable | Purpose | Default in Docker | Default in a direct Python launch |
| --- | --- | --- | --- |
| `HOST` | HTTP listener address | `0.0.0.0` | `0.0.0.0` |
| `PORT` | HTTP listener port | `3000` | `3000` |
| `MODEL_DIR` | Local Faster Whisper model directory | `/opt/whisper` | `models/whisper` relative to the working directory |

The variables are optional. `.env.example` shows values for a direct Python launch. Export overrides in your shell before running `python server.py`. Compose uses the container defaults and publishes port `3000`.

## Check a clean startup

From the project root, start the app with `docker compose up -d`, then run:

```sh
python3 scripts/smoke_test.py
```

The check opens the SolveLab page, waits for the speech model and submits a bundled English recording for transcription. The **Codebase startup** GitHub Actions workflow runs the same steps on a clean checkout.

## Try the main flow

1. Choose English, Hindi, or automatic English/Hindi detection. Press **Start lesson**, or select **Speak** and say “Teach me similar triangles.”
2. While the tutor speaks, select **Speak** again, say “One is bigger, so they can’t be similar,” and select **Finish speaking**. The whiteboard enlarges the triangle, shows the matching sides and explains the multiplier.
3. Say “Continue” twice to reach the fresh problem. Answer “Every side is multiplied by three.” The whiteboard shows the three ratios and marks the lesson complete.
4. Try an incorrect factor or a silent turn. The tutor offers a hint or asks for clarification. Repeated uncertain speech makes a review flag visible in the current session.

## Implementation and limits

- The app uses the browser microphone and a Python HTTP server. Faster Whisper runs a multilingual base model on CPU and keeps recorded turns in memory only for transcription. Model assets are downloaded during image build. Inference uses local files.
- Tutor narration is generated from authored lesson text and bundled as English and Hindi clips. A small, deterministic intent router selects the next lesson action, so a generative model does not create mathematical explanations or grade open-ended work.
- Classroom noise and code-switching can still lower recognition quality. Explicit language selection, visible transcripts, a repeat prompt and typed input preserve access. The prototype's review flags are session-only.
- Runtime cost is hosting CPU rather than per-turn API fees. Short voice turns, one inference at a time, and reusable audio limit load. The typed lesson still runs if speech fails to initialize.

## Local development without Docker

Python 3.12 is used by the Docker image. Create a virtual environment and run:

```sh
python -m pip install -r requirements.txt
python fetch_model.py models/whisper
python server.py
```

Restarting the page resets the lesson.

## Third-party components

[Faster Whisper](https://github.com/SYSTRAN/faster-whisper) and its public [multilingual base weights](https://huggingface.co/Systran/faster-whisper-base) are used for transcription. Bundled narration and sample WAVs were produced with Flite and eSpeak NG. The recorded student turns are synthetic fixtures so the demo can reproduce the same speech input.
