/* Untrusted Mermaid runs in an opaque sandbox, never in the workspace document. */
(() => {
  'use strict';
  const frameUrl = new URL('./diagram-viewer.html', document.currentScript.src).href;
  const mounts = new WeakMap();
  const maxChars = 64_000;

  function mount(container, diagramSource, {locale = document.documentElement.lang} = {}) {
    mounts.get(container)?.();
    const source = typeof diagramSource === 'string' ? diagramSource : '';
    const zh = /^zh/i.test(locale);
    const root = document.createElement('section');
    const status = document.createElement('p');
    let active = true, frame, timer;
    root.style.cssText = 'display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;color:inherit;background:inherit';
    status.style.cssText = 'margin:8px;overflow-wrap:anywhere';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = zh ? '正在生成 Mermaid 图表…' : 'Rendering Mermaid diagram…';
    root.append(status);
    container.replaceChildren(root);
    mounts.set(container, cleanup);
    function cleanup() {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      root.remove();
      if (mounts.get(container) === cleanup) mounts.delete(container);
    }
    function fail(message) {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      frame?.remove();
      status.hidden = false;
      status.textContent = message;
    }
    function receive(event) {
      if (!active || !frame || event.source !== frame.contentWindow || event.origin !== 'null') return;
      const result = event.data;
      if (!result || result.channel !== 'code-canvas-diagram-v1') return;
      window.removeEventListener('message', receive);
      clearTimeout(timer);
      if (result.ok === true) {
        status.hidden = true;
        frame.style.visibility = 'visible';
      } else {
        const invalid = result.code === 'invalid';
        fail(invalid
          ? (zh ? 'Mermaid 语法不正确或包含不支持的内容，请切换到代码查看。'
            : 'Invalid or unsupported Mermaid. Switch to code to review the source.')
          : (zh ? 'Mermaid 预览不可用，请切换到代码查看。' : 'Mermaid preview is unavailable. Switch to code to view the source.'));
      }
    }
    if (!source.trim()) {
      fail(zh ? '图表没有内容。' : 'The diagram is empty.');
      return cleanup;
    }
    if (source.length > maxChars) {
      fail(zh ? '图表过长，无法生成预览。' : 'The diagram is too long to preview.');
      return cleanup;
    }
    frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.title = zh ? 'Mermaid 图表' : 'Mermaid diagram';
    frame.tabIndex = 0;
    frame.style.cssText = 'display:block;width:100%;flex:1;min-height:0;border:0;visibility:hidden;background:transparent';
    window.addEventListener('message', receive);
    frame.addEventListener('load', () => {
      if (!active) return;
      frame.contentWindow?.postMessage({
        channel: 'code-canvas-diagram-v1', source, zh,
        dark: document.documentElement.dataset.theme === 'dark'
          || (document.documentElement.dataset.theme !== 'light'
            && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true)
      }, '*');
    }, {once: true});
    frame.src = frameUrl;
    timer = setTimeout(() => fail(zh ? 'Mermaid 图表渲染超时。' : 'Mermaid rendering timed out.'), 25_000);
    root.append(frame);
    return cleanup;
  }
  window.CodeCanvasDiagram = Object.freeze({mount});
})();
