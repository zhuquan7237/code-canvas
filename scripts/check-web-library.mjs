// Real Chromium (Playwright): node scripts/check-web-library.mjs
// Optional environment: CANVAS_PLAYWRIGHT, CANVAS_CHROMIUM_PATH, CANVAS_CHROMIUM_PACKAGE.
// Dependency-light Node fallback: CANVAS_FAKE_IDB=/path/to/fake-indexeddb node scripts/check-web-library.mjs
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const code = await readFile(new URL('../web/app/library-store.js', import.meta.url), 'utf8');

async function checkLibrary() {
  const passed = [];
  const equal = (actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error('Unexpected result: ' + JSON.stringify(actual) + ', expected ' + JSON.stringify(expected));
    }
  };
  const rejected = async (operation, name, ids) => {
    try { await operation; }
    catch (error) {
      equal(error.name, name);
      if (ids) equal(error.ids, ids);
      return;
    }
    throw new Error('Expected ' + name);
  };
  const key = 'code-canvas-web:library:v1';
  const doc = (id, overrides) => ({ id, name: id+'.html', format: 'html', source: 'original '+id, ...overrides });
  const caseKey = name => key + ':' + name;
  const boot = async (name, options) => {
    const library = await CanvasLibrary.open(options || { key: caseKey(name) });
    return [library, await library.load()];
  };
  const one = doc('stored-1', { name: ' 原文件⎮.svg ', format: 'svg', source: '\uFEFF<svg>鹈鹕\r\n</svg>\n' });
  const two = doc('stored-2', { name: '段落.txt', format: 'text', source: 'text\rline  \r\n' });
  const binary = new Blob([new Uint8Array([0, 255, 19, 128])], { type: 'image/png' });

  // The deployed key and schema, order, selected work, exact bytes and legacy sample removal.
  const raw = JSON.stringify({ docs: [two, one, { ...doc('demo'), sample: true }], current: one.id }, null, 2);
  localStorage.setItem(key, raw);
  const [primary, initial] = await boot('', { key });
  equal(initial, { docs: [two, one], current: one.id });
  equal(localStorage.getItem(key), raw);
  equal(await primary.readLegacyBackup(), raw);
  passed.push('exact v1 migration, excluding built-in samples');

  // Asynchronous source changes are captured at invocation, not later by reference.
  const binaryDoc = { id: 'binary', name: 'asset.png', format: 'image', blob: binary, modifiedAt: 7, mime: 'image/png' };
  const mutable = { docs: [binaryDoc, ...initial.docs], current: binaryDoc.id };
  const firstSource = mutable.docs[1].source = 'first';
  const first = primary.save(mutable);
  mutable.docs[1].source = 'second';
  const second = primary.save(mutable);
  // No third save for this mutation.
  mutable.docs[1].source = 'unsaved';
  await Promise.all([first, second]);
  await primary.close();
  const [reopened, result] = await boot('', { key });
  equal(result.docs.map(d => d.id), ['binary', two.id, one.id]);
  equal(result.docs[1].source, 'second');
  equal(firstSource, 'first');
  equal(result.current, 'binary');
  equal(result.docs[0].source, '');
  equal(result.docs[0].modifiedAt, 7);
  equal(result.docs[0].mime, 'image/png');
  equal(result.docs[0].blob.type, 'image/png');
  equal([...new Uint8Array(await result.docs[0].blob.arrayBuffer())], [0, 255, 19, 128]);
  passed.push('queued saves, captured text, native Blob and metadata survive reopening');

  // Older tabs never drive an automatic re-import; the archived original also survives.
  const newerV1 = JSON.stringify({ docs: [two, one, doc('late-old-tab')], current: one.id });
  localStorage.setItem(key, newerV1);
  await reopened.save({ docs: [result.docs[0], result.docs[1]], current: null });
  await reopened.close();
  const [afterDelete, deleted] = await boot('', { key });
  equal(deleted.docs.map(d => d.id), ['binary', two.id]);
  equal(deleted.current, null);
  equal(localStorage.getItem(key), newerV1);
  equal(await afterDelete.readLegacyBackup(), raw);
  await rejected(afterDelete.save({ docs: [one, ...deleted.docs], current: one.id }), 'LibraryConflictError', [one.id]);
  await afterDelete.close();
  passed.push('no old-tab reimport or reuse of deleted works; original backup unchanged');

  // When the metadata and documents are cleared selectively, the independent marker
  // prevents resurrecting older deleted works from the intentionally retained backup.
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(key + ':idb');
    request.onerror = () => reject(request.error);
    request.onsuccess = resolve;
  });
  await rejected(CanvasLibrary.open({ key }), 'LibraryRecoveryError');
  equal(localStorage.getItem(key), newerV1);
  passed.push('missing newer database never silently reimports a stale legacy snapshot');

  const concurrentKey = caseKey('concurrent');
  localStorage.setItem(concurrentKey, JSON.stringify({ docs: [doc('stable'), doc('deleted')], current: 'stable' }));
  const [[a, aState], [b, bState]] = await Promise.all([boot('concurrent'), boot('concurrent')]);
  equal(aState, bState);
  aState.docs[0].source = 'first tab';
  bState.docs.unshift(doc('other-tab'));
  await Promise.all([a.save(aState), b.save(bState)]);
  const [fresh, both] = await boot('concurrent');
  equal(both.docs.map(d => d.id), ['other-tab', 'stable', 'deleted']);
  equal(both.docs.find(d => d.id === 'stable').source, 'first tab');
  passed.push('simultaneous migration and disjoint document updates merge safely');

  // Fresh removes a document while B still sees it. An unrelated B edit must work,
  // but changing the stale document must not resurrect it or partially save the batch.
  await fresh.save({ docs: both.docs.filter(d => d.id !== 'deleted'), current: 'stable' });
  bState.docs[0].source = 'second tab continues';
  await b.save(bState);
  bState.docs.find(d => d.id === 'deleted').source = 'stale edit';
  bState.docs.unshift(doc('not-partially-saved'));
  await rejected(b.save(bState), 'LibraryConflictError', ['deleted']);
  const afterStale = await fresh.load();
  equal(afterStale.docs.map(d => d.id), ['other-tab', 'stable']);
  equal(afterStale.docs[0].source, 'second tab continues');
  await Promise.all([a.close(), b.close(), fresh.close()]);
  passed.push('stale tab cannot resurrect deleted works or partially commit atomic batch');

  const [[c, cState], [d, dState]] = await Promise.all([boot('concurrent'), boot('concurrent')]);
  cState.docs[0].name = 'c';
  dState.docs[0].name = 'd';
  const outcomes = await Promise.allSettled([c.save(cState), d.save(dState)]);
  equal(outcomes.filter(o => o.status === 'fulfilled').length, 1);
  equal(outcomes.find(o => o.status === 'rejected').reason.name, 'LibraryConflictError');
  equal((await c.load()).docs[0].name, outcomes[0].status === 'fulfilled' ? 'c' : 'd');
  await Promise.all([c.close(), d.close()]);
  passed.push('same-work concurrent edit rejects instead of silently overwriting');

  const corruptKey = caseKey('corrupt');
  localStorage.setItem(corruptKey, '{"docs":{"lost?":true}}');
  await rejected(CanvasLibrary.open({ key: corruptKey }), 'LibraryMigrationError');
  equal(localStorage.getItem(corruptKey), '{"docs":{"lost?":true}}');
  equal(localStorage.getItem(corruptKey + ':indexeddb-migrated'), null);
  localStorage.setItem(corruptKey, JSON.stringify({ docs: [one], current: one.id }));
  const unready = await CanvasLibrary.open({ key: corruptKey });
  await rejected(unready.save({ docs: [], current: null }), 'LibraryNotLoadedError');
  equal((await unready.load()).docs, [one]);
  await rejected(unready.save({ docs: [one, one], current: null }), 'TypeError');
  await rejected(unready.save({ docs: [{ ...one, blob: 'not-a-blob' }], current: null }), 'TypeError');
  equal((await unready.load()).docs, [one]);
  await unready.close();
  passed.push('malformed source stays intact, later retry succeeds, invalid snapshots do not save');
  return passed;
}

if (process.env.CANVAS_FAKE_IDB) {
  globalThis.indexedDB = require(process.env.CANVAS_FAKE_IDB).indexedDB;
  const memory = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, String(value))
    }
  });
  (0, eval)(code);
  for (const result of await checkLibrary()) console.log('PASS (simulated IndexedDB): '+result);
} else {
  const { chromium } = require(process.env.CANVAS_PLAYWRIGHT || 'playwright');
  const bundled = process.env.CANVAS_CHROMIUM_PACKAGE ? require(process.env.CANVAS_CHROMIUM_PACKAGE) : null;
  const executablePath = bundled ? await bundled.executablePath() : process.env.CANVAS_CHROMIUM_PATH;
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><title>Code Canvas storage checks</title>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath, args: bundled?.args });
    const context = await browser.newContext();
    const origin = 'http://127.0.0.1:' + server.address().port;
    const firstTab = await context.newPage();
    await firstTab.goto(origin);
    await firstTab.addScriptTag({ content: code });
    for (const result of await firstTab.evaluate(checkLibrary)) console.log('PASS (Chromium IndexedDB): '+result);

    const secondTab = await context.newPage();
    await secondTab.goto(origin);
    await secondTab.addScriptTag({ content: code });
    for (const tab of [firstTab, secondTab]) {
      await tab.evaluate(async () => {
        globalThis.library = await CanvasLibrary.open({ key: 'two-tabs' });
        globalThis.libraryState = await library.load();
      });
    }
    await Promise.all([firstTab, secondTab].map((tab, i) => tab.evaluate(async n => {
      libraryState.docs.unshift({ id: String(n), name: n+'.html', format: 'html', source: String(n) });
      await library.save(libraryState);
    }, i)));
    const durable = await firstTab.evaluate(async () => (await library.load()).docs.map(d => d.id).sort().join());
    if (durable !== '0,1') throw new Error('One tab lost its write: ' + durable);
    console.log('PASS (Chromium IndexedDB): real same-origin tabs retain independent writes');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
