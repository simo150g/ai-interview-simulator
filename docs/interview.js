import { askGemini } from './gemini.js';

const start = document.querySelector('#start');
const form = document.querySelector('#answer-form');
const answer = document.querySelector('#answer');
const send = document.querySelector('#send');
const transcript = document.querySelector('#transcript');
const status = document.querySelector('#status');
const download = document.querySelector('#export');
const connection = document.querySelector('#connection');
const keyInput = document.querySelector('#key');
const firstQuestion = 'How does a large language model generate a response, and why can it sound convincing when it is wrong?';
const messages = [];
let answers = 0;
let personalKey = '';
let hasServer = false;

try {
  const response = await fetch('./api/status', { signal: AbortSignal.timeout(4000) });
  hasServer = response.ok && (await response.json()).configured === true;
} catch {
  // A static deployment has no server route.
}
connection.hidden = hasServer;
start.disabled = false;

function show(label, text) {
  const card = document.createElement('article');
  const heading = document.createElement('h2');
  const paragraph = document.createElement('p');
  heading.textContent = label;
  paragraph.textContent = text;
  card.append(heading, paragraph);
  transcript.append(card);
  messages.push({ label, text });
}

start.addEventListener('click', () => {
  if (!hasServer) {
    personalKey = keyInput.value.trim() || personalKey;
    if (!personalKey) {
      status.textContent = 'Enter a Gemini API key to start the interview.';
      keyInput.focus();
      return;
    }
    keyInput.value = '';
    connection.hidden = true;
  }
  answers = 0;
  messages.length = 0;
  transcript.replaceChildren();
  status.textContent = '';
  answer.value = '';
  start.hidden = true;
  download.hidden = true;
  show('Question 1', firstQuestion);
  form.hidden = false;
  answer.focus();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = answer.value;
  if (!text.trim() || send.disabled) return;
  if (!hasServer && !personalKey) {
    personalKey = keyInput.value.trim();
    if (!personalKey) {
      status.textContent = 'Enter a Gemini API key to continue the interview.';
      keyInput.focus();
      return;
    }
    keyInput.value = '';
    connection.hidden = true;
  }
  const stage = answers === 0 ? 'question' : 'feedback';
  send.disabled = true;
  answer.readOnly = true;
  status.textContent = stage === 'question' ? 'Preparing question 2…' : 'Preparing feedback…';
  try {
    const conversation = [...messages, { label: 'Your answer', text }];
    const reply = hasServer
      ? await requestFollowUp(stage, conversation)
      : await askGemini({ stage, messages: conversation, apiKey: personalKey });
    show('Your answer', text);
    answers += 1;
    show(stage === 'question' ? 'Question 2' : 'Feedback', reply);
    answer.value = '';
    status.textContent = '';
    if (answers === 2) {
      form.hidden = true;
      start.textContent = 'Start another interview';
      start.hidden = false;
      download.hidden = false;
      download.focus();
    } else {
      answer.focus();
    }
  } catch (error) {
    if (!hasServer && /rejected the connection/.test(error.message)) {
      personalKey = '';
      connection.hidden = false;
    }
    status.textContent = error.message || 'The connection failed. Try submitting your answer again.';
  } finally {
    send.disabled = false;
    answer.readOnly = false;
  }
});

async function requestFollowUp(stage, messages) {
  const response = await fetch('./api/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage, messages }),
  });
  const result = await response.json();
  if (!response.ok || typeof result.text !== 'string' || !result.text.trim()) {
    throw new Error(result.error || 'The model returned an empty reply.');
  }
  return result.text.trim();
}

download.addEventListener('click', () => {
  const text = messages.map(message => message.label + '\n' + message.text).join('\n\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'website-interview-transcript.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
