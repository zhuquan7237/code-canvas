<img src="web/site/media/coral-brush.webp" width="72" height="72" alt="珊瑚画笔图标">

# 代码画布 · Code Canvas

[English](README.en.md) · [官网](https://canvas.zhuquan.xyz/) · [安卓 APK · v0.7.2](https://github.com/zhuquan7237/code-canvas/releases/download/v0.7.2/code-canvas-0.7.2.apk) · [发行说明](https://github.com/zhuquan7237/code-canvas/releases/tag/v0.7.2)

**在安卓手机上预览、编辑和导出代码。** 从 AI 对话复制代码，或通过安卓分享菜单导入自己的文件。不用登录，作品留在本机。支持 Android 8.0（API 26）及以上。

| 效果预览 | 作品库 | 源码编辑 | 作品目录 |
| --- | --- | --- | --- |
| [<img src="web/site/media/android-gallery-preview.webp" alt="SVG 预览：夕阳下骑车的鹈鹕" width="190">](web/site/media/android-gallery-preview.webp) | [<img src="web/site/media/android-gallery-library.webp" alt="作品库网格，带 HTML 和 SVG 缩略图" width="190">](web/site/media/android-gallery-library.webp) | [<img src="web/site/media/android-gallery-code.webp" alt="同一个鹈鹕 SVG 的源码编辑界面" width="190">](web/site/media/android-gallery-code.webp) | [<img src="web/site/media/android-gallery-directory.webp" alt="作品目录侧栏，带格式筛选" width="190">](web/site/media/android-gallery-directory.webp) |

以上是安卓版应用截图。点击图片查看原尺寸，也可以到[官网切换浏览](https://canvas.zhuquan.xyz/#android-gallery)。完整演示使用安卓模拟器和正式版 APK 录制。[看安卓操作演示（中文旁白、中英字幕）](https://canvas.zhuquan.xyz/#android-demo)。

## 安卓版能做什么

- **导入**：粘贴原文、选择 AI 回复里的一个代码块，或通过系统文件选择器和分享导入。支持从其他应用打开选中的文本。
- **预览**：HTML、SVG、Markdown、Mermaid，以及 CSV/TSV、JSON/JSONL、XML、YAML、图片和 PDF 等；可以离线只读查看 Jupyter Notebook。不同格式的编辑与预览能力不同。
- **对比**：v0.7.2 可逐行比较两份本地文本，标出增删和文件末尾换行，不修改原件。
- **导出**：保存副本、导出原格式，或通过安卓分享菜单交给其他应用。

## 只想用浏览器？

[打开网页版](https://canvas.zhuquan.xyz/app/?lang=zh)。网页版支持批量导入、格式筛选、画布预览、编辑和逐行对比，并能浏览表格、Mermaid、PDF 以及 Notebook 的已有输出。文件存在当前浏览器，不同步到安卓。用户脚本和安卓系统长按菜单不在网页端开放，详见[功能与差异](docs/PWA-PARITY.md)。

## 开发

Android 构建需要 JDK 17 和 Android SDK 35：`./gradlew testDebugUnitTest assembleDebug`。不要用调试签名覆盖正式安装。网页源码见 [web/app](web/app)，公开官网见 [web/site](web/site)，部署说明见 [web/DEPLOY.md](web/DEPLOY.md)。[历次发布](https://github.com/zhuquan7237/code-canvas/releases)和 [MIT 许可证](LICENSE)。
