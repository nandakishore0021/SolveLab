import { classify, dialogue, samples, stages } from './lesson.js';
import { drawBoard } from './board.js';

const byId = (id) => document.getElementById(id);
const ui = Object.fromEntries([
  'language', 'restart', 'steps', 'board-title', 'board-note', 'diagram', 'complete',
  'voice-status', 'mute', 'transcript', 'turn-status', 'mic', 'mic-label', 'start',
  'type-toggle', 'type-form', 'typed', 'sample-toggle', 'sample-menu', 'review-status',
].map((id) => [id, byId(id)]));
const player = new Audio();
player.preload = 'auto';

const state = {
  step: 0,
  started: false,
  complete: false,
  muted: false,
  attemptsToClarify: 0,
  lastReply: 'start',
  reviewFlags: 0,
  lastLanguage: 'en',
  revision: 0,
  recorder: null,
  recordTimer: null,
};

const promptForStep = ['start', 'compare', 'practice'];
const boardNotes = {
  size: 'Scale factor ×2. Every side doubles, and matching angles stay equal.',
  sides: 'The same colour identifies each pair of corresponding sides.',
  compare: '6 ÷ 3 = 8 ÷ 4 = 10 ÷ 5 = 2',
  tryAgain: 'Start with the shortest sides. What turns 5 into 15?',
  why: 'Start with 5 and 15, then check the other two pairs.',
  correct: '15 ÷ 5 = 36 ÷ 12 = 39 ÷ 13 = 3',
};

function tutorLanguage() {
  const choice = ui.language.value;
  return choice === 'auto' ? state.lastLanguage : choice;
}

function addTurn(role, text) {
  const entry = document.createElement('article');
  entry.className = role === 'You' ? 'turn student' : 'turn';
  const speaker = document.createElement('span');
  speaker.textContent = role;
  const words = document.createElement('p');
  words.textContent = text;
  entry.append(speaker, words);
  ui.transcript.append(entry);
  ui.transcript.scrollTop = ui.transcript.scrollHeight;
}

function status(text) {
  ui['turn-status'].textContent = text;
}

function stopAudio() {
  player.pause();
  player.onended = null;
  player.onerror = null;
}

function play(file, revision, finished = () => {}) {
  stopAudio();
  player.src = `/audio/${file}`;
  let ended = false;
  const finish = () => {
    if (ended || revision !== state.revision) return;
    ended = true;
    finished();
  };
  player.onended = finish;
  player.onerror = finish;
  player.play().catch(finish);
}

function showBoard(effect = 'none') {
  const stage = stages[state.step];
  ui['board-title'].textContent = stage.title;
  ui['board-note'].textContent = boardNotes[effect] ?? stage.hint;
  ui.complete.hidden = !state.complete;
  drawBoard(ui.diagram, state.step, effect);

  for (const [index, item] of [...ui.steps.querySelectorAll('li')].entries()) {
    if (index === state.step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  }
  ui.start.textContent = !state.started ? 'Start lesson' : state.step < 2 ? 'Continue' : 'Replay prompt';
}

function say(key) {
  const language = tutorLanguage() === 'hi' ? 'hi' : 'en';
  state.lastReply = key;
  addTurn('Tutor', dialogue[key][language]);
  if (state.muted) {
    status('Ready for your next turn.');
    return;
  }

  status('Tutor speaking. You can interrupt.');
  play(`${key}-${language}.wav`, state.revision, () => status('Ready for your next turn.'));
}

function beginTurn() {
  state.revision += 1;
  stopAudio();
  return state.revision;
}

function showStep(step) {
  state.started = true;
  state.step = step;
  state.complete = false;
  showBoard(step === 1 ? 'compare' : 'none');
  say(promptForStep[step]);
}

function answer(transcript) {
  state.attemptsToClarify = 0;
  addTurn('You', transcript);

  const intent = classify(transcript, state.step, state.started);
  if (intent === 'start') return showStep(0);
  if (intent === 'next') return showStep(Math.min(state.step + Number(state.started), 2));
  if (intent === 'back') return showStep(Math.max(0, state.step - 1));
  if (intent === 'repeat') return say(state.lastReply);

  state.started = true;
  if (intent === 'correct') state.complete = true;
  showBoard(intent);
  say(intent);
}

function clarify(transcript) {
  if (transcript) addTurn('You · unconfirmed', transcript);
  state.attemptsToClarify += 1;
  if (state.attemptsToClarify > 1) {
    state.attemptsToClarify = 0;
    state.reviewFlags += 1;
    ui['review-status'].hidden = false;
    ui['review-status'].textContent = `Review flags in this session: ${state.reviewFlags}. Latest step: ${stages[state.step].title}.`;
    say('uncertain');
    return;
  }
  say(transcript ? 'clarify' : 'silence');
}

function revealTyping() {
  ui['type-form'].hidden = false;
  ui['type-toggle'].setAttribute('aria-expanded', 'true');
}

async function transcribe(blob, revision, language = ui.language.value) {
  if (revision !== state.revision) return;
  status('Listening to your turn…');
  if (!blob.size) {
    clarify('');
    return;
  }

  try {
    const response = await fetch(`/api/transcribe?language=${encodeURIComponent(language)}`, {
      method: 'POST',
      headers: { 'Content-Type': blob.type || 'application/octet-stream' },
      body: blob,
      signal: AbortSignal.timeout(20000),
    });
    const result = await response.json();
    if (revision !== state.revision) return;
    if (!response.ok) throw new Error(result.error);
    state.lastLanguage = result.language === 'hi' ? 'hi' : 'en';
    if (!result.transcript || result.uncertain) clarify(result.transcript);
    else answer(result.transcript);
  } catch (error) {
    if (revision === state.revision) {
      status(error.name === 'TimeoutError' ? 'That turn timed out. Try again or type below.' : `${error.message} You can type below.`);
      revealTyping();
    }
  }
}

function labelMic(recording) {
  ui.mic.classList.toggle('recording', recording);
  ui['mic-label'].textContent = recording ? 'Finish speaking' : 'Speak';
  ui.mic.setAttribute('aria-pressed', String(recording));
}

function finishRecording() {
  clearTimeout(state.recordTimer);
  if (state.recorder?.state === 'recording') state.recorder.stop();
  state.recorder = null;
  labelMic(false);
}

async function toggleMic() {
  if (state.recorder?.state === 'recording') {
    finishRecording();
    return;
  }

  const revision = beginTurn();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    status('Microphone access needs localhost or HTTPS. Type below or try sample audio.');
    revealTyping();
    return;
  }

  ui.mic.disabled = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: {
      channelCount: 1, echoCancellation: true, noiseSuppression: true,
    } });
    if (revision !== state.revision) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      transcribe(new Blob(chunks, { type: recorder.mimeType }), revision);
    };
    recorder.start();
    state.recorder = recorder;
    labelMic(true);
    status('Recording. Select Finish speaking when you’re done.');
    state.recordTimer = setTimeout(finishRecording, 10000);
  } catch {
    stream?.getTracks().forEach((track) => track.stop());
    if (revision === state.revision) {
      status('Microphone unavailable. Type below or try sample audio.');
      revealTyping();
    }
  } finally {
    ui.mic.disabled = false;
  }
}

function togglePanel(button, panel) {
  panel.hidden = !panel.hidden;
  button.setAttribute('aria-expanded', String(!panel.hidden));
}

function reset() {
  beginTurn();
  finishRecording();
  state.started = false;
  state.step = 0;
  state.complete = false;
  state.attemptsToClarify = 0;
  state.lastReply = 'start';
  state.reviewFlags = 0;
  ui['review-status'].hidden = true;
  ui.transcript.replaceChildren();
  addTurn('Tutor', 'Say “Teach me similar triangles” or select Start lesson.');
  status('Start when you’re ready.');
  showBoard();
}

function loadSamples() {
  for (const sample of samples) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `sample-${sample.id}`;
    button.textContent = sample.label;
    ui['sample-menu'].append(button);
    button.addEventListener('click', async () => {
      const revision = beginTurn();
      finishRecording();
      status('Playing a recorded student turn…');
      const url = `/audio/${sample.file}`;
      try {
        const audioResponse = await fetch(url);
        if (!audioResponse.ok) throw new Error('Sample audio unavailable.');
        const blob = await audioResponse.blob();
        if (revision !== state.revision) return;
        if (state.muted) transcribe(blob, revision, 'en');
        else play(sample.file, revision, () => transcribe(blob, revision, 'en'));
      } catch (error) {
        if (revision === state.revision) status(error.message);
      }
    });
  }
}

async function refreshSpeechStatus() {
  try {
    const response = await fetch('/api/status', { signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error();
    const settings = await response.json();
    if (settings.speech === 'loading') setTimeout(refreshSpeechStatus, 1100);
    else ui['voice-status'].textContent = settings.speech === 'ready' ? 'Speech model ready' : 'Speech model unavailable';
  } catch {
    ui['voice-status'].textContent = 'Speech status unavailable';
  }
}

ui.mic.addEventListener('click', toggleMic);
ui.start.addEventListener('click', () => {
  beginTurn();
  finishRecording();
  if (state.step === 2) say('practice');
  else showStep(state.started ? state.step + 1 : 0);
});
ui.restart.addEventListener('click', reset);
ui.mute.addEventListener('click', () => {
  state.muted = !state.muted;
  ui.mute.setAttribute('aria-pressed', String(state.muted));
  ui.mute.setAttribute('aria-label', state.muted ? 'Unmute narration' : 'Mute narration');
  if (state.muted && !ui['turn-status'].textContent.startsWith('Playing a recorded')) {
    stopAudio();
    if (ui['turn-status'].textContent.startsWith('Tutor speaking')) status('Narration muted.');
  }
});
ui['type-toggle'].addEventListener('click', () => {
  togglePanel(ui['type-toggle'], ui['type-form']);
  if (!ui['type-form'].hidden) ui.typed.focus();
});
ui['sample-toggle'].addEventListener('click', () => togglePanel(ui['sample-toggle'], ui['sample-menu']));
ui['type-form'].addEventListener('submit', (event) => {
  event.preventDefault();
  const value = ui.typed.value.trim();
  if (!value) return;
  beginTurn();
  finishRecording();
  ui.typed.value = '';
  answer(value);
});

reset();
loadSamples();
refreshSpeechStatus();
