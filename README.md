# 代码画布 · Code Canvas

[English](README.en.md) · [官网](https://canvas.zhuquan.xyz/) · [安卓 APK · v0.7.2](https://github.com/zhuquan7237/code-canvas/releases/download/v0.7.2/code-canvas-0.7.2.apk) · [发行说明](https://github.com/zhuquan7237/code-canvas/releases/tag/v0.7.2)

**在安卓手机上预览、编辑和导出代码。** 从 AI 对话复制代码，或通过安卓分享菜单导入自己的文件。不用登录，作品留在本机。支持 Android 8.0（API 26）及以上。

| 作品库 | SVG 预览 |
| --- | --- |
| [<img src="web/site/media/android-v072-library.webp" alt="安卓作品库" width="245">](web/site/media/android-v072-library.webp) | [<img src="web/site/media/android-v072-preview.webp" alt="安卓 SVG 预览" width="245">](web/site/media/android-v072-preview.webp) |

截图来自正式发布的 v0.7.2 APK 在 Android 模拟器中的运行画面，原图 900 × 2000。[看安卓短演示](https://canvas.zhuquan.xyz/#workflow)。

## 安卓版能做什么

- **导入**：粘贴原文、选择 AI 回复里的一个代码块，或通过系统文件选择器和分享导入。支持从其他应用打开选中的文本。
- **预览**：HTML、SVG、Markdown、Mermaid，以及 CSV/TSV、JSON/JSONL、XML、YAML、图片和 PDF 等；可以离线只读查看 Jupyter Notebook。不同格式的编辑与预览能力不同。
- **对比**：v0.7.2 可逐行比较两份本地文本，标出增删和文件末尾换行，不修改原件。
- **导出**：保存副本、导出原格式，或通过安卓分享菜单交给其他应用。

## 只想用浏览器？

[打开网页版](https://canvas.zhuquan.xyz/app/?lang=zh)。网页版支持 HTML/SVG 的本地预览、编辑与导出，不执行预览中的脚本，不与安卓同步草稿，也不是安卓完整版。[网页版演示](https://canvas.zhuquan.xyz/#demo)和安卓演示分开。

## 开发

Android 构建需要 JDK 17 和 Android SDK 35：`./gradlew testDebugUnitTest assembleDebug`。不要用调试签名覆盖正式安装。网页源码见 [web/app](web/app)，公开官网见 [web/site](web/site)，部署说明见 [web/DEPLOY.md](web/DEPLOY.md)。[历次发布](https://github.com/zhuquan7237/code-canvas/releases)和 [MIT 许可证](LICENSE)。
