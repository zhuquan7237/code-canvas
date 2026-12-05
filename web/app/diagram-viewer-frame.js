/* Trusted script for a network-disabled, opaque iframe. */
(() => {
  'use strict';
  const svgNs = 'http://www.w3.org/2000/svg';
  const XML = new XMLSerializer();
  const Parser = new DOMParser();
  const fragment = /^#[A-Za-z0-9][\w:.-]*$/;
  // The result is <img> data, not an active SVG document. Also strip active/foreign
  // nodes, event attributes, remote references, and unsafe stylesheet values.
  const elements = new Set(('svg a g defs marker clipPath mask line path polyline polygon rect circle ellipse text tspan textPath linearGradient radialGradient stop style title desc').split(' '));
  function cssSafe(css) {
    const s = css.replace(/\/\*[\s\S]*?\*\//g, '');
    if (/[\\@]|(?:(?:https?|ftp|file|blob|data|javascript):)|\/\/|(?:image|image-set)\s*\(/i.test(s)) return false;
    return !s.replace(/url\(\s*(['"]?)(#[A-Za-z0-9][\w:.-]*)\1\s*\)/gi, '').match(/\burl\s*\(/i);
  }
  // Keep only declarations that can style static SVG. Parsing a detached sheet
  // does not apply any rule, load imports, or attach user CSS to the document.
  // In particular, an unrelated animation/at-rule must not erase node colors.
  const svgCss = new Set(('fill fill-opacity fill-rule stroke stroke-opacity stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit opacity color color-interpolation color-interpolation-filters font font-size font-weight font-style font-family font-variant font-stretch text-anchor dominant-baseline alignment-baseline baseline-shift letter-spacing word-spacing white-space text-decoration paint-order stop-color stop-opacity marker-start marker-mid marker-end display visibility shape-rendering text-rendering').split(' '));
  function declarations(style) {
    const out = [];
    for (const name of Array.from(style)) {
      const value = style.getPropertyValue(name).trim();
      if (!(svgCss.has(name) || /^--mermaid-[\w-]+$/.test(name)) || !value || !cssSafe(value)) continue;
      out.push(name + ':' + value + (style.getPropertyPriority(name) ? ' !important' : ''));
    }
    return out.join(';');
  }
  function staticSheet(css) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    const out = [];
    for (const rule of sheet.cssRules) {
      if (rule.type !== CSSRule.STYLE_RULE || !cssSafe(rule.selectorText)) continue;
      const safe = declarations(rule.style);
      if (safe) out.push(rule.selectorText + '{' + safe + '}');
    }
    return out.join('\n');
  }
  function localSvg(text) {
    if (typeof text !== 'string' || text.length > 1_200_000 || /<!doctype|<!entity|<\?xml-stylesheet/i.test(text)) throw new Error();
    const doc = Parser.parseFromString(text, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.namespaceURI !== svgNs || svg.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) throw new Error();
    for (const el of [svg, ...svg.querySelectorAll('*')]) {
      if (el.namespaceURI !== svgNs || !elements.has(el.localName)) {
        el.remove();
        continue;
      }
      // No live link, even if it points inside the SVG.
      if (el.localName === 'a') {
        const group = doc.createElementNS(svgNs, 'g');
        group.append(...el.childNodes);
        el.replaceWith(group);
        continue;
      }
      if (el.localName === 'style') {
        const safe = staticSheet(el.textContent);
        if (safe) el.textContent = safe;
        else el.remove();
      }
      for (const a of Array.from(el.attributes)) {
        const key = a.localName.toLowerCase();
        if (key.startsWith('on') || key === 'src' || key === 'base' || key === 'tabindex'
            || (key === 'href' && !fragment.test(a.value))
            || ((key === 'style' || /url\s*\(/i.test(a.value)) && !cssSafe(a.value))) el.removeAttributeNode(a);
      }
    }
    const bounds = (svg.getAttribute('viewBox') || '').trim().split(/[ ,]+/).map(Number);
    if (bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] <= 0 || bounds[3] <= 0) throw new Error();
    // Responsive sizing is handled by the host image, not renderer-generated max-width.
    // The generated root font/theme rules are kept in sanitized style elements;
    // fixed width/height below replace only the generated root inline sizing.
    svg.removeAttribute('style');
    svg.setAttribute('width', String(Math.min(10000, bounds[2])));
    svg.setAttribute('height', String(Math.min(10000, bounds[3])));
    return XML.serializeToString(svg);
  }

  function renderableSource(raw) {
    // Mermaid directives and frontmatter are not supported. The stored source is unchanged.
    const clean = raw.replace(/^\uFEFF/, '').trim();
    if (!clean || clean.length > 64_000 || /^---\s*(?:\r?\n|$)/.test(clean) || /%%\s*\{/.test(clean)) throw new Error();
    return clean;
  }
  function reply(ok, code) { parent.postMessage({channel:'code-canvas-diagram-v1', ok, code}, '*'); }

  async function receive(event) {
    if (event.source !== parent || parent === window) return;
    const req = event.data;
    if (!req || req.channel !== 'code-canvas-diagram-v1' || typeof req.source !== 'string') return;
    window.removeEventListener('message', receive);
    if (!globalThis.mermaid) { reply(false, 'library'); return; }
    try {
      const source = renderableSource(req.source);
      mermaid.initialize({
        startOnLoad:false, securityLevel:'strict', suppressErrorRendering:true,
        maxTextSize:64_000, maxEdges:400,
        htmlLabels:false,
        theme:req.dark === true ? 'dark' : 'neutral',
        flowchart:{htmlLabels:false,useMaxWidth:false}, sequence:{useMaxWidth:false}
      });
      const rendered = await mermaid.render('code-canvas-mermaid', source);
      const svg = localSvg(rendered.svg);
      const image = document.getElementById('diagram');
      image.alt = req.zh === true ? 'Mermaid 图表' : 'Mermaid diagram';
      const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
      image.onload = () => { URL.revokeObjectURL(url); reply(true); };
      image.onerror = () => { URL.revokeObjectURL(url); reply(false, 'invalid'); };
      image.src = url;
    } catch { reply(false, 'invalid'); }
  }
  window.addEventListener('message', receive);
})();
