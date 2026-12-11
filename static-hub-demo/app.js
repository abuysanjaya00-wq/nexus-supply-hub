(() => {
  const KEY = "csh-static-portfolio-demo-v1";
  const TARGET = 100;

  const PAGES = [
    { id: "overview", label: "多店铺总览" },
    { id: "classify", label: "产品分类池" },
    { id: "markets", label: "细分市场分析" },
    { id: "stores", label: "店铺规划" },
    { id: "assign", label: "产品唯一分配" },
    { id: "media", label: "产品图片素材中心" },
    { id: "brand", label: "品牌视觉工作室" },
  ];

  const META = {
    overview: {
      title: "多店铺总览",
      lede: "汇总分类、归属与图片素材完整度。默认每店目标约 100 Listing。",
    },
    classify: {
      title: "产品分类池",
      lede: "原始导入字段与分类结果分开。本试用版仅人工编辑，不宣称 AI 自动识别。",
    },
    markets: {
      title: "细分市场分析",
      lede: "人工维护候选市场。店铺数量不预写死。",
    },
    stores: {
      title: "店铺规划",
      lede: "独立 Store_ID 与 Section。Logo/Banner 仅人工登记；生成服务未连接。",
    },
    assign: {
      title: "产品唯一分配",
      lede: "一个 Product_ID 只能有一个正式 Assigned_Store_ID。二次分配将被拒绝。",
    },
    media: {
      title: "产品图片素材中心",
      lede: "素材元数据关联 Product_ID。未授权不得标为可提供给卖家。本试用不存图片文件。",
    },
    brand: {
      title: "品牌视觉工作室",
      lede: "每店独立品牌资料。生成服务未连接，仅支持人工编辑与预览占位。",
    },
  };

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function emptyState() {
    return {
      products: [],
      markets: [],
      stores: [],
      events: [],
      assets: [],
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return emptyState();
      const parsed = JSON.parse(raw);
      return { ...emptyState(), ...parsed };
    } catch {
      return emptyState();
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.hidden = false;
    el.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function seedTest() {
    const now = new Date().toISOString();
    const p1 = "TEST-prd-sign-01";
    const p2 = "TEST-prd-sign-02";
    const p3 = "TEST-prd-key-01";
    const storeA = "TEST-store-signs";
    const storeB = "TEST-store-keys";
    const market = "TEST-market-home-signs";

    state = {
      products: [
        {
          id: p1,
          name: "TEST 木质门牌 Laser Sign",
          source_raw: {
            title: "TEST 木质门牌 Laser Sign",
            offer_id: "TEST-OFFER-1001",
            price: "18",
            dropship_price: "12",
            sales: "200",
            source_category: "家居/墙饰",
            tags: "laser,wood,sign",
          },
          classification: {
            l1: "Home & Living",
            l2: "Home Decor",
            l3: "Wall Decor",
            use_case: "door sign",
            material: "",
            craft: "",
            review_status: "待审核",
            rationale: "人工草稿；材料未核实",
            engine: "manual",
          },
          assigned_store_id: null,
          assignment_status: "unassigned",
        },
        {
          id: p2,
          name: "TEST 家庭姓名牌 Family Name Sign",
          source_raw: {
            title: "TEST 家庭姓名牌",
            offer_id: "TEST-OFFER-1002",
            dropship_price: "15",
            sales: "80",
            source_category: "家居/墙饰",
            tags: "family,name",
          },
          classification: {
            l1: "Home & Living",
            l2: "Home Decor",
            l3: "Wall Decor",
            use_case: "family name sign",
            material: "",
            craft: "",
            review_status: "已确认",
            rationale: "人工确认类目",
            engine: "manual",
          },
          assigned_store_id: null,
          assignment_status: "unassigned",
        },
        {
          id: p3,
          name: "TEST 树脂钥匙扣",
          source_raw: {
            title: "TEST 树脂钥匙扣",
            offer_id: "TEST-OFFER-2001",
            dropship_price: "1.5",
            sales: "500",
            source_category: "饰品/钥匙扣",
            tags: "resin,keychain",
          },
          classification: {
            l1: "Accessories",
            l2: "Keychains",
            l3: "Keychains",
            use_case: "keychain",
            material: "",
            craft: "",
            review_status: "未分类",
            rationale: "",
            engine: "manual",
          },
          assigned_store_id: null,
          assignment_status: "unassigned",
        },
      ],
      markets: [
        {
          market_id: market,
          name: "TEST Personalized Home Signs",
          positioning: "个性化家居门牌/姓名牌",
          audience: "北美家居礼品买家",
          l3: "Wall Decor",
          product_ids: [p1, p2],
          review_status: "待审核",
        },
      ],
      stores: [
        {
          store_id: storeA,
          name_en: "TEST Rustic Name Signs Co.",
          name_zh: "TEST 姓名门牌店",
          market_label: "TEST Personalized Home Signs",
          target_listings: TARGET,
          sections: ["Wooden House Signs", "Family Name Signs", "Custom Wall Signs"],
          status: "规划中",
          brand_color: "#0f6b5c",
          font_style: "serif",
          about_en: "TEST store about — not a live Etsy shop.",
          brand_story: "TEST brand story.",
          logo_note: "未上传 · 生成服务未连接",
          banner_note: "未上传 · 生成服务未连接",
        },
        {
          store_id: storeB,
          name_en: "TEST Resin Key Charm Shop",
          name_zh: "TEST 钥匙扣店",
          market_label: "Keychains",
          target_listings: TARGET,
          sections: ["Resin Keychains"],
          status: "候选",
          brand_color: "#4A5568",
          font_style: "sans",
          about_en: "TEST keychain shop about.",
          brand_story: "",
          logo_note: "未上传 · 生成服务未连接",
          banner_note: "未上传 · 生成服务未连接",
        },
      ],
      events: [],
      assets: [
        {
          asset_id: "TEST-asset-main-01",
          product_id: p1,
          filename: "sign-main.jpg",
          category: "Main Image",
          license_status: "未核实",
          status: "可内部参考",
          allow_reseller: false,
          is_real_photo: false,
          is_ai_assisted: false,
          width: 1200,
          height: 1200,
          format: "jpg",
        },
        {
          asset_id: "TEST-asset-real-02",
          product_id: p2,
          filename: "family-real.jpg",
          category: "Real Product",
          license_status: "已授权",
          status: "可提供给合作卖家",
          allow_reseller: true,
          is_real_photo: true,
          is_ai_assisted: false,
          width: 2000,
          height: 2000,
          format: "jpg",
        },
      ],
      _seeded_at: now,
    };
    save(state);
    toast("已载入 TEST 框架数据");
    render();
  }

  function clearTest() {
    state = emptyState();
    save(state);
    toast("已清除本机试用数据");
    render();
  }

  function assignedOf(p) {
    return p.assignment_status === "assigned" ? p.assigned_store_id : null;
  }

  function storeCount(storeId) {
    return state.products.filter((p) => assignedOf(p) === storeId).length;
  }

  function canAssign(product, storeId) {
    const cur = assignedOf(product);
    if (!cur) return { ok: true };
    if (cur === storeId) return { ok: false, error: "已归属该店铺" };
    return {
      ok: false,
      error: `产品已正式归属 ${cur}，禁止分配给另一家。请先转移。`,
    };
  }

  function assign(productId, storeId) {
    const p = state.products.find((x) => x.id === productId);
    const store = state.stores.find((s) => s.store_id === storeId);
    if (!p || !store) return toast("产品或店铺不存在");
    const check = canAssign(p, storeId);
    if (!check.ok) return toast("拒绝：" + check.error);
    p.assigned_store_id = storeId;
    p.assignment_status = "assigned";
    state.events.unshift({
      id: uid("ev"),
      action: "assign",
      product_id: productId,
      from: null,
      to: storeId,
      reason: "人工确认分配",
      at: new Date().toISOString(),
    });
    save(state);
    toast(`分配成功 → ${storeId}`);
    render();
  }

  function transfer(productId, toStoreId, reason) {
    const p = state.products.find((x) => x.id === productId);
    if (!p) return toast("产品不存在");
    const from = assignedOf(p);
    if (!from) return toast("尚未归属，请用分配");
    if (from === toStoreId) return toast("目标与当前相同");
    if (!reason.trim()) return toast("转移必须填写原因");
    if (!confirm("确认先解除旧归属再写入新店铺？")) return;
    p.assigned_store_id = toStoreId;
    p.assignment_status = "assigned";
    state.events.unshift({
      id: uid("ev"),
      action: "transfer",
      product_id: productId,
      from,
      to: toStoreId,
      reason: reason.trim(),
      at: new Date().toISOString(),
    });
    save(state);
    toast(`已转移 → ${toStoreId}`);
    render();
  }

  function packCheck(productId) {
    const assets = state.assets.filter((a) => a.product_id === productId);
    const eligible = assets.filter(
      (a) =>
        a.license_status === "已授权" &&
        a.allow_reseller &&
        a.status === "可提供给合作卖家",
    );
    const missing = [];
    if (!eligible.length) missing.push("无已授权且允许转交卖家的素材");
    if (!eligible.some((a) => a.is_real_photo)) missing.push("缺少真实实拍");
    if (!eligible.some((a) => a.category === "Main Image"))
      missing.push("缺少主图 Main Image");
    const blocked = assets.some(
      (a) => a.status === "可提供给合作卖家" && a.license_status !== "已授权",
    );
    if (blocked) missing.push("存在未授权却标为可提供给卖家的素材");
    const ok = !missing.some((m) => m.includes("无已授权") || m.includes("实拍") || m.includes("主图"));
    return { eligible, missing, tier: ok ? (eligible.length >= 3 ? "标准包" : "基础包") : "不可导出", ok };
  }

  let state = load();
  let page = "overview";
  let selectedProductId = null;
  let brandStoreId = null;

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderNav() {
    const nav = document.getElementById("nav");
    nav.innerHTML = PAGES.map(
      (p) =>
        `<button type="button" data-page="${p.id}" class="${page === p.id ? "is-active" : ""}">${esc(p.label)}</button>`,
    ).join("");
    nav.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        page = btn.dataset.page;
        render();
      };
    });
  }

  function renderOverview() {
    const assigned = state.products.filter((p) => assignedOf(p)).length;
    const classified = state.products.filter(
      (p) => p.classification?.review_status === "已确认",
    ).length;
    const pending = state.products.filter((p) =>
      ["待审核", "待分析"].includes(p.classification?.review_status),
    ).length;
    const mediaMissing = state.products.filter(
      (p) => !state.assets.some((a) => a.product_id === p.id),
    ).length;
    const pendingLicense = state.assets.filter((a) =>
      ["未核实", "待供应商确认"].includes(a.license_status),
    ).length;

    return `
      <section class="panel">
        <h3>组合指标</h3>
        <div class="stats">
          ${[
            ["产品总数", state.products.length],
            ["已确认分类", classified],
            ["待审核分类", pending],
            ["候选市场", state.markets.length],
            ["规划店铺", state.stores.length],
            ["已分配", assigned],
            ["未分配", state.products.length - assigned],
            ["待授权图片", pendingLicense],
            ["缺素材产品", mediaMissing],
            ["目标/店", TARGET],
          ]
            .map(
              ([k, v]) =>
                `<div class="stat"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`,
            )
            .join("")}
        </div>
      </section>
      <section class="panel">
        <h3>店铺规划进度</h3>
        ${
          state.stores.length
            ? `<table><thead><tr><th>店铺</th><th>市场</th><th>目标</th><th>已分配</th><th>缺口</th><th>状态</th></tr></thead><tbody>
            ${state.stores
              .map((s) => {
                const n = storeCount(s.store_id);
                const gap = Math.max(0, (s.target_listings || TARGET) - n);
                return `<tr>
                  <td><strong>${esc(s.name_en)}</strong><div class="meta">${esc(s.name_zh)}</div></td>
                  <td>${esc(s.market_label)}</td>
                  <td>${esc(s.target_listings || TARGET)}</td>
                  <td>${n}</td>
                  <td>${gap}</td>
                  <td><span class="badge accent">${esc(s.status)}</span></td>
                </tr>`;
              })
              .join("")}
          </tbody></table>`
            : `<p class="empty">尚无店铺。请点左侧「载入 TEST 数据」。</p>`
        }
      </section>`;
  }

  function renderClassify() {
    const active =
      state.products.find((p) => p.id === selectedProductId) ||
      state.products[0];
    selectedProductId = active?.id || null;
    return `
      <div class="grid-2">
        <section class="panel">
          <h3>产品（正式库）</h3>
          ${
            state.products.length
              ? `<ul class="list">${state.products
                  .map(
                    (p) => `<li><button type="button" data-pid="${esc(p.id)}" class="${p.id === selectedProductId ? "is-active" : ""}">
                    <strong>${esc(p.name)}</strong>
                    <div class="meta">${esc(p.classification?.review_status || "未分类")} · ${esc(p.source_raw?.offer_id || "")}</div>
                  </button></li>`,
                  )
                  .join("")}</ul>`
              : `<p class="empty">无产品</p>`
          }
        </section>
        <section class="panel">
          <h3>分类编辑（人工）</h3>
          ${
            active
              ? `
            <p><strong>${esc(active.name)}</strong> <span class="badge">${esc(active.id)}</span></p>
            <p class="tiny">引擎：manual — 非 AI 自动识别。材料/工艺未核实不得当作已确认。</p>
            <details><summary>原始导入字段（只读）</summary>
              <pre style="white-space:pre-wrap;font-size:0.8rem">${esc(JSON.stringify(active.source_raw, null, 2))}</pre>
            </details>
            <div class="stats" style="grid-template-columns:1fr 1fr;margin-top:0.7rem">
              <label class="field">L1<input id="c-l1" value="${esc(active.classification?.l1 || "")}" /></label>
              <label class="field">L2<input id="c-l2" value="${esc(active.classification?.l2 || "")}" /></label>
              <label class="field">L3<input id="c-l3" value="${esc(active.classification?.l3 || "")}" /></label>
              <label class="field">用途<input id="c-use" value="${esc(active.classification?.use_case || "")}" /></label>
              <label class="field">材料（未知留空）<input id="c-mat" value="${esc(active.classification?.material || "")}" /></label>
              <label class="field">工艺（未知留空）<input id="c-craft" value="${esc(active.classification?.craft || "")}" /></label>
              <label class="field">审核状态
                <select id="c-status">
                  ${["未分类", "待分析", "待审核", "已确认", "需修正", "已淘汰"]
                    .map(
                      (s) =>
                        `<option ${active.classification?.review_status === s ? "selected" : ""}>${s}</option>`,
                    )
                    .join("")}
                </select>
              </label>
              <label class="field">依据<textarea id="c-why">${esc(active.classification?.rationale || "")}</textarea></label>
            </div>
            <div class="row" style="margin-top:0.7rem">
              <button type="button" class="btn" id="btn-save-class">保存分类</button>
            </div>`
              : `<p class="empty">选择产品</p>`
          }
        </section>
      </div>`;
  }

  function renderMarkets() {
    return `
      <section class="panel">
        <h3>新建候选市场</h3>
        <div class="stats" style="grid-template-columns:1fr 1fr">
          <label class="field">名称<input id="m-name" /></label>
          <label class="field">定位<input id="m-pos" /></label>
          <label class="field">目标客户<input id="m-aud" /></label>
          <label class="field">L3<input id="m-l3" /></label>
        </div>
        <div class="row" style="margin-top:0.7rem"><button type="button" class="btn" id="btn-add-market">保存候选市场</button></div>
      </section>
      <section class="panel">
        <h3>候选市场列表</h3>
        ${
          state.markets.length
            ? `<table><thead><tr><th>名称</th><th>L3</th><th>产品数</th><th>状态</th></tr></thead><tbody>
            ${state.markets
              .map(
                (m) => `<tr>
                <td><strong>${esc(m.name)}</strong><div class="meta">${esc(m.positioning)}</div></td>
                <td>${esc(m.l3)}</td>
                <td>${m.product_ids?.length || 0}</td>
                <td><span class="badge accent">${esc(m.review_status)}</span></td>
              </tr>`,
              )
              .join("")}
          </tbody></table>`
            : `<p class="empty">暂无候选市场</p>`
        }
      </section>`;
  }

  function renderStores() {
    return `
      <section class="panel">
        <h3>新建店铺</h3>
        <div class="stats" style="grid-template-columns:1fr 1fr">
          <label class="field">英文名<input id="s-en" /></label>
          <label class="field">中文名<input id="s-zh" /></label>
          <label class="field">细分市场<input id="s-mkt" /></label>
          <label class="field">目标 Listing<input id="s-target" type="number" value="100" /></label>
        </div>
        <label class="field">Sections（每行一个）<textarea id="s-sec">Wooden House Signs\nFamily Name Signs</textarea></label>
        <div class="row" style="margin-top:0.7rem"><button type="button" class="btn" id="btn-add-store">创建店铺</button></div>
      </section>
      <section class="panel">
        <h3>店铺档案</h3>
        ${
          state.stores.length
            ? state.stores
                .map((s) => {
                  const n = storeCount(s.store_id);
                  const gap = Math.max(0, (s.target_listings || TARGET) - n);
                  return `<article style="border:1px solid var(--line);border-radius:0.85rem;padding:0.8rem;margin-bottom:0.6rem">
                    <div class="row" style="justify-content:space-between">
                      <strong>${esc(s.name_en)}</strong>
                      <span class="badge accent">${esc(s.status)}</span>
                    </div>
                    <p class="tiny">${esc(s.name_zh)} · 市场 ${esc(s.market_label)} · 已分配 ${n} · 缺口 ${gap} / 目标 ${esc(s.target_listings)}</p>
                    <p class="tiny">Sections：${esc((s.sections || []).join(" · "))}</p>
                  </article>`;
                })
                .join("")
            : `<p class="empty">暂无店铺</p>`
        }
      </section>`;
  }

  function renderAssign() {
    return `
      <section class="panel">
        <h3>正式分配</h3>
        <div class="stats" style="grid-template-columns:1fr 1fr">
          <label class="field">产品
            <select id="a-product">${state.products.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select>
          </label>
          <label class="field">目标店铺
            <select id="a-store">${state.stores.map((s) => `<option value="${esc(s.store_id)}">${esc(s.name_en)}</option>`).join("")}</select>
          </label>
        </div>
        <div class="row" style="margin-top:0.7rem"><button type="button" class="btn" id="btn-assign">确认正式分配</button></div>
      </section>
      <section class="panel">
        <h3>店铺转移</h3>
        <div class="stats" style="grid-template-columns:1fr 1fr">
          <label class="field">新店铺
            <select id="t-store">${state.stores.map((s) => `<option value="${esc(s.store_id)}">${esc(s.name_en)}</option>`).join("")}</select>
          </label>
          <label class="field">原因（必填）<input id="t-reason" /></label>
        </div>
        <div class="row" style="margin-top:0.7rem"><button type="button" class="btn warn" id="btn-transfer">确认转移</button></div>
      </section>
      <section class="panel">
        <h3>归属一览</h3>
        <table><thead><tr><th>产品</th><th>正式店铺</th><th>状态</th></tr></thead><tbody>
          ${state.products
            .map(
              (p) => `<tr>
              <td>${esc(p.name)}<div class="meta">${esc(p.id)}</div></td>
              <td>${esc(assignedOf(p) || "—")}</td>
              <td><span class="badge ${assignedOf(p) ? "ok" : "warn"}">${esc(p.assignment_status)}</span></td>
            </tr>`,
            )
            .join("")}
        </tbody></table>
      </section>
      <section class="panel">
        <h3>账本</h3>
        ${
          state.events.length
            ? `<ul class="list">${state.events
                .slice(0, 20)
                .map(
                  (e) => `<li style="padding:0.55rem 0.7rem;border:1px solid var(--line);border-radius:0.65rem;background:#fff">
                  <strong>${esc(e.action)}</strong> · ${esc(e.product_id)}
                  <div class="meta">${esc(e.from || "∅")} → ${esc(e.to || "∅")} · ${esc(e.at)}</div>
                  <div class="tiny">${esc(e.reason)}</div>
                </li>`,
                )
                .join("")}</ul>`
            : `<p class="empty">尚无事件</p>`
        }
      </section>`;
  }

  function renderMedia() {
    const pid = selectedProductId || state.products[0]?.id || "";
    selectedProductId = pid;
    const pack = pid ? packCheck(pid) : null;
    return `
      <div class="callout">
        <strong>图片文件存储现状</strong>
        本静态试用版只存元数据，不上传/不长期保存图片文件。正式对象存储需另行批准接入。
      </div>
      <section class="panel">
        <h3>登记素材元数据</h3>
        <div class="stats" style="grid-template-columns:1fr 1fr">
          <label class="field">Product_ID
            <select id="med-pid">${state.products.map((p) => `<option value="${esc(p.id)}" ${p.id === pid ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
          </label>
          <label class="field">文件名<input id="med-file" placeholder="sample.jpg" /></label>
          <label class="field">类别
            <select id="med-cat">
              ${["Original","Real Product","Main Image","Detail","Angle","Size","Lifestyle","Personalization","Packaging","Bundle","Process","Video"]
                .map((c) => `<option>${c}</option>`)
                .join("")}
            </select>
          </label>
          <label class="field">授权
            <select id="med-lic">
              ${["未核实","待供应商确认","已授权","限制使用","未授权","已过期"].map((s) => `<option>${s}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="row" style="margin-top:0.55rem">
          <label><input type="checkbox" id="med-reseller" /> 允许转交卖家</label>
          <label><input type="checkbox" id="med-real" /> 真实实拍</label>
          <label><input type="checkbox" id="med-ai" /> AI 辅助（不得标实拍）</label>
        </div>
        <div class="row" style="margin-top:0.7rem"><button type="button" class="btn" id="btn-add-asset">保存素材元数据</button></div>
      </section>
      <section class="panel">
        <h3>素材列表</h3>
        <table><thead><tr><th>文件</th><th>产品</th><th>类别</th><th>授权</th><th>状态</th><th>实拍/AI</th></tr></thead><tbody>
          ${state.assets
            .map(
              (a) => `<tr>
              <td>${esc(a.filename)}</td>
              <td class="meta">${esc(a.product_id)}</td>
              <td>${esc(a.category)}</td>
              <td><span class="badge ${a.license_status === "已授权" ? "ok" : "warn"}">${esc(a.license_status)}</span></td>
              <td>${esc(a.status)}</td>
              <td>${a.is_real_photo ? "实拍" : "非实拍"}${a.is_ai_assisted ? " · AI" : ""}</td>
            </tr>`,
            )
            .join("") || `<tr><td colspan="6" class="empty">无素材</td></tr>`}
        </tbody></table>
      </section>
      <section class="panel">
        <h3>卖家素材包检查</h3>
        ${
          pack
            ? `<div class="row" style="justify-content:space-between"><strong>${esc(state.products.find((p) => p.id === pid)?.name || pid)}</strong>
               <span class="badge ${pack.ok ? "ok" : "warn"}">${esc(pack.tier)}</span></div>
               <p class="tiny">可导出素材 ${pack.eligible.length} 张</p>
               ${
                 pack.missing.length
                   ? `<ul>${pack.missing.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`
                   : `<p class="tiny">检查通过（ZIP 导出待对象存储）</p>`
               }
               <button type="button" class="btn ghost" disabled>导出 ZIP（待存储服务）</button>`
            : `<p class="empty">选择产品</p>`
        }
      </section>`;
  }

  function renderBrand() {
    const store =
      state.stores.find((s) => s.store_id === brandStoreId) || state.stores[0];
    brandStoreId = store?.store_id || null;
    if (!store) return `<p class="empty panel">请先创建或载入店铺</p>`;
    return `
      <div class="callout"><strong>生成服务未连接</strong>无 Logo/Banner AI 生成。仅人工编辑与预览占位。</div>
      <div class="grid-2">
        <section class="panel">
          <h3>品牌资料</h3>
          <label class="field">店铺
            <select id="b-store">${state.stores.map((s) => `<option value="${esc(s.store_id)}" ${s.store_id === store.store_id ? "selected" : ""}>${esc(s.name_en)}</option>`).join("")}</select>
          </label>
          <label class="field">品牌色<input id="b-color" value="${esc(store.brand_color || "#0f6b5c")}" /></label>
          <label class="field">字体风格<input id="b-font" value="${esc(store.font_style || "serif")}" /></label>
          <label class="field">Logo 备注<input id="b-logo" value="${esc(store.logo_note || "")}" /></label>
          <label class="field">Banner 备注<input id="b-banner" value="${esc(store.banner_note || "")}" /></label>
          <label class="field">英文简介<textarea id="b-about">${esc(store.about_en || "")}</textarea></label>
          <label class="field">品牌故事<textarea id="b-story">${esc(store.brand_story || "")}</textarea></label>
          <div class="row" style="margin-top:0.7rem"><button type="button" class="btn" id="btn-save-brand">保存品牌资料</button></div>
        </section>
        <section class="panel">
          <h3>预览占位</h3>
          <div class="preview" style="border-color:${esc(store.brand_color || "#0f6b5c")}">
            <div class="preview-banner" style="background:${esc(store.brand_color || "#0f6b5c")}">Banner 占位 · ${esc(store.banner_note || "未上传")}</div>
            <div class="preview-body">
              <h4 style="font-family:${store.font_style === "serif" ? "var(--display)" : "var(--font)"}">${esc(store.name_en)}</h4>
              <p class="tiny">Logo：${esc(store.logo_note || "未上传")}</p>
              <p>${esc(store.about_en || "（尚无简介）")}</p>
              <p class="tiny">${esc(store.brand_story || "")}</p>
            </div>
          </div>
        </section>
      </div>`;
  }

  function bindViewEvents() {
    document.querySelectorAll("[data-pid]").forEach((btn) => {
      btn.onclick = () => {
        selectedProductId = btn.dataset.pid;
        render();
      };
    });

    const saveClass = document.getElementById("btn-save-class");
    if (saveClass) {
      saveClass.onclick = () => {
        const p = state.products.find((x) => x.id === selectedProductId);
        if (!p) return;
        p.classification = {
          ...p.classification,
          l1: document.getElementById("c-l1").value,
          l2: document.getElementById("c-l2").value,
          l3: document.getElementById("c-l3").value,
          use_case: document.getElementById("c-use").value,
          material: document.getElementById("c-mat").value,
          craft: document.getElementById("c-craft").value,
          review_status: document.getElementById("c-status").value,
          rationale: document.getElementById("c-why").value,
          engine: "manual",
        };
        save(state);
        toast("已保存分类（人工）");
        render();
      };
    }

    const addMarket = document.getElementById("btn-add-market");
    if (addMarket) {
      addMarket.onclick = () => {
        const name = document.getElementById("m-name").value.trim();
        if (!name) return toast("请填写市场名称");
        state.markets.unshift({
          market_id: uid("mkt"),
          name,
          positioning: document.getElementById("m-pos").value,
          audience: document.getElementById("m-aud").value,
          l3: document.getElementById("m-l3").value,
          product_ids: [],
          review_status: "草稿",
        });
        save(state);
        toast("已保存候选市场");
        render();
      };
    }

    const addStore = document.getElementById("btn-add-store");
    if (addStore) {
      addStore.onclick = () => {
        const name_en = document.getElementById("s-en").value.trim();
        if (!name_en) return toast("请填写英文店名");
        const sections = document
          .getElementById("s-sec")
          .value.split(/\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        state.stores.unshift({
          store_id: uid("store"),
          name_en,
          name_zh: document.getElementById("s-zh").value,
          market_label: document.getElementById("s-mkt").value,
          target_listings: Number(document.getElementById("s-target").value) || 100,
          sections,
          status: "候选",
          brand_color: "#0f6b5c",
          font_style: "serif",
          about_en: "",
          brand_story: "",
          logo_note: "未上传 · 生成服务未连接",
          banner_note: "未上传 · 生成服务未连接",
        });
        save(state);
        toast("已创建店铺");
        render();
      };
    }

    const btnAssign = document.getElementById("btn-assign");
    if (btnAssign) {
      btnAssign.onclick = () => {
        assign(
          document.getElementById("a-product").value,
          document.getElementById("a-store").value,
        );
      };
    }
    const btnTransfer = document.getElementById("btn-transfer");
    if (btnTransfer) {
      btnTransfer.onclick = () => {
        transfer(
          document.getElementById("a-product").value,
          document.getElementById("t-store").value,
          document.getElementById("t-reason").value,
        );
      };
    }

    const addAsset = document.getElementById("btn-add-asset");
    if (addAsset) {
      addAsset.onclick = () => {
        const license = document.getElementById("med-lic").value;
        const allow = document.getElementById("med-reseller").checked;
        const isAi = document.getElementById("med-ai").checked;
        let status = "待授权";
        if (license === "已授权" && allow) status = "可提供给合作卖家";
        else if (license === "未核实") status = "可内部参考";
        if (status === "可提供给合作卖家" && (license !== "已授权" || !allow)) {
          status = "待授权";
        }
        const filename = document.getElementById("med-file").value.trim();
        if (!filename) return toast("请填写文件名");
        state.assets.unshift({
          asset_id: uid("asset"),
          product_id: document.getElementById("med-pid").value,
          filename,
          category: document.getElementById("med-cat").value,
          license_status: license,
          status,
          allow_reseller: allow,
          is_real_photo: document.getElementById("med-real").checked && !isAi,
          is_ai_assisted: isAi,
          width: null,
          height: null,
          format: filename.split(".").pop() || "",
        });
        selectedProductId = document.getElementById("med-pid").value;
        save(state);
        toast("已登记素材元数据");
        render();
      };
    }

    const bStore = document.getElementById("b-store");
    if (bStore) {
      bStore.onchange = () => {
        brandStoreId = bStore.value;
        render();
      };
    }
    const saveBrand = document.getElementById("btn-save-brand");
    if (saveBrand) {
      saveBrand.onclick = () => {
        const s = state.stores.find((x) => x.store_id === brandStoreId);
        if (!s) return;
        s.brand_color = document.getElementById("b-color").value;
        s.font_style = document.getElementById("b-font").value;
        s.logo_note = document.getElementById("b-logo").value;
        s.banner_note = document.getElementById("b-banner").value;
        s.about_en = document.getElementById("b-about").value;
        s.brand_story = document.getElementById("b-story").value;
        save(state);
        toast("品牌资料已保存");
        render();
      };
    }
  }

  function render() {
    renderNav();
    const meta = META[page];
    document.getElementById("page-title").textContent = meta.title;
    document.getElementById("page-lede").textContent = meta.lede;
    const view = document.getElementById("view");
    const map = {
      overview: renderOverview,
      classify: renderClassify,
      markets: renderMarkets,
      stores: renderStores,
      assign: renderAssign,
      media: renderMedia,
      brand: renderBrand,
    };
    view.innerHTML = map[page]();
    bindViewEvents();
    document.getElementById("storage-hint").textContent =
      `localStorage · 产品 ${state.products.length} · 店铺 ${state.stores.length}`;
  }

  document.getElementById("btn-seed").onclick = seedTest;
  document.getElementById("btn-clear").onclick = clearTest;
  render();
})();
