# Nemo · Understand Videos Your Way

An interactive HCI prototype that you can download and run on your own computer. Use voice or text to find video segments, repeat cooking steps, and explore scene descriptions. Combine captions, sound-source cues, and visual beat feedback to suit your preferences.

![Nemo interface preview](docs/preview.png)

## Download and Run

No domain name or cloud server is required. Each user runs a local copy on their own computer.

1. Download [this branch as a ZIP](https://github.com/QiumanZeng/Nemo/archive/refs/heads/feature/voice-chapter-navigation-2026-12-02.zip) and extract the entire archive. Alternatively, run `git clone --branch feature/voice-chapter-navigation-2026-12-02 --single-branch https://github.com/QiumanZeng/Nemo.git`. These updates are on a separate branch; downloading `main` will not include them.
2. Install **Python 3.9 or later**. No additional Python packages are needed.
3. Open a terminal in the extracted project folder and run:

   ```sh
   # macOS / Linux
   python3 serve.py --open
   ```

   ```powershell
   # Windows
   py -3 serve.py --open
   ```

4. Your browser will open **http://127.0.0.1:8767/**. Keep the terminal open while using the prototype. Press `Ctrl+C` to stop the server.

Launcher scripts are also provided: `start.command` for macOS and `start.bat` for Windows. If your system blocks double-click execution, use the terminal commands above; there is no need to change your system's security settings.

If the port is already in use, run `python3 serve.py --port 8768 --open` (use `py -3` on Windows). Start the local server instead of opening `dist/index.html` directly: the server provides a consistent origin for video seeking, settings synchronization, and browser permissions.

**Here, `127.0.0.1` refers to each user's own computer, not the developer's Mac.** After downloading the project, everyone can run their own copy. The local page is available while that copy's server is running. Stopping your server does not affect anyone else's copy.

## Updates in this branch

- Restore **VIDEO CHAPTERS / Where to start?** with 36 clickable cooking steps, independent scrolling, and current-step highlighting. The panel sits on the right on wide screens and below the player on narrow screens.
- Support method references such as `method3`, `method 3`, `method three`, and `third method`. For example, “Go to the beginning of method three” seeks to **03:40**, while “Jump to seasoning in method three” seeks to **04:11**.
- Use text-only confirmations after successful jumps, next-step moves, loop starts, playback/resume, and undo. Selecting a candidate stops any ongoing narration.
- Prefer the **Samantha English voice**, with English fallbacks when unavailable. Player narration and settings preview share the same voice configuration. Spoken numbers use English words.

See [Changes and validation](docs/CHANGES_2026-12-02.md) for details, command examples, and limitations.

## Three Experiences

The interface and command recognition use English. You can type a command or click the example buttons in the interface.

| Scenario | Actions | Result |
| --- | --- | --- |
| Cook along | “Go back to where he cracks the eggs and loop it” → “Next step” → “Continue playing” | Seek within the cooking video, loop a segment, move to the next step, undo the last jump, and exit the loop. |
| Hear the picture | “What is in the frame?” → “Why is it funny?” → “Continue playing” | Pause the cat clip, receive a scripted description and follow-up answer, then resume playback. |
| Discover sound sources | Select the Nemo orb → enable B → pause → tap or hold a sound source | Display a sound source and its explanation. You can also open the explanation with Enter or Space on the keyboard. |

After a jump, a visible **Undo jump** button—or the typed command “undo jump”—returns to the position and playback mode before that jump. It disappears after one use or when you change scene. Candidate lists include a visible **Cancel** button; Esc also cancels the list and restores the previous playback state.

Open **Nemo orb → Quick Settings → All Settings** to adjust caption layout, text size, theme, and other preferences. Settings are stored in each user's browser and are not shared with other computers.

## Voice Input and Offline Use

- Microphone permission is requested only when you select the microphone. Say “Hey Nemo” or “Hey, Neemo” before giving a command.
- Speech recognition depends on browser support, device permissions, and network services. Your browser may process speech online; Nemo does not store recordings.
- Listening stops when you turn off the microphone, open settings, switch scenes, or move the page to the background. It also times out when no input is received.
- You can complete the demonstration without a microphone by typing commands or selecting the example buttons.
- Turning off “Voice control video” only disables spoken playback commands; typed commands and example buttons continue to work.
- The webpage, video clips, and scripted animation are included in the repository and can run locally after download. Offline speech recognition is not guaranteed.

## Prototype Scope

**Implemented functionality:** video playback, segment seeking and looping, one-step undo after a jump, coordinated settings, caption and sound-source interactions, themes, and locally saved preferences.

**Scripted demonstrations:** video understanding, scene questions and answers, captions, sound positions, and beat feedback. The cooking video's text consists of manually written action cues, not a full transcript. The cat scene is a real clip with music; the street scene is a geometric animation without an audio track. The prototype does not include a general-purpose AI backend, physical haptic feedback, account synchronization, or automatic learning.

The cooking video is a 49,368,932-byte web-compressed excerpt that retains the full duration (1280 × 676, 30 fps). It is stored as `media/cooking/cooking.mp4`; the cat clip is `dist/assets/cat.mp4`. On first launch, the server verifies and copies the cooking video into the playback directory; no separate download is needed. Download the entire repository. See [Design and Limitations](docs/DESIGN_AND_LIMITATIONS.md) for further details and [ATTRIBUTION.md](ATTRIBUTION.md) for asset credits.

## Project Structure

```text
nemo/
├── dist/                 Webpage, styles, scripts, settings, and video
├── docs/                 Design notes and screenshots
├── tests/                Command-matching tests
├── serve.py              Local server with video Range request support
├── start.command         macOS launcher
├── start.bat             Windows launcher
└── ATTRIBUTION.md        Asset sources and usage scope
```

The frontend uses plain HTML, CSS, and JavaScript. Running the prototype requires neither Node.js nor an API key. Developers can run the command-matching tests with Node.js:

```sh
node --test tests/core.test.cjs
```

The repository is public for convenient viewing and downloading. Public availability does not imply that the third-party video or all source code is covered by an open-source license. Please refer to the attribution document.
