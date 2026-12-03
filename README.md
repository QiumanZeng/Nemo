# Nemo · Understand Videos Your Way

An interactive HCI prototype that you can download and run on your own computer. Use voice or text to find video segments, repeat cooking steps, and explore scene descriptions. Combine captions, sound-source cues, and visual beat feedback to suit your preferences.

![Nemo interface preview](docs/preview.png)

## Target device and context of use

**Target device.** Nemo is designed for a **smartphone held in portrait**, at a logical size of **390 × 844 CSS px** (iPhone 14/15 class), with touch input and a short-video viewport. The phone is the product target; the experience is not designed as a desktop-first application.

**Demo view.** On a laptop or desktop browser (Edge or Chrome, 1280 × 720 or larger), the page adds a three-column presentation shell around the phone viewport: the centre panel reproduces the phone experience, and the left and right panels explain the scenes and settings. The shell exists for review and live demonstration; filling a large screen does not change the target device. At 390 px wide, the shell collapses to a single column.

**Context of use.** Nemo supports three viewing situations by function, not by declared identity: a hands-busy viewer who cannot reach the phone while cooking; a blind or low-vision viewer who cannot see the frame; and a deaf or hard-of-hearing viewer who cannot hear dialogue, sound effects, or music. The player, captions, scene description, and sound cues can be combined as needed.

**Supported flows.** The three task flows are **Cook along**, **Hear the picture**, and **Find the sounds**; see [Three Experiences](#three-experiences).

## Download and Run

No domain name or cloud server is required. Each user runs a local copy on their own computer.

1. Download the fixed build from the [review-2026-12-02 ZIP](https://github.com/ZHZYANDY/Nemo/archive/refs/tags/review-2026-12-02.zip) and extract the entire archive. The same code is merged into the upstream `main` branch. Alternatively, clone the tag with `git clone --branch review-2026-12-02 https://github.com/ZHZYANDY/Nemo.git`.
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
