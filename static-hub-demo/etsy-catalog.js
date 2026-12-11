/* Etsy seller category tree for ChinaSupply Hub static build. */
(() => {
  const BRIEF_MAX = 220;
  const state = {
    ready: false,
    loading: false,
    error: "",
    meta: null,
    nodes: [],
    byId: new Map(),
    children: new Map(),
  };
  let loadPromise = null;

  function index(nodes) {
    state.byId = new Map();
    state.children = new Map();
    for (const node of nodes) {
      state.byId.set(node.id, node);
      const key = node.parent_id == null ? "root" : String(node.parent_id);
      const list = state.children.get(key) || [];
      list.push(node);
      state.children.set(key, list);
    }
  }

  function load() {
    if (state.ready) return Promise.resolve(state);
    if (loadPromise) return loadPromise;
    state.loading = true;
    loadPromise = (async () => {
      try {
        const res = await fetch("./data/etsy/seller-categories.v1.json", {
          cache: "force-cache",
        });
        if (!res.ok) throw new Error(`类目数据加载失败 (${res.status})`);
        const data = await res.json();
        state.meta = data.meta || {};
        state.nodes = data.nodes || [];
        index(state.nodes);
        state.ready = true;
        state.error = "";
      } catch (err) {
        state.error = err && err.message ? err.message : "类目数据加载失败";
        loadPromise = null;
      } finally {
        state.loading = false;
      }
      return state;
    })();
    return loadPromise;
  }

  function childrenOf(parentId) {
    const key = parentId == null ? "root" : String(parentId);
    return state.children.get(key) || [];
  }

  function get(id) {
    return state.byId.get(id);
  }

  function labelZh(node) {
    const raw = String(node.name_zh || "").trim();
    if (!raw || raw.startsWith("待核实") || /待核实：/.test(raw)) {
      return node.name_en;
    }
    return raw.replace(/（部分待核实）/g, "").replace(/（待核实）/g, "").trim();
  }

  function search(query, limit = 80, leavesOnly = false) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const out = [];
    for (const node of state.nodes) {
      if (leavesOnly && !node.is_leaf) continue;
      const path = (node.path_en || []).join(" > ").toLowerCase();
      const zh = String(node.name_zh || "").toLowerCase();
      if (
        node.name_en.toLowerCase().includes(q) ||
        zh.includes(q) ||
        path.includes(q)
      ) {
        out.push(node);
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  function suitability(node) {
    switch (node.suitability) {
      case "digital_non_physical":
        return { text: "非实物", warn: true };
      case "vintage_review":
        return { text: "Vintage核实", warn: true };
      case "restricted_dev":
        return { text: "暂不开发", warn: true };
      default:
        return { text: "可采购筛选", warn: false };
    }
  }

  function briefFor(node) {
    if (!node) return null;
    const suit = suitability(node);
    if (node.suitability === "digital_non_physical") {
      const text = `该类目偏非实物，不建议 1688 实物采购。路径：${(node.path_en || []).join(" › ")}`;
      return { blocked: true, text, char_count: text.length };
    }
    if (node.suitability === "restricted_dev") {
      const text = `该类目暂不开发。路径：${(node.path_en || []).join(" › ")}`;
      return { blocked: true, text, char_count: text.length };
    }

    const zhPath = (node.path_ids || [])
      .map((id) => {
        const n = get(id);
        return n ? labelZh(n) : "";
      })
      .filter(Boolean);
    const leafZh = zhPath[zhPath.length - 1] || labelZh(node);
    const leafEn = node.name_en;
    const parts = [
      leafZh,
      leafEn,
      "实物成品",
      "可代发",
      "批发价",
      "图片清晰",
    ];
    let text = parts.join(" ");
    if (text.length > BRIEF_MAX) text = `${text.slice(0, BRIEF_MAX - 1)}…`;
    return {
      blocked: false,
      text,
      char_count: text.length,
      path_zh: zhPath.join(" › "),
      path_en: (node.path_en || []).join(" › "),
      suitability: suit,
    };
  }

  function topLevels() {
    return childrenOf(null);
  }

  window.EtsyCatalog = {
    BRIEF_MAX,
    load,
    get state() {
      return state;
    },
    childrenOf,
    get,
    search,
    suitability,
    briefFor,
    topLevels,
    labelZh,
  };
})();
