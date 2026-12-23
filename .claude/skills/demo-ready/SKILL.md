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

## 2. Tools (once)

Needed: Node.js 22 or newer, Google Chrome or Microsoft Edge, and two small packages in their own
folder outside the project. Ask before you install anything, then:

```shell
npm install --prefix "<home>/szugar-demo-tools" playwright-core ffmpeg-static
```

Use that folder as `--tools` in every command below. On a Mac, the first recording needs
System Settings > Privacy & Security > Screen Recording turned on for the app that runs you.

## 3. Rehearse

1. Ask them to close anything private, turn on Do Not Disturb, plug the laptop in and leave the
   mouse and keyboard alone while it plays. The whole screen is recorded.
2. Play it once without recording: `node scripts/demo/record.mjs --rehearse --tools <folder>`.
3. Show them the lines from `steps.mjs` as a short list. They are prompts: they should say it their
   own way. Offer to change a line or give a step more time (`seconds`), up to 118 seconds in all.

If the site's buttons or answers have changed and a step stops, fix `steps.mjs` to match what the
site really does. Never fake an answer or edit the page.

## 4. Record

- **Picture now, voice after (easier; suggest this):**
  `node scripts/demo/record.mjs --out <Videos folder>/szugar-demo.mp4 --tools <folder>`.
  Watch the first few seconds and one frame from the middle yourself: right screen, sharp text,
  nothing private. Then they record their voice on the phone or the computer while they watch it, and
  you join the two:
  `node scripts/demo/record.mjs --add-voice <voice file> --to <Videos folder>/szugar-demo.mp4 --out <Videos folder>/szugar-demo-final.mp4 --tools <folder>`.
- **Voice at the same time:** add `--mic "<name>"`. To see the names on Windows:
  `ffmpeg -list_devices true -f dshow -i dummy`; on a Mac: `ffmpeg -f avfoundation -list_devices true -i ""`.

Keep every take; use a new file name for each. Never put a recording in the repository.

## 5. Check before they upload

- Under 2:00. If a wait was sped up, the picture must say so.
- Text can be read, their voice is clear, no music, no private windows or notifications.
- They upload it to YouTube themselves, as Public, and paste the link on the Devpost form. Do not
  upload it or submit the form for them. The form text is in `docs/DEVPOST-FORM.md`.
