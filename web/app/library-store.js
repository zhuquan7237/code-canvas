'use strict';

(() => {
  const LEGACY_KEY = 'code-canvas-web:library:v1';
  const META_ID = 'library';
  const BACKUP_ID = 'original-localstorage';
  const STORES = ['documents', 'metadata'];

  function libraryError(name, message, ids) {
    const error = new Error(message);
    error.name = name;
    if (ids?.length) error.ids = ids;
    return error;
  }

  function browserStorage() {
    try { return globalThis.localStorage; } catch { return null; }
  }

  function openDatabase(factory, name) {
    return new Promise((resolve, reject) => {
      if (!factory) throw libraryError('LibraryUnavailableError', 'IndexedDB is not available.');
      const request = factory.open(name, 1);
      let cancelled = false;
      request.onupgradeneeded = () => {
        if (cancelled) { request.transaction.abort(); return; }
        request.result.createObjectStore('documents', { keyPath: 'id' });
        request.result.createObjectStore('metadata');
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        cancelled = true;
        reject(libraryError('LibraryBlockedError', 'Close other Code Canvas tabs and try again.'));
      };
      request.onsuccess = () => {
        const db = request.result;
        if (cancelled) { db.close(); return; }
        db.onversionchange = () => db.close();
        resolve(db);
      };
    });
  }

  // The transaction is kept active only with IDB requests, not awaits inside event handlers.
  // A request's success is not a saved document: only the transaction completion is.
  function transaction(db, mode, operation) {
    return new Promise((resolve, reject) => {
      let tx;
      if (mode === 'readwrite') {
        try { tx = db.transaction(STORES, mode, { durability: 'strict' }); }
        catch (error) {
          if (!(error instanceof TypeError)) throw error;
          tx = db.transaction(STORES, mode);
        }
      } else tx = db.transaction(STORES, mode);
      let result;
      let failure;
      const run = callback => {
        try { callback(); }
        catch (error) { failure = error; tx.abort(); }
      };
      const read = (request, callback) => {
        request.onsuccess = () => run(() => callback(request.result));
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure || tx.error || libraryError('LibraryAbortError', 'The work library write was cancelled.'));
      run(() => operation(tx.objectStore('documents'), tx.objectStore('metadata'), read, value => { result = value; }));
    });
  }

  const isBlob = value => typeof Blob === 'function' && value instanceof Blob;

  // Capture mutable application state before writing. Blobs are immutable; sharing their
  // reference avoids reading/duplicating all binary bytes on every text edit in the library.
  function capture(data) {
    if (!Array.isArray(data?.docs)) throw new TypeError('A library snapshot must contain a docs array.');
    const docs = new Map();
    for (const doc of data.docs) {
      if (!doc || typeof doc.id !== 'string' || typeof doc.name !== 'string'
          || typeof doc.format !== 'string' || !doc.format
          || (typeof doc.source !== 'string' && !(doc.source == null && isBlob(doc.blob)))
          || (doc.blob != null && !isBlob(doc.blob))
          || docs.has(doc.id)) {
        throw new TypeError('Invalid or duplicate work library document.');
      }
      const fields = Object.entries(doc).filter(([, value]) => value !== undefined);
      if (fields.some(([, value]) => value !== null && !['string', 'number', 'boolean'].includes(typeof value) && !isBlob(value))) {
        throw new TypeError('Work library fields must be scalar values or Blobs.');
      }
      const copy = Object.fromEntries(fields);
      if (copy.source == null) copy.source = '';
      docs.set(copy.id, copy);
    }
    return { docs, current: docs.has(data.current) ? data.current : null };
  }

  function sameDocument(a, b) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length
      && keys.every(key => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
  }

  function migrationSnapshot(raw) {
    if (raw == null) return { docs: new Map(), current: null };
    try {
      const data = JSON.parse(raw);
      if (!Array.isArray(data?.docs)) throw new TypeError('Missing documents.');
      // Built-in demos were never user documents. Preserve all actual documents and their
      // original order, filenames, formats, line endings and selection without truncation.
      return capture({ docs: data.docs.filter(doc => doc?.sample !== true), current: data.current });
    } catch {
      throw libraryError('LibraryMigrationError', 'The old work library could not be read. Its original backup has not been changed.');
    }
  }

  async function migrate(db, storage, key) {
    const marker = key + ':indexeddb-migrated';
    await transaction(db, 'readwrite', (documents, metadata, read) => {
      read(metadata.get(META_ID), existing => {
        if (existing) return;
        let raw;
        try {
          if (storage?.getItem(marker) === '1') {
            throw libraryError('LibraryRecoveryError', 'The newer work library is missing. Its old backup was not imported automatically.');
          }
          raw = storage?.getItem(key);
        } catch (error) {
          if (error.name === 'LibraryRecoveryError') throw error;
          throw libraryError('LibraryMigrationError', 'The old work library could not be accessed.');
        }
        // If the browser prevents access to localStorage, do not mark the migration
        // finished: it might be possible to recover the original on a later visit.
        if (!storage) throw libraryError('LibraryMigrationError', 'The old work library could not be accessed.');
        const snapshot = migrationSnapshot(raw);
        let revision = 0;
        for (const doc of snapshot.docs.values()) {
          documents.add({ id: doc.id, revision: ++revision, doc });
        }
        // Keep the exact pre-upgrade bytes even if an older open tab later writes to localStorage.
        if (raw != null) metadata.add(raw, BACKUP_ID);
        metadata.add({ revision, order: [...snapshot.docs.keys()], current: snapshot.current }, META_ID);
      });
    });
    // The original key remains unmodified as a backup. This small marker protects
    // against reimporting a stale snapshot if only IndexedDB is later cleared.
    try { storage?.setItem(marker, '1'); } catch { /* IDB's atomic marker still guards migration. */ }
  }

  function readLibrary(db) {
    return transaction(db, 'readonly', (documents, metadata, read, finish) => {
      read(metadata.get(META_ID), meta => {
        if (!meta) throw libraryError('LibraryRecoveryError', 'The work library index is missing.');
        const ordered = new Map();
        if (!meta.order.length) { finish({ docs: ordered, current: null }); return; }
        let pending = meta.order.length;
        for (const id of meta.order) {
          // Register in index order (keys need not sort by creation time).
          ordered.set(id, null);
          read(documents.get(id), record => {
            if (!record?.doc) throw libraryError('LibraryRecoveryError', 'A saved document is missing.', [id]);
            ordered.set(id, record);
            if (--pending === 0) finish({ docs: ordered, current: ordered.has(meta.current) ? meta.current : null });
          });
        }
      });
    });
  }

  function applySnapshot(db, baseline, snapshot) {
    const writes = [];
    const removals = [];
    for (const [id, doc] of snapshot.docs) {
      const before = baseline.docs.get(id);
      if (!before || !sameDocument(doc, before.doc)) writes.push({ id, doc, before });
    }
    for (const [id, before] of baseline.docs) {
      if (!snapshot.docs.has(id)) removals.push({ id, before });
    }
    const changedCurrent = baseline.current !== snapshot.current;
    if (!changedCurrent && !writes.length && !removals.length) return Promise.resolve(baseline);

    return transaction(db, 'readwrite', (documents, metadata, read, finish) => {
      read(metadata.get(META_ID), meta => {
        if (!meta) throw libraryError('LibraryRecoveryError', 'The work library index is missing.');
        const changes = [...writes, ...removals];
        const conflicts = [];
        function commit() {
          if (conflicts.length) {
            throw libraryError('LibraryConflictError', 'These works changed in another tab. Export your edits or reopen the library before trying again.', conflicts);
          }
          const versions = new Map(baseline.docs);
          let revision = meta.revision;
          for (const { id, doc } of writes) {
            const record = { id, doc, revision: ++revision };
            documents.put(record);
            versions.set(id, record);
          }
          const deleted = new Set();
          for (const { id } of removals) {
            // A tombstone is deliberately not a document. It prevents an old or
            // queued view from creating a work again under the same identifier.
            documents.put({ id, revision: ++revision, deleted: true });
            versions.delete(id);
            deleted.add(id);
          }
          const order = [
            ...writes.filter(write => !write.before).map(write => write.id),
            ...meta.order.filter(id => !deleted.has(id))
          ];
          const nextCurrent = changedCurrent ? snapshot.current : meta.current;
          metadata.put({ revision, order, current: order.includes(nextCurrent) ? nextCurrent : null }, META_ID);
          finish({ docs: versions, current: snapshot.current });
        }
        if (!changes.length) { commit(); return; }
        let pending = changes.length;
        for (const { id, before } of changes) {
          read(documents.get(id), record => {
            if (before ? record?.revision !== before.revision || record.deleted : record !== undefined) conflicts.push(id);
            if (--pending === 0) commit();
          });
        }
      });
    });
  }

  async function open({
    key = LEGACY_KEY,
    name = key + ':idb',
    indexedDB = globalThis.indexedDB,
    storage = browserStorage()
  } = {}) {
    const db = await openDatabase(indexedDB, name);
    try { await migrate(db, storage, key); }
    catch (error) { db.close(); throw error; }
    let baseline;
    let busy = false;
    let closed = false;
    let closePromise;
    let finishClose;
    const tasks = [];
    function pump() {
      if (busy) return;
      const item = tasks.shift();
      if (!item) {
        if (closed) { db.close(); finishClose(); }
        return;
      }
      busy = true;
      // Start while idle in this task, including for a best-effort last edit on
      // visibility/pagehide. Browsers may still terminate uncommitted work.
      item.task().then(item.resolve, item.reject).finally(() => {
        busy = false;
        pump();
      });
    }
    const enqueue = task => {
      if (closed) return Promise.reject(libraryError('LibraryUnavailableError', 'The work library has closed.'));
      return new Promise((resolve, reject) => {
        tasks.push({ task, resolve, reject });
        pump();
      });
    };
    return Object.freeze({
      load() {
        return enqueue(async () => {
          baseline = await readLibrary(db);
          return {
            docs: [...baseline.docs.values()].map(record => ({ ...record.doc })),
            current: baseline.current
          };
        });
      },
      save(state) {
        let snapshot;
        try { snapshot = capture(state); } catch (error) { return Promise.reject(error); }
        return enqueue(async () => {
          if (!baseline) throw libraryError('LibraryNotLoadedError', 'Load the work library before saving.');
          baseline = await applySnapshot(db, baseline, snapshot);
        });
      },
      readLegacyBackup() {
        return enqueue(() => transaction(db, 'readonly', (_documents, metadata, read, finish) => {
          read(metadata.get(BACKUP_ID), raw => finish(raw ?? null));
        }));
      },
      close() {
        if (!closePromise) {
          closed = true;
          closePromise = new Promise(resolve => { finishClose = resolve; });
          pump();
        }
        return closePromise;
      }
    });
  }

  globalThis.CanvasLibrary = Object.freeze({ open });
})();
