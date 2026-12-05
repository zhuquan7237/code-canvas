/* Canvas-only PDF preview: no links, scripting, forms, or external document requests. */
(() => {
  'use strict';
  const base = new URL('./vendor/pdfjs-6.5.438/', document.currentScript.src);
  const local = path => new URL(path, base).href;
  const mounts = new WeakMap();
  const limit = 24 * 1024 * 1024;
  let library;
  function loadLibrary() {
    return library ||= import(local('pdf.min.mjs')).then(lib => {
      lib.GlobalWorkerOptions.workerSrc = local('pdf.worker.min.mjs');
      return lib;
    }).catch(error => { library = undefined; throw error; });
  }

  function mount(container, file, {locale = document.documentElement.lang} = {}) {
    mounts.get(container)?.();
    let active = true, documentTask, pdf, page = 1, task, request = 0, observer, timer;
    let settling = Promise.resolve();
    const zh = /^zh/i.test(locale);
    const root = document.createElement('section');
    const toolbar = document.createElement('div');
    const viewport = document.createElement('div');
    const canvas = document.createElement('canvas');
    const status = document.createElement('p');
    const pageOutput = document.createElement('output');
    const previous = document.createElement('button');
    const next = document.createElement('button');
    const place = (el, css) => { el.style.cssText = css; return el; };
    place(root, 'display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;color:inherit;background:inherit');
    place(toolbar, 'display:flex;align-items:center;justify-content:center;gap:8px;padding:6px;flex-wrap:wrap;flex-shrink:0');
    place(viewport, 'flex:1;min-height:0;overflow:auto;text-align:center;padding:8px;scrollbar-gutter:stable');
    place(canvas, 'max-width:100%;height:auto;margin:0 auto;background:#fff');
    place(status, 'margin:8px;overflow-wrap:anywhere');
    canvas.setAttribute('role', 'img');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    pageOutput.setAttribute('aria-live', 'polite');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', zh ? 'PDF 翻页' : 'PDF pages');
    for (const [button, label] of [[previous, zh ? '上一页' : 'Previous'], [next, zh ? '下一页' : 'Next']]) {
      button.type = 'button';
      button.className = 'control outline';
      button.style.minHeight = '44px';
      button.textContent = label;
      button.disabled = true;
    }
    status.textContent = zh ? '正在打开 PDF…' : 'Opening PDF…';
    toolbar.append(previous, pageOutput, next);
    viewport.append(canvas);
    root.append(toolbar, status, viewport);
    container.replaceChildren(root);
    canvas.hidden = true;

    const visibleStatus = message => {
      status.textContent = message;
      status.hidden = !message;
    };

    function cleanup() {
      if (!active) return;
      active = false;
      request++;
      clearTimeout(timer);
      observer?.disconnect();
      task?.cancel();
      if (documentTask) void documentTask.destroy().catch(() => {});
      canvas.width = canvas.height = 0;
      root.remove();
      if (mounts.get(container) === cleanup) mounts.delete(container);
    }

    mounts.set(container, cleanup);
    function draw() {
      if (!pdf || !active) return;
      const id = ++request;
      const selected = page;
      const oldTask = task;
      if (oldTask) {
        oldTask.cancel();
        settling = oldTask.promise.catch(() => {});
      }
      const barrier = settling;
      task = null;
      previous.disabled = selected <= 1;
      next.disabled = selected >= pdf.numPages;
      pageOutput.textContent = selected + ' / ' + pdf.numPages;
      canvas.setAttribute('aria-label', zh ? 'PDF 第 ' + selected + ' 页' : 'PDF page ' + selected);
      visibleStatus(zh ? '正在渲染…' : 'Rendering…');
      canvas.hidden = true;
      void (async () => {
        // Avoid simultaneous use of the canvas, including a prior cancelled render.
        await barrier;
        if (!active || id !== request) return;
        const item = await pdf.getPage(selected);
        if (!active || id !== request) return;
        const natural = item.getViewport({scale: 1});
        if (!(natural.width > 0 && natural.height > 0 && Number.isFinite(natural.width * natural.height))) {
          throw new Error('Invalid page dimensions');
        }
        const available = Math.max(96, viewport.clientWidth - 18);
        const cssWidth = Math.min(available, 1100);
        const cssScale = cssWidth / natural.width;
        const pixels = 5_000_000;
        const longest = 8192;
        const ratio = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
        const scale = Math.min(cssScale * ratio, longest / Math.max(natural.width, natural.height), Math.sqrt(pixels / (natural.width * natural.height)));
        const view = item.getViewport({scale});
        canvas.width = Math.max(1, Math.floor(view.width));
        canvas.height = Math.max(1, Math.floor(view.height));
        canvas.style.width = Math.max(1, Math.min(cssWidth, natural.width * scale / ratio)) + 'px';
        const render = item.render({
          canvas, viewport: view,
          // Even passive links/annotations have no interactive surface in this viewer.
          annotationMode: 0
        });
        task = render;
        await render.promise;
        if (!active || id !== request) return;
        task = null;
        canvas.hidden = false;
        visibleStatus('');
      })().catch(() => {
        if (!active || id !== request) return;
        task = null;
        visibleStatus(zh ? '这页无法渲染，请下载原文件查看。' : 'This page could not be rendered. Download the original to view it.');
      });
    }
    previous.addEventListener('click', () => { page--; viewport.scrollTop = 0; draw(); });
    next.addEventListener('click', () => { page++; viewport.scrollTop = 0; draw(); });
    let seenWidth = viewport.clientWidth;
    observer = new ResizeObserver(() => {
      if (seenWidth === viewport.clientWidth) return;
      seenWidth = viewport.clientWidth;
      clearTimeout(timer);
      timer = setTimeout(draw, 110);
    });
    observer.observe(viewport);

    void (async () => {
      const length = file instanceof Blob ? file.size : file?.byteLength;
      if (!(length > 0 && length <= limit)) {
        visibleStatus(zh ? '请选择不超过 24 MB 的 PDF 文件。' : 'Choose a PDF no larger than 24 MB.');
        return;
      }
      // PDF.js transfers the array to its worker; copy a view so the stored file stays intact.
      const data = file instanceof Blob ? new Uint8Array(await file.arrayBuffer())
        : file instanceof Uint8Array ? file.slice()
        : file instanceof ArrayBuffer ? new Uint8Array(file.slice(0)) : null;
      if (!active || !data) return;
      const lib = await loadLibrary();
      if (!active) return;
      documentTask = lib.getDocument({
        data,
        cMapUrl: local('cmaps/'), cMapPacked: true,
        standardFontDataUrl: local('standard_fonts/'),
        iccUrl: local('iccs/'), wasmUrl: local('wasm/'),
        useSystemFonts: true, useWasm: false,
        disableWorkerRendering: true,
        isOffscreenCanvasSupported: false, isImageDecoderSupported: false,
        enableXfa: false, isEvalSupported: false,
        maxImageSize: 16_000_000, canvasMaxAreaInBytes: 32_000_000
      });
      pdf = await documentTask.promise;
      if (active) draw();
    })().catch(error => {
      if (!active) return;
      visibleStatus(error?.name === 'PasswordException'
        ? (zh ? '暂不支持预览密码保护的 PDF，请下载原文件查看。' : 'Password-protected PDFs are not previewed. Download the original to open it.')
        : (zh ? '无法打开 PDF，请下载原文件查看。' : 'Could not open this PDF. Download the original to view it.'));
    });
    return cleanup;
  }
  window.CodeCanvasPdf = Object.freeze({mount});
})();
