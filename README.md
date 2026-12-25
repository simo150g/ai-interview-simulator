# AI Job Interview Simulator

A local project for an entry-level business AI interview. It also covers the AI knowledge questions in SDU's AI in Accounting and Business oral exam.

1. Clone or download this repository.
2. Open the repository folder as a project in Codex and start a fresh chat.
3. Type **Start an interview**. You can also ask to practise a specific course topic.
4. Answer each of the three questions in turn. Allow roughly a minute per answer and review the feedback at the end.
5. Ask for the full transcript. It will include the actual questions, answers, feedback and sources.

`AGENTS.md` registers the interview request. `.agents/skills/ai-interview/SKILL.md` gives the interview procedure. `sources.md` lists the assigned Karpathy, Anthropic Academy and IBM Technology materials. `knowledge/` contains paraphrased study notes based on accessible transcript passages, course lessons and video descriptions, linked to the assigned sources. The public repository carries study notes and source links so readers can consult the original material.

The project files run from your computer and Codex handles the conversation. Use fictional business examples in your answers.

## Website version

Open the [GitHub Pages simulator](https://simo150g.github.io/ai-interview-simulator/) and select **Start interview**. Gemini generates the follow-up question and final feedback. Select **Export transcript** after answering both questions.

The published site embeds the Google Apps Script interview. Gemini requests run in Apps Script with a key stored in Script Properties. The repository and browser source do not contain the deployed key. The server caps usage at 40 model calls per UTC day. The interview does not store transcripts server-side.

To run the optional Node server locally from this repository, use Node 22 or newer and start `node server.mjs` with `GEMINI_API_KEY` set in the server environment. Open `http://127.0.0.1:8780`. Set `GEMINI_MODEL` if your Google project needs a different model.
