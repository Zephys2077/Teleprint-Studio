# Teleprint Studio

Teleprint Studio is a browser editor for animated ASCII films. Choose from 76 artworks or bring your own image, direct how the drawing appears, and export an HD film with a soundtrack. It runs on a static website or locally.

## Run the studio

Use Node.js 22.12 or newer and npm. From this project directory, run:

```sh
npm ci
npm run build
npm start
```

Open [the local studio](http://127.0.0.1:4178/). Keep the local server running while using this edition. The npm dependencies include FFmpeg for supported platforms. An installed H.264/AAC-capable FFmpeg binary can also be selected with `FFMPEG_PATH`.

For development, `npm run dev` starts Vite on port 5173 and the local media service on port 4178. Stop the production server before starting development. Run `npm test` to verify drawing formation, source listings, soundtrack timing and the build archive.

## Make a film

In **Presets**, use **Cards** to browse the artwork or **Index** to read each scene’s description beside a small proof. The studio remembers your gallery view on this device. New projects open with **Archive card**, an ivory frame with a coral tab. **Copper relay** uses bronze and copper, and **Lunar survey** uses midnight blue and mint. Each frame carries a small Teleprint Studio imprint below the picture. Choose **Full bleed** for artwork that fills the canvas edge to edge. The **Artwork frame** setting in Presets and Scene applies to the monitor, drawing sequence and export.

1. Choose a scene from the cartridge rack or open **Presets** to browse the collections. **Duets & Solos** has six romances followed by six solitary cats. Try **Orange Court** and select **A paw stops the orange** on the timeline to see the tabby catch the fruit and settle its chin. The first project opens on Jelly Drift with a muted original soundtrack. Use the speaker button to hear it.
2. Adjust the scene, palette and character grid. **Glyphs and motion** includes additional controls, randomization locks and the factory variation. **Open custom image** fits a local picture to the closest portrait (9:16), square (1:1) or landscape (16:9) canvas. The whole image stays in proportion at 100% zoom, including above the optional code panel. Choose another format to reframe it, or use **Fit original** to restore the closest format and 100% zoom. The image controls also include a custom ASCII ramp.
3. Open **Audio** to choose a folder or files. Select an MP3, FLAC or WAV, trim a passage, then choose a frequency band and the scene control it should move. Monitoring, audio reactivity and including the soundtrack in the export are independent.
4. **Canvas** shows the artwork on its own. Custom images use the selected canvas format in the preview and drawing sequence. Expand the preview for a fullscreen screening, or choose **Replay drawing** to watch it develop again. Switch to **Output** to check the export frame, safe areas and code layout. **View art + code** opens this composition directly. The code panel and source reader use the same formatted, comment-free listing. **Inspect source** follows the playhead and **Use this excerpt** pins a drawing pass for export.
5. Open **Edit cut** below the timeline. Choose **Use gesture** for a starting point, drag the start and end handles, or mark either boundary at the playhead. The small minus and plus buttons move one frame at a time. **Loop selection** plays the chosen passage against the soundtrack. The end marks the first frame outside the film. For example, 6.00 to 14.00 seconds at 30 fps exports 240 frames. Cutting into a completed drawing keeps its original motion, reveal, and code timing.
6. Choose **Export film**. A defined cut is selected automatically. Open the frame preview to check the first frame, last frame, or any frame in between. **Use this frame for PNG** saves the inspected moment as a still when you export. The project playhead stays where you left it. You can also export the whole scene or a short proof. Saved variations and their backups carry the cut.

### Export from the public website

Build with `npm run build` and serve `dist/` over HTTPS. The included Netlify settings use this build command and publish directory. On a public host, the browser renders and encodes the film on the device. Imported pictures, audio and rendered frames stay on the device. The Export dialog checks the selected picture and sound settings with a small test film.

The public MP4 supports up to 20 seconds at 30 fps. Choose portrait (1080 × 1920), square (1080 × 1080), or landscape (1920 × 1080). With a soundtrack selected, the film contains 48 kHz stereo AAC. Track offsets, trims and loops follow the original scene clock. Muting the monitor affects preview listening only. Review the downloaded file from the Export dialog, or cancel an in-progress export and try again with the same edit.

On a device that cannot encode the chosen format, the dialog offers alternatives including a PNG or saving the edit for the local studio. Use the variation library's backup to move it between the public and local addresses, and relink the original audio if requested. The local encoder supports longer films and 60 fps in addition to 30 fps, using H.264 High Profile, CRF 18, 4:2:0 and Rec.709.

The November 2026 public-build checks used desktop Chrome and Edge, plus phone-sized Chromium touch emulation. An eight-second cut exported as 240 frames. In the decoded files, eight clicks from an offset, looping soundtrack landed within 0.21 ms of their corresponding picture cues. Physical iOS and Android playback has yet to be verified.

**Code → Scroll highlight** controls the full-width band behind a line of drawing code in **Art + code**. **Stationary** marks the opening line as before. **Glide** pauses on lines and eases between them, **Step** moves one line at a time, and **Sweep** travels continuously. Use **Preview highlight** to play a short passage, or scrub the timeline to place the band for a still. The same movement appears in video exports and the setting travels with saved variations.

Choose **1–5 lines** and a treatment. **Band** groups neighboring lines into one strip, **Trail** leaves fainter lines behind the leading line, and **Outline** frames a passage with fine rules. The span fits the available code rows in each format. **Fine adjustments** includes a custom tint, strength, and, for moving highlights, a speed from **0.5× to 2×**. This speed applies to the highlight and its scrolling, independently of the artwork and audio. For a gentle three-line echo, try **Glide**, **3 lines**, and **Trail**. **Reset band settings** restores the original single-line appearance and normal speed.

Under **Code → Syntax colors**, **Scene ink** picks readable syntax colors from the current artwork palette, including your edited swatches. **Phosphor** and **Letterpress** use fixed inks. **Off** is the default and keeps the original studio colors. The source reader, output monitor and exported code panel use the selected treatment. In the reader’s **Full file** view, a rule beside the line numbers marks the selected drawing pass.

Under **Scene → Reveal style**, **Artist’s sequence** follows the piece’s original drawing order. **Star atlas** connects points of light before the picture fills in. Choose which side the first stars appear on. **Silk loom** weaves the picture from two sets of threads. Choose warp first for lengthwise threads or weft first for crosswise threads. **Ink bloom** spreads pigment outward or draws it inward. **Roller proof** inks the image from either side. **Darkroom** develops silver tones into color, starting in the highlights or shadows. These choices also work with custom images.

**Processing speed** sets how quickly the first marks develop into the full artwork. On a 20-second film the opening takes 12 seconds at 0.5×, six at 1× and three at 2×. Shorter clips adapt to leave room for the completed piece. The shaded part of the timeline shows the actual opening length. Choose **Preview opening** to play just that passage. The reveal and its speed travel with saved variations and exports.

The timeline supports scrubbing and the space bar toggles playback. Use Ctrl/Cmd+Z to undo a project edit and Ctrl/Cmd+Shift+Z to redo it. A continuous slider drag is one edit. Below the preset shelf, **Drawing sequence** lets you scroll through the construction, choose one of five passes or drag the slider to a specific mark. Use the arrow keys on the slider for one-percent steps. **Play sequence** runs the transformation at the selected speed on its own clock. With reduced motion enabled, the workspace opens paused and the passes and slider work manually.

### Preview a scene’s action

Each enhanced preset has a named gesture on its timeline. For example, **Wake reaches the pad** follows the wake in Koi Garden. Select the action to play its approach and follow-through. With reduced motion enabled, selecting it shows the action frame and keeps the transport paused. The proof button beside the action renders the same range as a local MP4. Short films show the portion that fits. The Audio tab offers a mapping suited to the scene, such as bass energy controlling the strength of a jellyfish stroke.

In **Artist’s sequence**, an imported picture opens with strokes around a detail in the source. The drawing follows changes in color, light and transparency, then fills the shadows and brings up the highlights. To direct the opening yourself, open **Camera framing** in the Scene tab and tap or drag to a point on the original. The same point anchors the camera when you zoom. Arrow keys move it by one percent, Shift with an arrow moves it by ten, and Home selects the centre. **Use automatic focus** lets the image guide the opening again and keeps your zoom level. **Fixed camera** holds the framing and image texture. **Fit original** restores the whole image.

### Direct a scene with Ink Score

Open **Scene → Ink Score → Direct the reveal** on any artwork or imported picture. Scrub to the moment you want, then tap a detail in the picture. The placement view shows the marks at that pose, so you can pick a detail even before the original drawing has developed. For keyboard placement, focus the picture, move with the arrow keys, and press Enter. If the chosen area contains no visible ink, the editor offers a nearby mark when one is available.

Add up to three cues. **Area** sets the size of the detail, **Hold** sets how long the attention lasts, and **Start time** places it on the scene clock. **Record taps** lets you place cues during playback with the current soundtrack. Select a cue to see its developed ink. **Original** and **Scored** hold the same frame for comparison. **Preview cue** lets you watch the emphasis arrive and fade. For a moving subject, place the cue on the frame where you want the detail to be seen.

Choose **Apply score** to use the cues in the workspace and exports. The amber marks on the timeline show each cue’s hold and fade. Choose a numbered time to jump to its start, or **Play cues** to watch the whole passage. In the export preview, choose an included cue to inspect it inside your cut. A cut beginning midway through a cue picks up its emphasis in progress. Scores travel with saved variations and library backups. Turn off **Enable score** to keep your cues for another edit.

### Living Marble

Open **Presets → Living Marble** for twelve close-up ASCII portraits of women in Greek myth. The opening marks follow the eyes before light reaches the cheek, hair and drapery. Open **How the scene unfolds** to read the gesture and look up the painting or sculpture behind the pose. **Gesture** adjusts the movement and **Lustre** adjusts the light. Select the named action under the timeline to see it, or use Ink Score to draw attention to another detail.

### Choose the inks

Open **Scene → Color palette** to see the named palettes side by side. Select one to see it on the artwork at the current frame. Each scene and custom image has three additional palettes. In **Custom image**, **Original** draws from the picture itself. Choosing another palette tints the picture from shadows to highlights.

Select an individual ink to change its color. **Reset inks** restores the selected palette. Changing palettes also loads its original inks, and **Undo** brings the previous mix back. A saved variation and its backup carry your palette and edits.

## Request a scene

Open **Request art** to describe a scene and, optionally, one detail you’d like to see move. If a gallery search comes up empty, **Request this scene** brings your search into the form. The browser keeps your draft in the current tab while you explore the studio.

Choose **Open email draft** or **Compose in Gmail** to review your message and send it to **fikmansyh@gmail.com**. **Copy request** lets you use another email service.

## Save and move variations

The pencil beside the film title also names the code reader and the code panel in the exported film. **Use preset title** restores the scene’s original name. A variation has a separate library name, so you can save several editions of a film and keep its on-screen title.

**Save variation** captures the scene, character grid, palette, seed, composition, playhead, audio mapping, markers and any custom image. Find it again in **Presets → Saved** in the same browser profile at the same studio address. The library lives in IndexedDB on that device. Clearing site data erases it.

Use **Export backup** in the saved library to download a JSON file. **Import backup** merges it into another library and skips entries already present. Custom images travel with the file. Audio settings and a track fingerprint travel with it too. Keep the original audio file to relink it when the destination has no matching cached track.

Earlier variations reopen with the original choreography and matching source listing. **Make enhanced copy** saves a separately named variation and opens it for editing. The original stays in the library. New backups carry the motion edition and custom-image framing, and this edition also reads older backups.

## Rendering and storage

The gallery keeps live previews near the viewport. When you open an artwork for the first time, its portrait data and drawing code load as needed. The editor loads the example soundtrack in lossless FLAC, with WAV available as a fallback. A paused monitor updates when you seek, resize it, or change the artwork.

React and TypeScript drive the editor. WebGL 2 draws the glyph atlas, with a Canvas 2D fallback. Preview and export use the same frame compositor. MP4 export evaluates every frame at its original composition time, independent of preview speed. The public build encodes H.264 with WebCodecs and packages picture and sound with Mediabunny. The local Node service streams the frames into FFmpeg.

The browser stores the project, variations and cached audio locally. Only an editor opened at a loopback address uses the available local media service. Public audio import uses the browser's decoder. The normal studio URL opens the latest renderer with the saved project settings. Local production builds are archived in `.studio/releases/` for explicit historical playback at `/?build=<archived-build-id>`. Keep this directory when moving the installation.

The approved project brief and original artwork studies are in `output/`.

