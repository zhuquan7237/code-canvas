<img src="web/site/media/coral-brush.webp" width="72" height="72" alt="Coral Brush app icon">

# Code Canvas for Android

[简体中文](README.md) · [Product site](https://canvas.zhuquan.xyz/en/) · [Android APK · v0.7.2](https://github.com/zhuquan7237/code-canvas/releases/download/v0.7.2/code-canvas-0.7.2.apk) · [Release notes](https://github.com/zhuquan7237/code-canvas/releases/tag/v0.7.2)

**Preview, edit, and export code on your Android phone.** Paste a snippet from an AI chat or import a file with Android sharing. No account required; your work stays on the device. Requires Android 8.0 (API 26) or later.

| Preview | Library | Source | Directory |
| --- | --- | --- | --- |
| [<img src="web/site/media/android-gallery-preview.webp" alt="SVG preview of a pelican riding a bicycle at sunset" width="190">](web/site/media/android-gallery-preview.webp) | [<img src="web/site/media/android-gallery-library.webp" alt="Project grid with HTML and SVG thumbnails" width="190">](web/site/media/android-gallery-library.webp) | [<img src="web/site/media/android-gallery-code.webp" alt="The source editor for the same pelican SVG" width="190">](web/site/media/android-gallery-code.webp) | [<img src="web/site/media/android-gallery-directory.webp" alt="Project directory drawer with format filtering" width="190">](web/site/media/android-gallery-directory.webp) |

Android app screenshots. Click an image for its original dimensions, or [browse the interactive gallery](https://canvas.zhuquan.xyz/en/#android-gallery). The walkthrough was recorded in an Android emulator using the official release APK. [Watch the Android walkthrough (English narration and captions)](https://canvas.zhuquan.xyz/en/#android-demo).

## What Android can do

- **Import:** Paste text, choose a code block from an AI reply, or open a local file via the system picker or Android sharing. Selected text can be opened from other apps.
- **Preview:** HTML, SVG, Markdown, Mermaid, CSV/TSV, JSON/JSONL, XML, YAML, images, PDF, and more. Read saved notebook output offline; notebook code is not executed. Available operations vary by format.
- **Compare:** v0.7.2 compares two saved text files line by line, including changes to the final newline, without modifying either file.
- **Export:** Save a copy in its source format or share it through Android.

## Prefer a browser?

[Open the web edition](https://canvas.zhuquan.xyz/app/?lang=en) for batch import, format filters, local editing and comparison, and previews for HTML, SVG, tables, Mermaid, PDF and saved notebook output. The web app blocks user scripts and does not integrate with Android’s selected-text menu. Files do not sync with Android. See [supported workflows and differences](docs/PWA-PARITY.md).

## Development

Android builds require JDK 17 and Android SDK 35: `./gradlew testDebugUnitTest assembleDebug`. Do not install a debug APK over a release with a different signature. See [web app source](web/app), [landing pages](web/site), [deployment instructions](web/DEPLOY.md), [release history](https://github.com/zhuquan7237/code-canvas/releases), and the [MIT license](LICENSE).
