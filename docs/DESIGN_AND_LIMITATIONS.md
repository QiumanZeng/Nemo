# Nemo Next · AS2 Interaction Prototype

Built from the team's *Nemo AS2 interaction and settings* discussion build. This is a standalone version that runs locally after download.

## Start and access

Follow the repository README. The repository contains the complete webpage, the cooking clip, the cat clip, and the geometric street animation.

## Context of use

Use voice or text to locate and loop a step while cooking; ask for a scene description; or use dialogue captions, sound cues, and a visual beat to follow sound. Users do not have to declare a disability; all assistance can be combined.

## Three complete flows

1. **Cook along**: choose “Cook along” → select “Go back to where he cracks the eggs and loop it” → the real cooking video seeks to 00:55 and loops around 01:01 on **Crack the eggs into the bowl** → “Next step” moves to **Add scallions and salt** and keeps looping → “Continue playing” leaves the loop. **Whisk the egg mixture** starts around 01:10. “Jump to seasoning” offers multiple clips; the first seasoning is at 01:01 and the second at 03:06.
2. **Hear the picture**: choose “Hear the picture” → play the cat clip → “What is in the frame?” pauses the clip and shows and speaks a preset description → “Why is it funny?” explains the sound–picture joke → “Continue playing” resumes the clip.
3. **Find the sounds**: choose “Find the sounds” → select the Nemo orb → turn on B → close settings → pause and tap or hold a bird, bell, or vehicle source (a tap opens it; holding uses the 0.6 s setting); Enter/Space also opens it → close the annotation → play → a short sound cue appears. A supports spatial bubbles or bottom captions; C provides an independent visual beat while the animation plays and stops when paused.

## Settings centre

Orb → Quick Settings → All Settings; or select “Personalize Nemo” on the page. The full settings centre scrolls inside the dialog and keeps the playback position when you return. It has 12 pages. Preferences are stored in the current browser under `nemo-next-settings-v1`.

Connected: A/B/C switches; caption layout, speaker labels, size, and background; sound markers and hold duration; music description; visual beat; theme; larger text; reduced motion; orb size; voice wake word, confirmation, rate, timeout, and continuous conversation; description detail and intro; original-audio ducking; default segment playback; execution feedback; short replies. Child settings are kept when a parent switch is off. Clearing preferences requires confirmation.

Concept options: automatic preference learning, conversation history, product improvement, account sync, voice style, and real haptics/strength. They only save a choice or show a preview. They do not train, upload, sync, or vibrate. Detailed replies are fixed text, not generated writing.

## Real voice

The browser requests microphone permission only after you select the microphone. The wake word is on by default: after permission, say “Hey Nemo” or “Hey, Neemo”, then give a command; you can also say both in one sentence. You can turn the wake word off in settings and speak commands directly.

The prototype uses the browser's SpeechRecognition / webkitSpeechRecognition and speechSynthesis. The browser may process speech online. Nemo does not store recordings or upload audio/video to a self-hosted backend. Listening stops when you select the microphone again, switch scenes, open a dialog, move the page to the background, or when no input arrives before the timeout. A loop already started stays; switching scenes resets playback. Hiding the page pauses the video.

If speech recognition is unsupported or permission/network fails, the interface gives a specific message and text input and example commands remain available. The webpage cannot guarantee background wake-word listening. First launch, permission, and real recognition accuracy need human testing on the actual device; example clicks do not replace a real speech test.

## Implementation and assets

- Native HTML/CSS/JavaScript. The standalone settings iframe synchronizes with the player through same-origin, origin-checked `postMessage`.
- `HTMLVideoElement` drives real playback, seeking, and looping; a separate timer drives the street animation.
- Cooking video: 美食作家王刚R (Wang Gang R), *Six Ways to Cook Tomato and Egg*, Bilibili BV1Py4y1S7EF. The repository uses a 49,368,932-byte web-compressed excerpt (1280 × 676, 30 fps). Its burned-in Chinese subtitle and creator watermark are kept as part of the source video.
- Cat clip: 大苟教教教 (Dagou Jiaojiaojiao), Bilibili BV1tmh16dEGU. The full vertical clip is re-encoded for local playback; its on-screen text and platform watermark are kept as part of the source video.
- Street scene, settings interface, and Nemo orb: original geometric assets; the settings interaction was connected here.
- Segment times and keywords are in `dist/data.js`; pure command matching is in `dist/core.js`; the main interaction is in `dist/app.js`.

## Known limitations

- Not a general AI video-understanding system. Cooking steps are manually annotated; scene answers, sounds, captions, and beats use preset scene data. Unknown commands do not trigger a guessed jump.
- The cooking video shows action cues, not a full speech transcript; it has no scene-sound annotations.
- The street scene has no real audio track; dialogue and sound labels are demonstrations. The visual beat follows a demo rhythm; there is no audio beat extraction or device vibration.
- Times are approximate manual annotations, not frame-accurate. Open-ended Q&A is not connected.
- No real target-user accessibility test or full screen-reader audit has been run. Basic keyboard use, readable control names, native dialogs, reduced motion, and caption alternatives are supported. Sound sources have a keyboard alternative to long press.
- The local address is not a cross-device hosted link. A fixed download package or an on-site run is needed for review.

## Verification

2026-12-01: 8 automated unit checks pass (intent priority, multi-candidate matching, step boundaries, media bounds, preference types, ordinal parsing, chapter anchors, English command mapping). Run: `node --test tests/core.test.cjs`.

2026-12-01: Edge 150 / 390×844 text-path checks: T2-03 one-step undo (continuous playback, paused, existing loop, once-only; button and typed “undo jump”), T2-02 “sixth method” vs “sixth candidate” disambiguation, visible Cancel and Esc cancel candidate lists and restore the pre-entry playback state, settings and cancel restore the pre-entry playback state, text still works with voice control off, T1 “why is the floor green?” becomes a range prompt, T3 sound detail returns focus to the original marker. Wake aliases (including “Neemo” and near-homophones) pass under simulated recognition. Segment check by frame: 00:55–01:01 is cracking eggs into the bowl, 01:01–01:10 scallions and salt, and whisking starts around 01:10; “go back to where he cracks the eggs”, “puts the eggs in the bowl”, and “egg-beating” each resolve to one correct clip. Candidate lists move focus to the first item; Cancel sits in a fixed footer below the scrolling list, so the sixth item is never covered, and Tab scrolls it fully into view on a 390 px screen; a plain tap opens a sound marker. Real microphone, real screen reader, touch feel, and device audio still need human testing.

2026-11-10 browser walkthrough (retained): real video seek to 00:55 and loop, next step 01:01, exit loop, second candidate 03:06, cat description and follow-up/resume, keyboard sound-detail entry, settings synchronization, spatial/bottom captions, dark theme, reduced motion, beat on/off, and reset confirmation. Checked 390 px phone, 662 px medium width, and 1440 px desktop. A 0.8 s mouse hold opens sound detail; real microphone, touch feel, and device audio need human testing.
