# Code Canvas for Android

[简体中文](README.md) · [Product site](https://canvas.zhuquan.xyz/en/) · [Android APK · v0.7.2](https://github.com/zhuquan7237/code-canvas/releases/download/v0.7.2/code-canvas-0.7.2.apk) · [Release notes](https://github.com/zhuquan7237/code-canvas/releases/tag/v0.7.2)

**Preview, edit, and export code on your Android phone.** Paste a snippet from an AI chat or import a file with Android sharing. No account required; your work stays on the device. Requires Android 8.0 (API 26) or later.

| Library | SVG preview |
| --- | --- |
| [<img src="web/site/media/android-v072-library.webp" alt="Native Android library" width="245">](web/site/media/android-v072-library.webp) | [<img src="web/site/media/android-v072-preview.webp" alt="Native Android SVG preview" width="245">](web/site/media/android-v072-preview.webp) |

Captures from the v0.7.2 release APK running in an Android emulator, at 900 × 2000. [Watch the short Android recording](https://canvas.zhuquan.xyz/en/#workflow).

## What Android can do

- **Import:** Paste text, choose a code block from an AI reply, or open a local file via the system picker or Android sharing. Selected text can be opened from other apps.
- **Preview:** HTML, SVG, Markdown, Mermaid, CSV/TSV, JSON/JSONL, XML, YAML, images, PDF, and more. Read saved notebook output offline; notebook code is not executed. Available operations vary by format.
- **Compare:** v0.7.2 compares two saved text files line by line, including changes to the final newline, without modifying either file.
- **Export:** Save a copy in its source format or share it through Android.

## Prefer a browser?

[Open the web edition](https://canvas.zhuquan.xyz/app/?lang=en) to preview, edit and export HTML and SVG locally. Its previews do not execute scripts. Web drafts do not sync with the Android app. [Browser walkthrough](https://canvas.zhuquan.xyz/en/#demo).

## Development

Android builds require JDK 17 and Android SDK 35: `./gradlew testDebugUnitTest assembleDebug`. Do not install a debug APK over a release with a different signature. See [web app source](web/app), [landing pages](web/site), [deployment instructions](web/DEPLOY.md), [release history](https://github.com/zhuquan7237/code-canvas/releases), and the [MIT license](LICENSE).
