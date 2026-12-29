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
  what each one shows. Read both before you start.

## 2. The words come first

The picture follows the words, not the other way round. The founder's script is written with them in
their main chat, in their own sentences, and it is **private**: some of it is personal. Never put it in
this project, in a commit or on the form. It is a text file on their computer, outside the project
folder, such as `<home>/szugar-demo-words.txt`:

```text
[Home]
What they say while this step plays.

[The bag]
(quiet)
```

The names in brackets are the steps of `scripts/demo/steps.mjs`. Add `--words <file>` to every
rehearse and record command: each line is then printed with its step and its time, and you are told
when a line is too long for its step.

- If the main chat sent you the script, save it word for word, show it to them, and ask only whether
  it is still what they want to say. Do not rewrite it.
- If they change a line, change the file. If they want more time for a step, change its `seconds`
  (118 in all) and play it once.
- If there is no script yet, ask them for it. Do not write one yourself.

The journey is one story, and each step shows one thing the judges look for: my size and my wish, the design
changed message by message (played faster, and marked so on the picture), what goes with it, its sewing
pattern, its fabric from a second website, my yes in the shop's own window, the leftovers, the marketplace
where anyone can list a design, and a seamstress. A short caption in the top bar names it for anyone who watches without
sound (`note` in `steps.mjs`; `--no-notes` leaves them out). `--end-note "<a line>"` puts one line on the
last picture, such as where designers can write to: only if the founder gives it to you.

Ask whether they have tried the journey themselves on the live site since the last change. If not, give
them this list to type in **Ask the studio** at https://szugar-studio.pages.dev/ and wait for their yes:

1. I'm a US 4. Design me a column skirt in ivory silk
2. Make it floor length with a slit
3. Now in black silk
4. Add gold art deco embroidery
5. Find me the best matching pieces
6. Does The Remnant Room have the fabric? Then press Allow.
7. Add 3.5 m of black silk to my bag. Press Allow, open the shop and confirm there.
8. What can I make from the leftovers? Press Allow, then: Make the headband
9. Who can sew this near Manchester? Then: Book the best match

A different size or skirt leaves different leftovers, so play it once and use a make that is offered.
A rehearsal must pass after every change of `steps.mjs`.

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
- Their voice is always recorded afterwards, over the short video, not at the same time.
- It uses a little of their credit each time, so rehearse the sentences first without the key.

Record one take without the key as well (the same commands without `--with-my-ai`). It is the spare one.
If that is the one they use, they say once, near the start, that a small script stands in for the AI.
When the video is done, tell them they can delete `szugar-demo-browser`; do not delete it for them.

## 4. Rehearse

1. Ask them to close anything private, turn on Do Not Disturb, plug the laptop in and leave the
   mouse and keyboard alone while it plays. The whole screen is recorded.
2. Play it once without recording: `node scripts/demo/record.mjs --rehearse --tools <folder>`.
3. Show them their lines with the time of each step, and let them read along once while it plays.
   Offer to change a line or give a step more time (`seconds`), up to 118 seconds in all.

With their own AI, choose steps with room for a longer answer, and try a wish in their own words.
If the player says many steps ran slower than planned, the computer draws the 3D slowly: add `--still`
to every command. The Home film and the robots still move, and everything after them changes at once.

If the site's buttons or answers have changed and a step stops, fix `steps.mjs` to match what the
site really does. Never fake an answer or edit the page.

## 5. Record

Long waits are marked on the picture, "This part is sped up.", and only those parts are played faster.
The video to use is then `<name>-short.mp4`; the take as it happened stays beside it.

- **Picture now, voice after (easier; suggest this):**
  `node scripts/demo/record.mjs --out <Videos folder>/szugar-demo.mp4 --tools <folder>`.
  Watch the first few seconds and one frame from the middle yourself: right screen, sharp text,
  nothing private. Then they record their voice on the phone or the computer while they watch it, and
  you join the two:
  `node scripts/demo/record.mjs --add-voice <voice file> --to <Videos folder>/szugar-demo-short.mp4 --out <Videos folder>/szugar-demo-final.mp4 --tools <folder>`.
- **Voice at the same time:** add `--mic "<name>"` (waits are then not shortened, so it runs over two minutes). To see the names on Windows:
  `ffmpeg -list_devices true -f dshow -i dummy`; on a Mac: `ffmpeg -f avfoundation -list_devices true -i ""`.

Keep every take; use a new file name for each. Never put a recording in the repository.

## 6. Check before they upload

- Under 2:00. If a wait was sped up, the picture must say so (with `--with-my-ai` it does).
- Text can be read, their voice is clear, no music, no private windows or notifications.
- They upload it to YouTube themselves, as Public, and paste the link on the Devpost form. Do not
  upload it or submit the form for them. The form text is in `docs/DEVPOST-FORM.md`.
