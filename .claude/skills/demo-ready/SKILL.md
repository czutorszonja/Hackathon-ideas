---
name: demo-ready
description: Records the SZUGAR demo video on the founder's own computer. Use it as soon as the founder says they are "demo-ready", "demo ready", or asks to record, rehearse or retake the demo video. Only for a session that runs on their computer.
---

# Demo-ready: play the demo and record the screen

The founder has said they are ready. Your job is to play the demo in a real browser on this
computer and record the screen while they explain it. They are not a developer: keep every
message short and in plain words, and run the commands yourself.

**The voice must be the founder's own.** The Devpost rules ask for "the Entrant explaining the
Project (not AI generated)". The office hour FAQ allows a voice-over tool, but it also says the
rules win where the two differ. Never make a voice for them.

## 1. Check this is the right place

- This must run on the founder's computer, not in a cloud container. If it is a cloud session, say
  so in one line and ask them to open the project in the Claude desktop app.
- Get the newest files: `git pull --ff-only` on `main`. If there are changes of theirs in the way,
  leave them alone and tell them.
- `scripts/demo/record.mjs` plays and records. `scripts/demo/steps.mjs` holds the steps and the
  words to say. Read both before you start.

## 2. Agree what to say first

Do this before any recording, and do not skip it. Three short questions, one at a time, each with
the suggestion below as the starting point. Write down their own words, not better ones.

1. **The idea in one sentence.** Suggestion: "SZUGAR is clothes made of pieces that zip together, so
   a few pieces make endless outfits, and AI agents help you design, match and make them."
2. **Why it matters to them.** One sentence only they can say: why they make clothes this way. It can
   replace part of the first step's words.
3. **The one thing to remember.** Suggestion: "Two websites, their agents working together, and
   nothing happens without my yes."

Then the journey. It is one story: my size, my skirt, what goes with it, its fabric, its leftovers.
Ask whether they have tried it themselves on the live site since the last change. If not, give them
this list to type in **Ask the studio** at https://szugar-studio.pages.dev/ and wait for their yes:

1. I'm a US 10, pear shape (or their own size)
2. Design me a flared skirt in emerald velvet
3. Find me the best matching pieces
4. Does The Remnant Room have the fabric? Then press Allow.
5. Add 2 m of emerald velvet to my bag. Press Allow, open the shop and confirm there.
6. What can I make from the leftovers? Press Allow, then: Make the neck scarf

Change `scripts/demo/steps.mjs` to what they decided: the words in `say`, and what is typed. A
different size or skirt leaves different leftovers, so play it once and use a make that is offered.
A rehearsal must pass after every change.

## 3. Tools (once)

Needed: Node.js 22 or newer, Google Chrome or Microsoft Edge, and two small packages in their own
folder outside the project. Ask before you install anything, then:

```shell
npm install --prefix "<home>/szugar-demo-tools" playwright-core ffmpeg-static
```

Use that folder as `--tools` in every command below. On a Mac, the first recording needs
System Settings > Privacy & Security > Screen Recording turned on for the app that runs you.

### With their own AI key (suggest this)

Every take opens a clean browser, so it cannot see the key the founder saved in their own one. For a
take with a real AI, keep a separate browser for the demo and let **them** give it the key, once:

`node scripts/demo/record.mjs --set-up --tools <folder>`

It opens **AI setup** in that browser. They paste the key, choose the model, press **Save and use it**
and close the window. Never ask for the key, never type it for them, never read the folder it is kept
in (`szugar-demo-browser` in their home folder), and never record this part.

Then add `--with-my-ai` to every rehearse and record command below. What is different:

- The answers and their length change every time. The player prints them at the end: read them with the
  founder and keep a take only when every step did what it should (a `?` marks one to check).
- Waits are marked on the picture, "The AI is working. This part is sped up.", and only those parts are
  played faster. The video to use is `<name>-short.mp4`; the take as it happened stays beside it.
- Their voice is recorded afterwards, over the short video, not at the same time.
- It uses a little of their credit each time, so rehearse the sentences first without the key.

Record one take without the key as well (the same commands without `--with-my-ai`). It is the spare one.
If that is the one they use, they say once, near the start, that a small script stands in for the AI.
When the video is done, tell them they can delete `szugar-demo-browser`; do not delete it for them.

## 4. Rehearse

1. Ask them to close anything private, turn on Do Not Disturb, plug the laptop in and leave the
   mouse and keyboard alone while it plays. The whole screen is recorded.
2. Play it once without recording: `node scripts/demo/record.mjs --rehearse --tools <folder>`.
3. Show them the lines from `steps.mjs` as a short list. They are prompts: they should say it their
   own way. Offer to change a line or give a step more time (`seconds`), up to 118 seconds in all.

With their own AI, choose steps with room for a longer answer, and try a wish in their own words.
If the site's buttons or answers have changed and a step stops, fix `steps.mjs` to match what the
site really does. Never fake an answer or edit the page.

## 5. Record

- **Picture now, voice after (easier; suggest this):**
  `node scripts/demo/record.mjs --out <Videos folder>/szugar-demo.mp4 --tools <folder>`.
  Watch the first few seconds and one frame from the middle yourself: right screen, sharp text,
  nothing private. Then they record their voice on the phone or the computer while they watch it, and
  you join the two:
  `node scripts/demo/record.mjs --add-voice <voice file> --to <Videos folder>/szugar-demo.mp4 --out <Videos folder>/szugar-demo-final.mp4 --tools <folder>`.
- **Voice at the same time:** add `--mic "<name>"`. To see the names on Windows:
  `ffmpeg -list_devices true -f dshow -i dummy`; on a Mac: `ffmpeg -f avfoundation -list_devices true -i ""`.

Keep every take; use a new file name for each. Never put a recording in the repository.

## 6. Check before they upload

- Under 2:00. If a wait was sped up, the picture must say so (with `--with-my-ai` it does).
- Text can be read, their voice is clear, no music, no private windows or notifications.
- They upload it to YouTube themselves, as Public, and paste the link on the Devpost form. Do not
  upload it or submit the form for them. The form text is in `docs/DEVPOST-FORM.md`.
