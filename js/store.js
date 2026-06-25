/*
 * store.js — persistence + catalog logic for Spark Estimator
 *
 * - Projects, active id, and the global catalog (price overrides / custom / deleted items)
 *   live in localStorage.
 * - Photo blobs live in IndexedDB (downscaled JPEG data URLs) so they never blow the
 *   small localStorage quota. Only light photo metadata is kept on the project.
 */
(function () {
  const KEYS = {
    projects: 'spark.projects.v1',
    active: 'spark.active.v1',
    catalog: 'spark.catalog.v1',
  };

  const { DEFAULT_ITEMS, ROOM_TYPES } = window.SparkData;
  const BASE = Object.fromEntries(DEFAULT_ITEMS.map((i) => [i.id, i]));

  // ---------- low-level json ----------
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('localStorage write failed', e);
      return false;
    }
  }

  // ---------- catalog (global pricing + custom/deleted) ----------
  function loadCatalog() {
    return read(KEYS.catalog, { overrides: {}, custom: {}, deleted: [] });
  }
  function saveCatalog(c) {
    write(KEYS.catalog, c);
  }

  const Catalog = {
    raw: loadCatalog(),
    reload() {
      this.raw = loadCatalog();
    },
    /** Effective definition for an item id (global price applied), or null if deleted/unknown. */
    get(id) {
      const c = this.raw;
      if (c.deleted.includes(id)) return null;
      const base = BASE[id] || c.custom[id];
      if (!base) return null;
      const cost = c.overrides[id] != null ? c.overrides[id] : base.cost;
      return { ...base, id, cost, custom: !!c.custom[id] };
    },
    /** Item defs for a given room template group (defaults minus deleted, plus custom). */
    groupItems(roomType, groupKey) {
      const tmpl = (ROOM_TYPES[roomType]?.groups || []).find((g) => g.key === groupKey);
      const out = [];
      if (tmpl) {
        for (const id of tmpl.items) {
          const def = this.get(id);
          if (def) out.push(def);
        }
      }
      for (const id of Object.keys(this.raw.custom)) {
        const cu = this.raw.custom[id];
        if (cu.roomType === roomType && cu.groupKey === groupKey && !this.raw.deleted.includes(id)) {
          const def = this.get(id);
          if (def) out.push(def);
        }
      }
      return out;
    },
    setCost(id, cost) {
      if (this.raw.custom[id]) this.raw.custom[id].cost = cost;
      else this.raw.overrides[id] = cost;
      saveCatalog(this.raw);
    },
    resetCost(id) {
      delete this.raw.overrides[id];
      saveCatalog(this.raw);
    },
    addItem(roomType, groupKey, { name, cost, unit }) {
      const id = 'cust-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this.raw.custom[id] = { id, name, cost: Number(cost) || 0, unit: unit || 'ea.', roomType, groupKey };
      saveCatalog(this.raw);
      return id;
    },
    deleteItem(id) {
      if (this.raw.custom[id]) delete this.raw.custom[id];
      else if (!this.raw.deleted.includes(id)) this.raw.deleted.push(id);
      delete this.raw.overrides[id];
      saveCatalog(this.raw);
    },
    isOverridden(id) {
      return this.raw.overrides[id] != null;
    },
    overrideCount() {
      return Object.keys(this.raw.overrides).length;
    },
    /** Every effective item, for the global pricing editor. */
    allEffective() {
      const ids = new Set([...Object.keys(BASE), ...Object.keys(this.raw.custom)]);
      const out = [];
      ids.forEach((id) => {
        const def = this.get(id);
        if (def) out.push(def);
      });
      return out;
    },
    resetAll() {
      this.raw = { overrides: {}, custom: {}, deleted: [] };
      saveCatalog(this.raw);
    },
    /** Replace the entire catalog state (used by backup restore). */
    import(raw) {
      this.raw = {
        overrides: (raw && raw.overrides) || {},
        custom: (raw && raw.custom) || {},
        deleted: (raw && Array.isArray(raw.deleted)) ? raw.deleted : [],
      };
      saveCatalog(this.raw);
    },
  };

  // ---------- projects ----------
  const Projects = {
    all() {
      return read(KEYS.projects, []);
    },
    saveAll(list) {
      return write(KEYS.projects, list);
    },
    get(id) {
      return this.all().find((p) => p.id === id) || null;
    },
    upsert(project) {
      const list = this.all();
      const idx = list.findIndex((p) => p.id === project.id);
      project.updatedAt = Date.now();
      if (idx >= 0) list[idx] = project;
      else list.unshift(project);
      this.saveAll(list);
    },
    remove(id) {
      this.saveAll(this.all().filter((p) => p.id !== id));
    },
    getActiveId() {
      return read(KEYS.active, null);
    },
    setActiveId(id) {
      write(KEYS.active, id);
    },
  };

  function newProject(name) {
    const rooms = window.SparkData.DEFAULT_ROOMS.map((type, i) => makeRoom(type, instanceLabel(type, [], i)));
    return {
      id: 'proj-' + Date.now().toString(36),
      name: name || 'New Estimate',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      rooms,
      sel: {},
      noAction: {},
      deal: { purchase: '', arv: '', holding: '', other: '' },
      photos: [],
    };
  }

  function makeRoom(type, label) {
    return { instanceId: 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, label };
  }

  // Label like "Bathroom 1" for multi rooms; plain label for singletons.
  function instanceLabel(type, existingRooms) {
    const def = ROOM_TYPES[type];
    if (!def.multi) return def.label;
    const n = existingRooms.filter((r) => r.type === type).length + 1;
    return `${def.label} ${n}`;
  }

  // ---------- IndexedDB photo store ----------
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('sparkPhotos', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('photos')) {
          const os = db.createObjectStore('photos', { keyPath: 'id' });
          os.createIndex('projectId', 'projectId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  const Photos = {
    async put(record) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async get(id) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readonly');
        const r = tx.objectStore('photos').get(id);
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    },
    async byProject(projectId) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readonly');
        const idx = tx.objectStore('photos').index('projectId');
        const r = idx.getAll(projectId);
        r.onsuccess = () => resolve(r.result || []);
        r.onerror = () => reject(r.error);
      });
    },
    async remove(id) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async removeByProject(projectId) {
      const list = await this.byProject(projectId);
      await Promise.all(list.map((p) => this.remove(p.id)));
    },
    async all() {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readonly');
        const r = tx.objectStore('photos').getAll();
        r.onsuccess = () => resolve(r.result || []);
        r.onerror = () => reject(r.error);
      });
    },
    async clear() {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
  };

  window.SparkStore = { Catalog, Projects, Photos, newProject, makeRoom, instanceLabel, KEYS };
})();
