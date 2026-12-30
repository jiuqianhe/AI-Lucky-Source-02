"use strict";

(() => {
  const D = window.LuckyData;
  const Cart = window.LuckyCart;
  const service = window.LuckyChat;
  const $ = id => document.getElementById(id);
  const phone = $("phone"), view = $("view"), nav = $("nav"), composer = $("composer"), layer = $("layer");
  const storeKey = "lucky-study-search";
  const bootRoute = new URLSearchParams(location.search).has("components") ? "components" : "home";
  const state = {
    route: bootRoute, input: "voice", draft: "", search: "", ai: true, results: null,
    history: readHistory(), sound: false, motion: true, consent: false, voiceMic: false,
    messages: [], cart: [], cartRevision: 0, checkout: null, receipt: null, lastRecommendations: [], chatHasHome: false,
    stage: "", busy: false, mode: "pickup", address: 0, store: 0, payment: "alipay",
    overlay: null, recording: null, aiPayConsent: false
  };
  let nextId = 1, toastTimer, lastFocus, voiceResult = null;
  let paymentTimer, pointerStart;
  const uid = () => nextId++;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const glyph = {
    back: '<path d="m14 6-6 6 6 6"/>',
    next: '<path d="m9 6 6 6-6 6"/>',
    search: '<circle cx="10.8" cy="10.8" r="5.8"/><path d="m15 15 4.4 4.4"/>',
    sound: '<path d="M3 9v6h4l5 4V5L7 9H3Zm12-.7a5 5 0 0 1 0 7.4M17.6 6a8 8 0 0 1 0 12"/>',
    mute: '<path d="M3 9v6h4l5 4V5L7 9H3Zm13 1 4 4m0-4-4 4"/>',
    mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 10v1.3a6.5 6.5 0 0 0 13 0V10M12 18v3m-3 0h6"/>',
    keyboard: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01m3.3 0h.01m3.3 0h.01m3.3 0h.01M7 14h.01m3 0h4m3 0h.01"/>',
    send: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
    edit: '<path d="m13.5 6.5 4 4M5 19l3.6-.8L20 6.8 17.2 4 5.8 15.4 5 19Z"/>',
    plus: '<path d="M12 6v12m-6-6h12"/>',
    minus: '<path d="M6 12h12"/>',
    pin: '<path d="M18.5 10a6.5 6.5 0 1 0-13 0c0 4.8 6.5 9.5 6.5 9.5s6.5-4.7 6.5-9.5Z"/><circle cx="12" cy="10" r="2"/>',
    spark: '<path d="M12 2.5c.8 5.4 3.4 8 9 9.5-5.6 1.4-8.2 4.1-9 9.5-.8-5.4-3.4-8.1-9-9.5 5.6-1.5 8.2-4.1 9-9.5Z"/>',
    cup: '<path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6V8Zm13 1h2a2 2 0 0 1 0 4h-2M8 5V3m5 2V3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    trash: '<path d="M5 7h14m-12 0 1 13h8l1-13M10 7V4h4v3m-3 4v5m3-5v5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    history: '<path d="M4 12a8 8 0 1 1 2 5.3M4 8v4h4m4-5v5l3 2"/>',
    up: '<path d="M8 10V20H4V10h4Zm0 8 2 2h8a1.6 1.6 0 0 0 1.5-1.2l1.4-6.5A1.8 1.8 0 0 0 19 10h-5l.5-4a2 2 0 0 0-2-2.2L8 10"/>',
    pause: '<path d="M9 5v14m6-14v14"/>',
    play: '<path d="M9 5v14l11-7z"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyph[name] || ""}</svg>`;
  const iconButton = (name, label, action, attrs = "") => `<button type="button" class="icon-btn" aria-label="${label}" title="${label}" data-act="${action}" ${attrs}>${icon(name)}</button>`;
  const action = (label, act, more = "", kind = "primary") => `<button type="button" class="btn ${kind}" data-act="${act}" ${more}>${label}</button>`;
  const promptButton = (label, classes = "", glyphName = "") => `<button type="button" class="${classes}" data-act="prompt" data-value="${esc(label)}">${glyphName ? icon(glyphName) : ""}<span>${esc(label)}</span></button>`;
  const assets = window.LuckyAssets || {};
  const asset = name => assets[name] || `assets/${name}.jpg`;
  const art = item => `<span class="drink-pic" aria-hidden="true" data-flavor="${D.catalog[item.id].image}">${assets.enabled ? `<img src="${asset(D.catalog[item.id].image)}" alt="" loading="lazy">` : icon("cup")}</span>`;
  const avatar = () => `<span class="avatar" aria-hidden="true">${assets.enabled ? `<img src="${asset("avatar")}" alt="">` : icon("spark")}</span>`;
  const price = (item, estimate) => `<span class="price"><strong>${D.money(D.price(item))}</strong>${estimate ? '<span class="price-estimate">预估到手</span>' : ""}${D.original(item) > D.price(item) ? `<del>${D.money(D.original(item))}</del>` : ""}</span>`;

  function readHistory() {
    try {
      const entries = JSON.parse(localStorage.getItem(storeKey) || "[]");
      return Array.isArray(entries) ? entries.filter(value => typeof value === "string").slice(0, 8) : [];
    } catch { return []; }
  }

  function writeHistory() {
    try { localStorage.setItem(storeKey, JSON.stringify(state.history)); } catch { /* Storage is optional. */ }
  }

  function toast(text, position = "default") {
    const feedback = $("toast");
    feedback.textContent = text;
    feedback.classList.toggle("toast-centered", position === "center");
    feedback.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => feedback.classList.remove("visible"), 2350);
  }

  function speak(text, force = false) {
    if ((!state.sound && !force) || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = "zh-CN";
    voice.rate = 1.04;
    speechSynthesis.speak(voice);
  }

  const topics = [
    ["推荐人气新品", "爱喝美式，试试 SOE 小黑杯", "推荐不含咖啡的饮品", "羽衣果蔬茶"],
    ["一共五杯咖啡，三冷两热", "清爽果香饮品", "查看我的优惠券", "来一杯生椰拿铁"]
  ];
  const guides = [
    ["下单小助手", "cup", ["老样子，再来一单", "我一共花了多少钱", "查询套餐周边活动"]],
    ["专属推荐师", "spark", ["推荐人气新品", "我要买冬至五养拿铁", "我要买标准美式"]]
  ];
  const searchGuides = [
    ["下单小助手", "cup", ["老样子，再来一单", "我的专属优惠", "查看我的优惠券"]],
    ["专属推荐师", "spark", ["推荐人气新品", "生椰5周年", "开工聚餐买8杯咖啡"]]
  ];

  function topicRows() {
    return `<div class="topic-rows ${state.motion ? "" : "paused"}">${topics.map((items, row) => `
      <div class="topic-window" aria-label="推荐话题 ${row + 1}" tabindex="0"><div class="topic-track row-${row}">
        <div class="topic-set">${items.map(name => promptButton(name, "chip")).join("")}</div>
        <div class="topic-set" aria-hidden="true">${items.map(name => `<button type="button" class="chip" tabindex="-1" data-act="prompt" data-value="${esc(name)}">${esc(name)}</button>`).join("")}</div>
      </div></div>`).join("")}</div>`;
  }

  function guideCards(groups = guides) {
    return `<div class="guide-grid">${groups.map(([title, name, items], index) => `
      <section class="guide guide-${index}" aria-label="${title}">
        <div class="guide-title">${icon(name)}<h3>${title}</h3></div>
        ${items.map((item, position) => `<button type="button" class="guide-action ${position === 0 ? "featured" : ""}" data-act="prompt" data-value="${esc(item)}">${position === 0 && assets.enabled ? `<img src="${asset(index === 0 ? "repeat-icon" : "new-icon")}" alt="">` : ""}<span>${esc(item)}</span>${icon("next")}</button>`).join("")}
      </section>`).join("")}</div>`;
  }

  function topicHeading(title) {
    return `<div class="section-head"><h2>${title}</h2>${iconButton(state.motion ? "pause" : "play", state.motion ? "暂停话题滚动" : "播放话题滚动", "motion", `aria-pressed="${!state.motion}"`)}</div>`;
  }

  const suggestions = topics.flat();
  let suggestionIndex = 1;
  let suggestionTimer;

  function startSuggestions() {
    clearInterval(suggestionTimer);
    const bubble = view.querySelector(".suggestion");
    if (!bubble) return;
    const arrow = bubble.querySelector("button");
    const text = bubble.querySelector(".suggestion-text");
    const setSuggestion = () => {
      const prompt = suggestions[suggestionIndex];
      arrow.dataset.value = prompt;
      arrow.setAttribute("aria-label", "发送：" + prompt);
      text.textContent = prompt;
    };
    setSuggestion();
    let pressed = false;
    arrow.addEventListener("pointerdown", event => {
      pressed = true;
      arrow.setPointerCapture(event.pointerId);
    });
    arrow.addEventListener("lostpointercapture", () => { pressed = false; });
    suggestionTimer = setInterval(() => {
      if (pressed || state.overlay || document.hidden || arrow.matches(":focus-visible")) return;
      suggestionIndex = (suggestionIndex + 1) % suggestions.length;
      setSuggestion();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        text.animate([
          { transform: "translateX(30%)", opacity: 0 },
          { transform: "translateX(0)", opacity: 1 }
        ], { duration: 240, easing: "ease-out" });
      }
    }, 1000);
  }

  function homeContent() {
    return `<article class="home page">
      <section class="hero" aria-label="AI Lucky">
        <div class="suggestion">
          <span class="suggestion-text"></span>
          <button type="button" data-act="prompt">${icon("next")}</button>
        </div>
        <button type="button" class="hero-character" data-act="poke" aria-label="和 Lucky 打个招呼">
          <span class="eye left"></span><span class="eye right"></span>
          <span class="tap-ring"></span><span class="hero-tap">试试戳戳 Lucky 吧</span>
        </button>
      </section>
      <section class="guide-section"><h2>你可以这样对我说：</h2>${guideCards()}</section>
    </article>`;
  }

  function searchContent() {
    let results = "";
    if (state.results) {
      results = `<section class="search-results"><h2>饮品搜索结果</h2>${state.results.length
        ? `<div class="product-list">${state.results.map((item, i) => drinkRow(item, "search", i)).join("")}</div>`
        : `<div class="empty"><p>没有找到饮品。可以试试「拿铁」或「茉莉」。</p>${action("问 AI Lucky", "ask-search", "", "secondary")}</div>`}</section>`;
    }
    return `<article class="search page">
      <form id="search-form" class="search-panel">
        <div class="search-field">${iconButton("back", "返回上一页", "back")}<input id="search-input" type="search" maxlength="160" autocomplete="off" aria-label="搜索饮品或输入问题" placeholder="冬至五养系列，暖心上市" value="${esc(state.search)}"></div>
        <div class="search-tools">
          <button type="button" class="switch" data-act="ai-mode" role="switch" aria-checked="${state.ai}">${avatar()} <em>问 Lucky</em><span class="switch-knob"></span></button>
          <button type="submit" class="btn primary" id="search-send" ${state.search.trim() ? "" : "disabled"}>${state.ai ? "发送" : "搜索"}</button>
        </div>
      </form>
      ${results}
      <section class="history-block">
        <div class="section-head"><h2>搜索历史</h2>${iconButton("trash", "清除搜索历史", "history-clear", state.history.length ? "" : "disabled")}</div>
        ${state.history.length ? `<div class="history-list">${state.history.map(text => `<button type="button" class="chip" data-act="history-use" data-value="${esc(text)}">${icon("history")} ${esc(text)}</button>`).join("")}</div>` : '<p class="muted">暂无搜索记录</p>'}
      </section>
      <section class="guide-section"><h2>你可以这样对我说</h2>${guideCards(searchGuides)}</section>
      ${topicHeading("大家都在聊什么")}${topicRows()}
    </article>`;
  }

  function libraryContent() {
    const sample = D.pick("banana");
    return `<article class="component-library page">
      <h1>AI Lucky 组件预览</h1>
      <p>与原型共享样式、数据和交互处理。</p>
      <section><h2>导航图标</h2><div class="icon-samples">${["back", "sound", "mute", "keyboard", "mic", "edit", "pin", "up", "close", "check"].map(name => `<span>${icon(name)}<small>${name}</small></span>`).join("")}</div></section>
      <section><h2>快捷指令</h2>${guideCards()}</section>
      <section><h2>商品与门店</h2><div class="business-card">${fulfill()}<div class="product-list">${drinkRow(sample, "library")}</div></div></section>
      <section><h2>输入与弹层</h2><div class="voice-samples">
        ${action("语音输入示例", "voice-access", "", "secondary")}
        ${action("授权提示", "consent", "", "secondary")}
        ${action("选择门店", "store", "", "secondary")}
        ${action("支付方式", "payment-method", "", "secondary")}
      </div></section>
      <a href="${esc(location.pathname.split("/").at(-1) || "index.html")}">打开原型首页</a>
    </article>`;
  }

  function fulfill() {
    const store = D.stores[state.store];
    const isPickup = state.mode === "pickup";
    return `<div class="fulfill" style="--fulfillment-map:url('${asset("map-thumb")}')">
      <div class="segmented" role="group" aria-label="取餐方式">
        <button type="button" data-act="mode" data-value="pickup" aria-pressed="${isPickup}">自提</button>
        <button type="button" data-act="mode" data-value="delivery" aria-pressed="${!isPickup}">外送</button>
      </div>
      <button type="button" class="store-select" data-act="store"><span><strong>${isPickup ? store.name : D.addresses[state.address]} ${icon("next")}</strong><small>${isPickup ? `距您 ${store.distance} | ${store.address}` : `由${store.name}配送 · 预计 25–35 分钟`}</small></span></button>
    </div>`;
  }

  function stepper(qty, context, key, min = 1) {
    return `<div class="stepper" role="group" aria-label="商品数量">
      <button class="step minus" type="button" data-act="qty" data-context="${context}" data-key="${key}" data-value="-1" aria-label="减少数量" ${qty <= min ? "disabled" : ""}>${icon("minus")}</button>
      <output aria-label="数量">${qty}</output>
      <button class="step plus" type="button" data-act="qty" data-context="${context}" data-key="${key}" data-value="1" aria-label="增加数量" ${qty >= D.maxQty ? "disabled" : ""}>${icon("plus")}</button>
    </div>`;
  }

  function drinkRow(item, source, index = 0, messageId = "") {
    const isCart = source === "cart";
    const refs = `data-source="${source}" data-key="${isCart ? item.key : index}" data-id="${messageId}"`;
    return `<article class="drink-row">
      ${art(item)}
      <div class="drink-detail">
        <div class="drink-title"><h4>${D.catalog[item.id].name}</h4>${!isCart ? `<span>× ${item.qty}</span>` : ""}</div>
        <button type="button" class="spec-link" data-act="edit" ${refs} aria-label="编辑${D.catalog[item.id].name}规格" ${source === "historical" ? "disabled" : ""}><span>${D.summary(item)}</span>${icon("edit")}</button>
        <div class="drink-bottom">${price(item, source === "message")}
          ${isCart ? stepper(item.qty, "cart", item.key, 0)
            : source === "message" ? iconButton("plus", `加入${D.catalog[item.id].name}到购物车`, "add-cart", `${refs} data-cart-add`)
            : source === "historical" ? "" : action("去下单", "direct", `${refs} aria-label="下单${D.catalog[item.id].name}"`, "purchase")}
        </div>
      </div>
    </article>`;
  }

  const bagBadge = count => `<span class="bag-badge" aria-hidden="true"><img src="${asset("cart-bag")}" alt="" width="109" height="132"><span class="bag-count">${count}</span></span>`;

  function recommendationCartBar() {
    const count = D.totals(state.cart, state.mode).count;
    return `<div class="recommendation-cart-bar" aria-label="推荐购物车操作">
      <button type="button" class="cart-bag-button" data-act="show-cart" aria-label="查看购物车，共 ${count} 杯饮品">${bagBadge(count)}<span>购物车</span></button>
      ${action("去下单", "checkout", count ? "" : "disabled", "purchase")}
    </div>`;
  }

  function cartCard() {
    const t = D.totals(state.cart, state.mode);
    return `<section class="business-card cart-card" id="live-cart" aria-label="购物车">
      <div class="cart-card-heading" tabindex="-1">${bagBadge(t.count)}<div><strong>购物车</strong><small>共 ${t.count} 杯饮品</small></div></div>
      ${fulfill()}
      ${state.cart.length ? `<div class="product-list">${state.cart.map(item => drinkRow(item, "cart")).join("")}</div>`
        : '<p class="empty">购物车空啦，先挑杯喜欢的饮品。</p>'}
      <div class="card-total"><div><small>共 ${t.count} 杯 · 预估到手</small><strong>${D.money(t.due)}</strong></div>${action("去下单", "checkout", t.count ? "" : "disabled", "purchase")}</div>
    </section>`;
  }

  function historicalCart(snapshot) {
    const t = D.totals(snapshot.items, snapshot.mode);
    return `<section class="business-card cart-card" aria-label="之前的加购记录">
      <div class="historical-store">当时的购物车记录 · ${snapshot.mode === "pickup" ? "自提" : "外送"} · ${snapshot.location}</div>
      <div class="product-list">${snapshot.items.map(item => drinkRow(item, "historical")).join("")}</div>
      <div class="card-total"><div><small>共 ${t.count} 件 · 当时预计到手</small><strong>${D.money(t.due)}</strong></div></div>
    </section>`;
  }

  function paymentMark(method) {
    return assets.enabled ? `<img class="payment-mark image-mark" src="${asset("payment-" + method.id)}" alt="">`
      : `<span class="payment-mark ${method.color}" aria-hidden="true">${method.mark}</span>`;
  }

  function orderCard() {
    const order = state.checkout;
    if (!order) return "";
    const store = D.stores[state.store];
    const items = checkoutItems();
    const totals = D.totals(items, state.mode);
    const method = D.methods.find(item => item.id === state.payment);
    const pickup = state.mode === "pickup";
    const check = `<span class="timeline-check" aria-hidden="true">${icon("check")}</span>`;
    return `<section class="order-wrapper" id="live-order">
      <button type="button" class="order-heading" data-act="order-collapse" aria-expanded="${!order.collapsed}"><span>请确认订单信息，如需修改请告诉我哦～</span><span class="order-title-tail">${icon("chevron")}</span></button>
      ${order.collapsed ? "" : `<div class="order-body">
        <div class="order-timeline">
          <div class="timeline-row"><span class="timeline-icon timeline-dot"></span><button type="button" class="timeline-main" data-act="store"><strong>${pickup ? store.name : D.addresses[state.address]}【${pickup ? "自提" : "外送"}】</strong><small>${pickup ? `距您 ${store.distance} | 预计 ${store.minutes} 分钟可取` : "预计 25–35 分钟送达"}</small></button>${check}</div>
          <div class="timeline-row products"><span class="timeline-icon timeline-dot"></span><div class="timeline-main"><strong>商品共计 ${totals.count} 件</strong>
            ${items.map((item, index) => `<button type="button" class="order-product" data-act="edit" data-source="order" data-key="${order.scope === "cart" ? item.key : index}" aria-label="修改${D.catalog[item.id].name}规格">${art(item)}<span><b>${D.catalog[item.id].name} × ${item.qty}</b><small>${D.summary(item)}</small><small>优惠后小计 ${D.money(D.price(item) * item.qty)}</small></span>${icon("edit")}</button>`).join("") || '<small>购物车空了，请先加入饮品。</small>'}
          </div>${check}</div>
          <div class="timeline-row"><span class="timeline-icon">${paymentMark(method)}</span><button type="button" class="timeline-main" data-act="payment-method"><strong>${method.name}</strong><small class="link-text">切换其他支付方式 ›</small></button>${check}</div>
        </div>
        <div class="order-costs order-discounts"><div><span><b>瑞幸优惠</b> ${totals.discount ? '<em>已为您选择最佳优惠</em>' : ""}</span><strong>−${D.money(totals.discount)}</strong></div>
          <div><span>商品原价合计</span><span>${D.money(totals.list)}</span></div>
          <div><span>模拟商品直减</span><span>−${D.money(totals.discount)}</span></div>
          ${totals.delivery ? `<div><span>模拟配送费</span><span>${D.money(totals.delivery)}</span></div>` : ""}<button type="button" data-act="offers">查看</button></div>
        ${method.id === "ai" ? `<div class="ai-pay"><strong>应付 <span class="price">${D.money(totals.due)}</span></strong><p>开通后可享 AI 帮你买</p>
          ${action("开通并支付", "pay", !totals.count || !state.aiPayConsent ? "disabled" : "")}<label><input type="checkbox" id="ai-pay-consent" ${state.aiPayConsent ? "checked" : ""}> 已阅读并同意</label><button type="button" class="text-link" data-act="ai-pay-info">《授权协议》</button></div>`
          : `<div class="card-total"><div><small>应付</small><strong>${D.money(totals.due)}</strong></div>${action("立即支付", "pay", !totals.count ? "disabled" : "", "purchase")}</div>`}
      </div>`}
    </section>`;
  }

  function feedback(message) {
    return `<div class="feedback" aria-label="消息反馈">
      ${iconButton("sound", "朗读这条回复", "speak-message", `data-id="${message.id}"`)}
      ${iconButton("up", "这条回复有帮助", "feedback", `data-id="${message.id}" data-value="up" aria-pressed="${message.feedback === "up"}"`)}
      ${iconButton("up", "这条回复没有帮助", "feedback", `data-id="${message.id}" data-value="down" aria-pressed="${message.feedback === "down"}"`)}
    </div>`;
  }

  function replyContent(message) {
    if (message.pending) return `<div class="thinking" role="status"><strong>Lucky 正在思考</strong><span><i></i> ${esc(message.stage)}</span></div>`;
    if (message.error) return `<div class="error"><p>${esc(message.error)}</p>${action("重试", "retry", `data-id="${message.id}"`, "secondary")}</div>`;
    const isOpenOrder = message.kind === "order" && message.id === state.liveOrderId;
    let body = isOpenOrder ? orderCard() : `<p class="reply-text">${esc(message.text)}</p>`;
    if (message.products?.length || message.offers || message.kind === "offers") body += `<button type="button" class="text-link offer-link" data-act="coupons" data-id="${message.id}">查看我的优惠券 ${icon("next")}</button>`;
    if (message.products?.length) body += `<section class="business-card recommendations" aria-label="推荐商品">${fulfill()}<div class="product-list" ${message.products.length > 3 ? 'tabindex="0" role="region" aria-label="可滚动的推荐饮品"' : ""}>${message.products.map((item, index) => drinkRow(item, "message", index, message.id)).join("")}</div>${recommendationCartBar()}</section>`;
    if (message.kind === "cart") {
      if (message.id === state.liveCartId) body += cartCard();
      else if (message.cartSnapshot?.items.length) body += historicalCart(message.cartSnapshot);
    }
    if (message.kind === "receipt") {
      const receipt = message.receipt;
      body += `<div class="receipt"><span class="done-icon">${icon("check")}</span><div><strong>模拟支付成功 · ${D.money(receipt.total)}</strong><small>${receipt.mode === "pickup" ? `模拟取餐码 ${receipt.code} · ${receipt.store}` : `模拟外送 · ${receipt.address}`}</small></div></div>`;
    }
    return body + feedback(message);
  }

  function chatContent() {
    return `<section class="chat page" aria-label="对话消息">
      ${state.chatHasHome ? `<div class="chat-welcome">${homeContent()}</div>` : state.messages.length ? "" : '<div class="empty"><h2>开始一段咖啡对话</h2><p>试试让 Lucky 推荐人气饮品。</p></div>'}
      ${state.messages.map(message => message.type === "user" ? `<div class="user-message" id="msg-${message.id}">${esc(message.text)}</div>`
        : `<article class="assistant-message" id="msg-${message.id}"><div class="assistant-label">${avatar()}<span class="sr-only">AI Lucky</span></div>${replyContent(message)}</article>`).join("")}
    </section>`;
  }

  function navMarkup() {
    if (state.route === "search") return '<div class="search-chrome" aria-hidden="true"></div>';
    const title = state.route === "components" ? "组件库" : "";
    const left = state.route === "home" ? iconButton("back", "返回", "leave") : iconButton("back", "返回上一页", "back");
    return `<div class="nav-inner">${left}${title ? `<div class="nav-title"><strong>${title}</strong></div>` : ""}<div class="nav-actions">
      ${state.route !== "search" ? iconButton(state.sound ? "sound" : "mute", state.sound ? "关闭声音" : "开启声音", "sound", `aria-pressed="${state.sound}"`) : ""}
    </div></div>`;
  }

  function renderComposer() {
    composer.hidden = state.route === "search" || state.route === "components";
    if (composer.hidden) { composer.innerHTML = ""; return; }
    const home = state.route === "home";
    composer.innerHTML = `${home ? `<div class="consent-line">${state.consent ? "已了解功能授权" : "使用语音前请阅读"} <button type="button" data-act="consent">《授权提示》</button></div>` : ""}
      ${state.input === "voice" || home ? `<div class="voice-control">
        <button type="button" id="hold" class="hold" data-act="voice-access" aria-label="按住说话，键盘激活可打开语音演示" ${state.busy ? "disabled" : ""}><span>${state.busy ? "处理中" : "按住 说话"}</span></button>
        ${iconButton("keyboard", "切换到键盘输入", home ? "search" : "text-mode")}
      </div>` : `<form id="chat-form" class="chat-form">
        <input id="chat-input" type="text" maxlength="160" autocomplete="off" placeholder="输入你想喝的饮品…" aria-label="输入消息" value="${esc(state.draft)}">
        ${iconButton("mic", "切换到语音输入", "voice-mode")}
        <button type="submit" class="send-btn" aria-label="发送消息" ${state.draft.trim() && !state.busy ? "" : "disabled"}>${icon("send")}</button>
      </form>`}
      <p class="composer-note">${service.usesDeepSeek ? "回答由 AI 生成，内容仅供参考" : "回答由 AI 原型模拟，内容仅供参考"}</p>`;
  }

  function render({ keepScroll = true, focus = false } = {}) {
    const scroll = keepScroll ? view.scrollTop : 0;
    const listScroll = new Map([...view.querySelectorAll(".recommendations .product-list")].map(list => [list.closest(".assistant-message")?.id, list.scrollTop]));
    saveCartSnapshot();
    const active = document.activeElement;
    const inputId = active?.matches("input") ? active.id : "";
    const start = inputId && active.type !== "search" ? active.selectionStart : null;
    phone.dataset.route = state.route;
    nav.innerHTML = navMarkup();
    view.innerHTML = ({
      home: homeContent, search: searchContent, chat: chatContent, components: libraryContent
    })[state.route]();
    startSuggestions();
    for (const list of view.querySelectorAll(".recommendations .product-list")) {
      list.scrollTop = listScroll.get(list.closest(".assistant-message")?.id) || 0;
    }
    renderComposer();
    updateChatTail();
    view.scrollTop = scroll;
    if (state.overlay) renderLayer();
    const replacement = inputId && $(inputId);
    if (replacement && !state.overlay) {
      replacement.focus({ preventScroll: true });
      if (start !== null) replacement.setSelectionRange(start, start);
    } else if (focus) {
      view.focus({ preventScroll: true });
    }
  }

  function updateChatTail() {
    const chat = view.querySelector(".chat");
    const last = chat?.lastElementChild;
    if (!last?.classList.contains("assistant-message")) return;
    chat.style.setProperty("--chat-tail", Math.max(0, view.clientHeight - last.offsetHeight - 16) + "px");
  }

  function scrollToMessage(id, behavior = "smooth") {
    if (state.route !== "chat") return;
    requestAnimationFrame(() => {
      const target = $("msg-" + id);
      if (!target) return;
      const y = view.scrollTop + target.getBoundingClientRect().top - view.getBoundingClientRect().top - 12;
      const distant = Math.abs(y - view.scrollTop) > view.clientHeight * 2;
      view.scrollTo({ top: Math.max(0, y), behavior: distant || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior });
    });
  }

  function checkoutItems() {
    if (!state.checkout) return [];
    return state.checkout.scope === "cart" ? state.cart : state.checkout.items;
  }

  function findRow(source, key, id) {
    if (source === "cart") return state.cart.find(item => item.key === Number(key));
    if (source === "order") return state.checkout?.scope === "cart" ? findRow("cart", key) : checkoutItems()[Number(key)];
    if (source === "search") return state.results[Number(key)];
    if (source === "library") return D.pick("banana");
    return state.messages.find(message => message.id === Number(id))?.products?.[Number(key)];
  }

  function commitCart(operation) {
    if (state.overlay?.kind === "receipt" && state.overlay.status === "running") {
      throw new Error("正在处理模拟支付，请稍后再改购物车。");
    }
    const updated = Cart.apply(state.cart, operation, uid);
    if (updated.length !== state.cart.length || updated.some((row, index) => {
      const previous = state.cart[index];
      return row.key !== previous.key || row.qty !== previous.qty || !Cart.sameSku(row, previous);
    })) {
      state.cart = updated;
      state.cartRevision += 1;
    }
  }

  function paintCart() {
    saveCartSnapshot();
    const count = D.totals(state.cart, state.mode).count;
    const scroll = view.scrollTop;
    for (const bar of view.querySelectorAll(".recommendation-cart-bar")) {
      bar.querySelector(".bag-count").textContent = count;
      bar.querySelector(".cart-bag-button").setAttribute("aria-label", `查看购物车，共 ${count} 杯饮品`);
      bar.querySelector('[data-act="checkout"]').disabled = count === 0;
    }
    const cart = $("live-cart");
    if (cart) cart.outerHTML = cartCard();
    const order = $("live-order");
    if (order && state.checkout?.scope === "cart") order.outerHTML = orderCard();
    updateChatTail();
    view.scrollTop = scroll;
  }

  function appendReply(text, details = {}) {
    const message = { id: uid(), type: "assistant", text, ...details };
    state.messages.push(message);
    return message;
  }

  function cartReply(text) {
    const m = appendReply(text, { kind: "cart" });
    setLiveCart(m);
    return m.id;
  }

  function setLiveCart(message) {
    message.kind = "cart";
    state.liveCartId = message.id;
    saveCartSnapshot();
  }

  function saveCartSnapshot() {
    const message = state.messages.find(entry => entry.id === state.liveCartId);
    if (!message) return;
    message.cartSnapshot = {
      items: state.cart.map(Cart.copy),
      mode: state.mode,
      location: state.mode === "pickup" ? D.stores[state.store].name : D.addresses[state.address]
    };
  }

  function startCheckout(items, reply) {
    if (items ? !items.length : !state.cart.length) {
      toast("购物车里还没有饮品");
      return;
    }
    if (!items && state.checkout?.scope === "cart") {
      state.checkout.collapsed = false;
      if (reply) reply.text = "已为你打开当前订单，请核对后再支付。";
      return state.liveOrderId;
    }
    const mark = reply || appendReply("请核对饮品、取餐方式和支付金额。");
    mark.kind = "order";
    state.liveOrderId = mark.id;
    state.checkout = { scope: items ? "direct" : "cart", items: items?.map(Cart.copy), collapsed: false };
    return mark.id;
  }

  function activateChat() {
    if (state.route === "chat") return;
    if (!state.messages.length) state.chatHasHome = state.route === "home";
    navigate("chat");
  }

  function applyReply(message, reply, request) {
    message.pending = false;
    message.text = reply.message;
    message.products = reply.products.filter(Cart.validItem);
    message.offers = reply.offers;
    if (message.products.length) state.lastRecommendations = message.products;
    if (!reply.actions.length) return;
    const expected = Cart.interpret(request.message, request.context.cart).action;
    const operation = reply.actions[0];
    if (reply.actions.length !== 1 || !expected || JSON.stringify(expected) !== JSON.stringify(operation)
      || reply.requestId !== request.requestId || reply.cartRevision !== request.cartRevision) {
      message.text = message.products.length ? "你可以按需要查看这些饮品的规格，再选要加入购物车的饮品。" : "请确认要操作的饮品和杯数。";
      return;
    }
    message.products = [];
    message.offers = false;
    if (Cart.writes.has(operation.type)) {
      if (message.appliedOperation === request.requestId) return;
      if (request.cartRevision !== state.cartRevision) {
        throw new Error("购物车已更新，本次指令尚未执行。请核对后重试。");
      }
      commitCart(operation);
      message.appliedOperation = request.requestId;
      const detail = operation.type === "add_items" ? operation.items.map(item => `${item.qty} 杯${D.catalog[item.id].name}`).join("、") : "";
      const count = D.totals(state.cart, state.mode).count;
      message.text = detail ? `已加入${detail}，购物车共 ${count} 杯。` : `已更新购物车，现在共 ${count} 杯。`;
      setLiveCart(message);
      return;
    }
    if (operation.type === "show_cart") {
      message.text = state.cart.length ? "这是你的购物车，可以继续调整数量和规格。" : "购物车还没有饮品，先挑一杯喜欢的吧。";
      setLiveCart(message);
    }
    if (operation.type === "show_offers") message.kind = "offers";
    if (operation.type === "checkout") {
      message.text = state.cart.length ? "请核对商品、优惠和取餐方式。" : "购物车还是空的，加入饮品后再去下单。";
      if (state.cart.length) return startCheckout(null, message);
    }
  }

  function makeRequest(text, response, retry) {
    const replyIndex = state.messages.indexOf(response);
    const history = state.messages.slice(0, Math.max(0, replyIndex - 1));
    return {
      message: text, retry, requestId: "chat-" + response.id, cartRevision: state.cartRevision,
      history: history.filter(message => !message.pending && !message.error && message.text)
        .slice(-12).map(message => ({ role: message.type, content: message.text })),
      context: {
        cart: state.cart.map(Cart.copy),
        mode: state.mode, store: state.store,
        lastRecommendations: state.lastRecommendations,
        lastOrder: state.receipt && { total: state.receipt.total, code: state.receipt.code, items: state.receipt.items }
      }
    };
  }

  async function send(raw, retryId = null) {
    const text = raw.trim().slice(0, 160);
    if (!text) return;
    if (state.busy) { toast("请等待当前回复"); return; }
    activateChat();
    document.activeElement?.blur();
    state.draft = "";
    state.busy = true;
    let response;
    if (retryId) {
      response = state.messages.find(message => message.id === retryId);
      if (!response) { state.busy = false; return; }
      response.error = "";
    } else {
      state.messages.push({ id: uid(), type: "user", text });
      response = appendReply("", { prompt: text });
    }
    const request = makeRequest(text, response, Boolean(retryId));
    response.pending = true;
    response.stage = "正在理解你的需求";
    render();
    const userId = state.messages[state.messages.indexOf(response) - 1]?.id ?? response.id;
    scrollToMessage(userId, "instant");
    let followLatest = true;
    const pauseFollow = () => { followLatest = false; };
    for (const event of ["wheel", "touchmove", "pointerdown"]) {
      view.addEventListener(event, pauseFollow, { passive: true });
    }
    let target = response.id;
    try {
      const reply = await service.send(request, stage => {
        response.stage = stage;
        const stageEl = $("msg-" + response.id)?.querySelector(".thinking span");
        if (stageEl) stageEl.lastChild.textContent = " " + stage;
      });
      target = applyReply(response, reply, request) ?? response.id;
      if (state.route === "chat") speak(response.text);
    } catch (error) {
      response.pending = false;
      response.error = error.message || "暂时无法回复。";
    } finally {
      state.busy = false;
      for (const event of ["wheel", "touchmove", "pointerdown"]) {
        view.removeEventListener(event, pauseFollow);
      }
      render();
      if (followLatest) scrollToMessage(target, response.kind === "order" || target !== response.id ? "instant" : "smooth");
      $("announcement").textContent = response.error ? "请求失败，可以重试" : "Lucky 回复已就绪";
    }
  }

  function navigate(route, replace = false) {
    if (state.overlay) closeLayer(false);
    if (route === state.route && !replace) return;
    state.route = route;
    try {
      history[replace ? "replaceState" : "pushState"]({ lucky: route }, "");
    } catch { /* Local file browsing still works. */ }
    render({ keepScroll: false, focus: true });
    if (route === "chat" && state.messages.length) scrollToMessage(state.messages.at(-1).id, "instant");
  }

  function back() {
    if (state.overlay) { closeLayer(); return; }
    if (state.route === "home") { toast("已在 AI Lucky 首页"); return; }
    if (state.route === "components") { navigate("home", true); return; }
    if (history.state?.lucky === state.route) history.back();
    else navigate("home", true);
  }

  window.addEventListener("popstate", event => {
    if (state.overlay) closeLayer(false);
    state.route = ["home", "search", "chat", "components"].includes(event.state?.lucky) ? event.state.lucky : "home";
    render({ keepScroll: false, focus: true });
    if (state.route === "chat" && state.messages.length) scrollToMessage(state.messages.at(-1).id, "instant");
  });

  function openLayer(kind, details = {}) {
    if (!state.overlay) {
      lastFocus = document.activeElement;
      [nav, view, composer].forEach(element => { element.inert = true; });
    }
    state.overlay = { kind, ...details };
    renderLayer();
    layer.querySelector(".sheet").focus({ preventScroll: true });
  }

  function closeLayer(restore = true) {
    if (!state.overlay) return;
    if (state.overlay.kind === "receipt" && state.overlay.status === "running") return;
    state.overlay = null;
    layer.innerHTML = "";
    [nav, view, composer].forEach(element => { element.inert = false; });
    if (restore) {
      if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
      else view.focus({ preventScroll: true });
    }
  }

  function edit(source, key, id) {
    const item = findRow(source, key, id);
    if (!item) return;
    const copy = { ...item, selections: [...item.selections] };
    openLayer("spec", { item: copy, source, key, id, cartRevision: state.cartRevision });
  }

  function specMarkup(overlay) {
    const { item, source } = overlay;
    const drink = D.catalog[item.id];
    const chosen = D.selectedOptions(item);
    const existing = source === "cart" || source === "order";
    return `<div class="spec-top">${art(item)}<div><h2 id="sheet-title">${drink.name}</h2><p>${D.money(drink.price)} 基础价 ${chosen.filter(choice => choice.extra).map(choice => `· ${choice.name} +${D.money(choice.extra)}`).join(" ")}</p></div>${stepper(item.qty, "spec", "", 1)}</div>
      <div class="spec-options">${Object.entries(drink.groups).map(([group, choices], groupIndex) => `<fieldset>
        <legend>${group}</legend><div class="choices">${choices.map((choice, index) => `<button type="button" data-act="choose" data-key="${groupIndex}" data-value="${index}" aria-pressed="${item.selections[groupIndex] === index}" ${choice.unavailable ? "disabled" : ""}>${choice.name}${choice.extra ? ` <small>+${D.money(choice.extra)}</small>` : ""}${choice.unavailable ? ' <small>不可选</small>' : ""}</button>`).join("")}</div>
      </fieldset>`).join("")}</div>
      <div class="sheet-foot spec-foot"><div class="spec-total"><span>${item.qty} 件</span><strong>${D.money(D.price(item) * item.qty)}</strong></div>
        <div class="dual">${action(existing ? "保存修改" : "加入购物车", "spec-save", "", "secondary")}${action("立即下单", "spec-order")}</div>
      </div>`;
  }

  function sheetBody(overlay) {
    const order = checkoutItems();
    const total = D.totals(order.length ? order : state.cart, state.mode);
    if (overlay.kind === "spec") return specMarkup(overlay);
    if (overlay.kind === "store") {
      const pickup = overlay.mode === "pickup";
      const choices = pickup ? D.stores : D.addresses;
      const filter = overlay.filter.trim().toLowerCase();
      return `<h2 class="sr-only" id="sheet-title">选择取餐方式</h2>
        ${pickup ? `<div class="map-demo" aria-label="示意地图"><label>${icon("search")}<input id="store-filter" type="search" aria-label="输入门店名称或地址搜索" placeholder="输入门店名称或地址搜索" value="${esc(overlay.filter)}"></label>
          <div class="map-roads" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          ${D.stores.map((shop, index) => `<button type="button" class="map-pin pin-${index}" data-act="store-select" data-value="${index}" aria-label="选择${shop.name}">${icon("pin")}</button>`).join("")}
          <span class="map-label">${D.stores[state.store].name}</span><small>示意地图 · 500m</small></div>`
          : `<div class="saved-address"><span>我的收货地址</span><button type="button" data-act="store-select" data-value="${state.address}">${D.addresses[state.address]} ${icon("next")}</button><small>演示地址</small></div>`}
        <h3 class="store-heading">${pickup ? "附近" : "附近地址"}</h3>
        <div class="selection-list nearby">${choices.map((choice, index) => {
          const label = pickup ? choice.name : choice;
          const note = pickup ? `距您 ${choice.distance} · ${choice.address}` : "模拟配送地址";
          return `<button type="button" data-act="store-select" data-value="${index}" aria-pressed="${(pickup ? state.store : state.address) === index}" ${(label + note).toLowerCase().includes(filter) ? "" : "hidden"}>
            ${icon("pin")}<span><strong>${label}</strong><small>${note}</small></span><span class="selection-check">${icon("check")}</span>
          </button>`;
        }).join("")}</div><p class="empty" id="no-stores" hidden>没有符合条件的门店。</p>
        ${pickup ? "" : `<div class="sheet-foot address-foot">${action("+ 新增收货地址", "sample-address")}</div>`}`;
    }
    if (overlay.kind === "sample-address") {
      return `<h2 id="sheet-title">新增模拟地址</h2><p class="sheet-copy">选择一个演示地点即可完成此步骤。</p><div class="voice-samples">${["教学楼西门", "运动场入口", "学生中心一层"].map(name => action(name, "address-add", `data-value="${name}"`, "secondary")).join("")}</div>`;
    }
    if (overlay.kind === "ai-pay-info") return `<h2 id="sheet-title">AI 付演示授权</h2><p class="sheet-copy">确认后可体验开通并支付流程。原型只记录本次页面的勾选状态，不发起签约或扣款。</p><div class="sheet-foot">${action("知道了", "close")}</div>`;
    if (overlay.kind === "payment") {
      return `<h2 id="sheet-title">支付中心</h2><div class="selection-list payment-list">
        ${D.methods.map(method => `<button type="button" data-act="payment-select" data-value="${method.id}" aria-pressed="${state.payment === method.id}" ${method.disabled ? "disabled" : ""}>
          ${paymentMark(method)}<span><strong>${method.name} ${method.recommended ? '<em class="payment-recommend">推荐</em>' : ""}</strong>${method.note ? `<small>${method.note}</small>` : ""}</span><span class="selection-check">${icon("check")}</span>
        </button>`).join("")}</div><p class="sheet-note">选择渠道后返回订单。仅用于模拟支付。</p>`;
    }
    if (overlay.kind === "offers") {
      return `<h2 id="sheet-title">优惠明细</h2><p class="sheet-note">演示优惠自动按当前商品与规格计算。</p>
        ${total.count ? `<div class="order-costs standalone-cost"><div><span>商品原价合计</span><span>${D.money(total.list)}</span></div>
          ${(order.length ? order : state.cart).filter(item => D.original(item) > D.price(item)).map(item => `<div><span>${D.catalog[item.id].name} × ${item.qty} · 商品直减</span><strong>−${D.money((D.original(item) - D.price(item)) * item.qty)}</strong></div>`).join("")}
          <div><span>模拟商品直减合计</span><strong>−${D.money(total.discount)}</strong></div>${total.delivery ? `<div><span>模拟配送费</span><span>${D.money(total.delivery)}</span></div>` : ""}<div><span>预计应付</span><strong>${D.money(total.due)}</strong></div></div>`
        : '<div class="empty">当前没有参与优惠计算的商品。</div>'}
        <div class="sheet-foot">${action("知道了", "close")}</div>`;
    }
    if (overlay.kind === "coupons") {
      const eligible = overlay.items.filter(item => D.original(item) > D.price(item));
      return `<h2 id="sheet-title">我的优惠券</h2>
        <p class="sheet-note">以下为演示商品直减，已计入预估到手价。</p>
        ${eligible.length ? `<ul class="coupon-list">${eligible.map(item => `<li><div><strong>${D.catalog[item.id].name}</strong><small>预估到手 ${D.money(D.price(item))}</small></div><b>省 ${D.money(D.original(item) - D.price(item))}</b></li>`).join("")}</ul>` : '<p class="empty">当前暂无适用的演示优惠。</p>'}
        <div class="sheet-foot">${action("知道了", "close")}</div>`;
    }
    if (overlay.kind === "consent") {
      return `<h2 id="sheet-title">授权提示</h2><p class="sheet-copy">${service.usesDeepSeek ? "文字与示例话术会发送给 DeepSeek 生成回复。" : "本地课程原型使用模拟对话。"}默认长按只演示交互过程。在下方开启麦克风体验时，浏览器会询问权限，录音仅用于体验开始和结束状态，随后丢弃。示例话术或文字输入可随时使用。</p>
        <button type="button" class="switch consent-switch" data-act="mic-pref" role="switch" aria-checked="${state.voiceMic}">体验浏览器麦克风 <span class="switch-knob"></span></button>
        <div class="sheet-foot">${action("同意并继续", "agree")}</div>`;
    }
    if (overlay.kind === "voice") {
      return `<h2 id="sheet-title">语音输入演示</h2><p class="sheet-copy">${esc(overlay.message || "选择一句示例话术发送给 Lucky。")}</p>
        <div class="voice-samples">${["推荐人气新品", "一共五杯咖啡，三冷两热", "再要一杯清新的", "不喜欢橙子，还有别的推荐吗"].map(text => promptButton(text, "chip")).join("")}</div>
        <div class="sheet-foot">${action("改用文字输入", "voice-text", "", "secondary")}</div>`;
    }
    if (overlay.kind === "history") {
      return `<h2 id="sheet-title">清除搜索历史？</h2><p class="sheet-copy">会清除本浏览器里保存的搜索词。</p><div class="sheet-foot dual">${action("取消", "close", "", "secondary")}${action("清除", "history-confirm")}</div>`;
    }
    if (overlay.kind === "receipt") {
      if (overlay.status === "done") {
        return `<div class="result-sheet"><span class="done-icon">${icon("check")}</span><h2 id="sheet-title">模拟支付成功</h2>
          <strong>${D.money(overlay.receipt.total)}</strong><p>${overlay.receipt.mode === "pickup" ? `模拟取餐码 ${overlay.receipt.code}` : `模拟订单号 ${overlay.receipt.code}`}</p>
          <p>${esc(overlay.receipt.mode === "pickup" ? overlay.receipt.store : overlay.receipt.address)}</p>${action("返回对话", "close")}</div>`;
      }
      if (overlay.status === "running") return '<h2 id="sheet-title">正在模拟支付</h2><p class="sheet-copy" role="status">请稍候，正在生成演示订单。</p>';
      if (overlay.status === "failed") return `<h2 id="sheet-title">模拟支付失败</h2><p class="sheet-copy">订单信息已保留。你可以重试或返回订单。</p><div class="sheet-foot dual">${action("返回订单", "close", "", "secondary")}${action("重试支付", "pay-success")}</div>`;
      return `<h2 id="sheet-title">模拟支付</h2><p class="sheet-copy">${D.methods.find(method => method.id === overlay.quote.payment).name} · 应付 ${D.money(overlay.quote.total)}。此处演示成功与失败两种结果。</p>
        <div class="sheet-foot dual">${action("演示失败", "pay-fail", "", "secondary")}${action("确认模拟支付", "pay-success", "", "purchase")}</div>`;
    }
    return "";
  }

  function renderLayer() {
    const overlay = state.overlay;
    if (!overlay) return;
    const previous = layer.querySelector(".sheet-body")?.scrollTop || 0;
    const working = overlay.kind === "receipt" && overlay.status === "running";
    layer.innerHTML = `<div class="scrim" data-act="close"></div><section class="sheet sheet-${overlay.kind} ${overlay.kind === "payment" ? "payment-sheet" : ""}" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">
      <div class="sheet-bar">${overlay.kind === "store" ? `${iconButton("back", "返回订单或对话", "close")}<div class="segmented" role="group" aria-label="取餐方式"><button type="button" data-act="store-mode" data-value="pickup" aria-pressed="${overlay.mode === "pickup"}">门店自提</button><button type="button" data-act="store-mode" data-value="delivery" aria-pressed="${overlay.mode === "delivery"}">送货上门</button></div>` : `<span class="grabber" aria-hidden="true"></span>${iconButton("close", "关闭弹层", "close", working ? "disabled" : "")}`}</div>
      <div class="sheet-body">${sheetBody(overlay)}</div>
    </section>`;
    layer.querySelector(".sheet-body").scrollTop = previous;
  }

  function refreshLayer(button) {
    const { act, key, value, context } = button.dataset;
    renderLayer();
    const next = [...layer.querySelectorAll("button[data-act]")].find(candidate =>
      candidate.dataset.act === act && candidate.dataset.key === key && candidate.dataset.value === value && candidate.dataset.context === context);
    (next && !next.disabled ? next : layer.querySelector(".sheet")).focus({ preventScroll: true });
  }

  function specSave(orderNow) {
    const { item, source, key, id, cartRevision } = state.overlay;
    const row = findRow(source, key, id);
    const itemInCart = source === "cart" || (source === "order" && state.checkout?.scope === "cart");
    const existing = source === "cart" || source === "order";
    if (!row || (itemInCart && cartRevision !== state.cartRevision)) {
      closeLayer();
      toast("购物车已有变化，请重新打开规格。");
      return;
    }
    try {
      if (itemInCart) {
        commitCart({ type: "update_spec", key: row.key, item });
      } else if (existing && Cart.validItem(item)) {
        Object.assign(row, Cart.copy(item));
      } else if (!existing && (source === "message" || !orderNow)) {
        commitCart({ type: "add_items", items: [item] });
      } else if (!Cart.validItem(item)) {
        throw new Error("当前商品或规格不可用，请重新选择。");
      }
    } catch (error) {
      toast(error.message);
      return;
    }
    closeLayer(!orderNow && source === "message");
    activateChat();
    if (source === "message") toast("已加入购物车", "center");
    if (existing) toast("规格和金额已更新");
    if (!orderNow && source === "message") { paintCart(); return; }
    const target = orderNow ? startCheckout(itemInCart || source === "message" ? null : [item])
      : existing ? undefined : cartReply("已把" + D.catalog[item.id].name + "加入购物车。");
    render();
    if (target) scrollToMessage(target, orderNow ? "instant" : "smooth");
  }

  function paymentQuote() {
    if (!state.checkout) return null;
    const items = checkoutItems();
    if (!items.length || items.some(item => !Cart.validItem(item))) return null;
    return {
      orderId: state.liveOrderId, scope: state.checkout.scope,
      revision: state.checkout.scope === "cart" ? state.cartRevision : null,
      total: D.totals(items, state.mode).due,
      items: items.map(Cart.copy), store: D.stores[state.store].name,
      address: D.addresses[state.address], mode: state.mode, payment: state.payment
    };
  }

  function simulatePayment(success) {
    if (state.overlay?.kind !== "receipt" || !["confirm", "failed"].includes(state.overlay.status)) return;
    const quote = state.overlay.quote;
    if (!quote || JSON.stringify(quote) !== JSON.stringify(paymentQuote())) {
      closeLayer();
      toast("订单已更新，请核对金额后重新支付。");
      return;
    }
    const items = quote.items.map(item => Object.freeze({ ...item, selections: Object.freeze([...item.selections]) }));
    const snapshot = Object.freeze({ ...quote, items: Object.freeze(items), code: "L" + String(100 + nextId).padStart(3, "0") });
    openLayer("receipt", { status: "running", quote });
    clearTimeout(paymentTimer);
    paymentTimer = setTimeout(() => {
      if (!success) { openLayer("receipt", { status: "failed", quote }); return; }
      if (snapshot.scope === "cart") {
        state.cart = state.cart.flatMap(row => {
          const paid = snapshot.items.find(item => item.key === row.key && Cart.sameSku(item, row));
          if (!paid) return [row];
          return row.qty > paid.qty ? [{ ...row, qty: row.qty - paid.qty }] : [];
        });
        state.cartRevision += 1;
      }
      state.checkout = null;
      state.receipt = snapshot;
      const receipt = appendReply("你的模拟订单已完成。", { kind: "receipt", receipt: snapshot });
      openLayer("receipt", { status: "done", receipt: snapshot });
      render();
      scrollToMessage(receipt.id, "instant");
      layer.querySelector(".sheet")?.focus();
    }, 620);
  }

  function submitSearch() {
    const value = state.search.trim();
    if (!value) return;
    state.history = [value, ...state.history.filter(text => text !== value)].slice(0, 8);
    writeHistory();
    document.activeElement?.blur();
    if (state.ai) {
      state.input = "text";
      send(value);
    } else {
      state.results = service.search(value).map(item => D.pick(item.id));
      render({ keepScroll: false });
    }
  }

  function showVoice(event) {
    if (event.button !== 0 || state.recording) return;
    const gesture = { id: event.pointerId, y: event.clientY, started: false, canceled: false, stream: null };
    state.recording = gesture;
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    gesture.timer = setTimeout(async () => {
      if (state.recording !== gesture) return;
      gesture.started = true;
      $("hold")?.classList.add("recording");
      updateRecording(gesture);
      if (!state.voiceMic || !state.consent) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        gesture.error = "这个浏览器无法打开麦克风，可继续选择演示话术或用键盘。";
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (state.recording !== gesture) { stream.getTracks().forEach(track => track.stop()); return; }
        gesture.stream = stream;
        if (typeof MediaRecorder === "function") {
          gesture.recorder = new MediaRecorder(stream);
          gesture.recorder.start();
        }
      } catch {
        gesture.error = "麦克风权限未获授权，仍可使用示例话术或文字输入。";
      }
    }, 285);
  }

  function updateRecording(gesture) {
    let panel = $("voice-state");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "voice-state";
      panel.className = "voice-state";
      panel.setAttribute("role", "status");
      composer.append(panel);
      const label = $("hold")?.querySelector("span");
      if (label) label.innerHTML = '<span class="wave" aria-hidden="true">' + '<i></i>'.repeat(24) + "</span>";
    }
    panel.classList.toggle("canceling", gesture.canceled);
    const next = gesture.canceled ? "<strong>松开取消</strong><small>下滑可继续</small>" : "<strong>我在听，请说话</strong><small>松开发送，上滑取消</small>";
    if (panel.innerHTML !== next) panel.innerHTML = next;
  }

  function finishVoice(event, interrupted = false) {
    const gesture = state.recording;
    if (!gesture || (event.pointerId !== undefined && event.pointerId !== gesture.id)) return;
    clearTimeout(gesture.timer);
    state.recording = null;
    if (gesture.recorder?.state === "recording") gesture.recorder.stop();
    gesture.stream?.getTracks().forEach(track => track.stop());
    $("voice-state")?.remove();
    $("hold")?.classList.remove("recording");
    const label = $("hold")?.querySelector("span");
    if (gesture.started && label) label.textContent = "按住 说话";
    if (!gesture.started) return;
    voiceResult = Date.now();
    if (gesture.canceled || interrupted) { toast("已取消语音输入"); return; }
    openLayer("voice", { message: gesture.error || (gesture.stream ? "录音体验已结束。请选择演示话术发送。" : "本次为模拟语音输入。请选择示例话术发送。") });
  }

  function updateQty(button) {
    const difference = Number(button.dataset.value);
    const context = button.dataset.context;
    if (context === "spec") {
      state.overlay.item.qty = Math.max(1, Math.min(D.maxQty, state.overlay.item.qty + difference));
      refreshLayer(button);
      return;
    }
    const key = Number(button.dataset.key);
    const row = state.cart.find(item => item.key === key);
    if (!row) return;
    try {
      commitCart({ type: "set_quantities", items: [{ key, qty: row.qty + difference }] });
    } catch (error) {
      toast(error.message);
      return;
    }
    paintCart();
    const next = [...view.querySelectorAll('[data-context="cart"]')].find(candidate => candidate.dataset.key === String(key) && candidate.dataset.value === String(difference) && !candidate.disabled);
    (next || view.querySelector(".cart-card-heading"))?.focus({ preventScroll: true });
  }

  function bindActions() {
    phone.addEventListener("click", event => {
      const button = event.target.closest("[data-act]");
      if (!button || button.disabled) return;
      const { act, value, source, key, id } = button.dataset;
      switch (act) {
        case "leave": toast("已在 AI Lucky 首页"); break;
        case "back": back(); break;
        case "search": navigate("search"); break;
        case "sound":
          state.sound = !state.sound;
          if (!state.sound && "speechSynthesis" in window) speechSynthesis.cancel();
          nav.innerHTML = navMarkup();
          toast(state.sound ? "声音已开启" : "声音已关闭");
          break;
        case "poke": {
          const mark = button.querySelector(".hero-tap");
          mark.innerHTML = icon("spark") + " 今天喝什么？";
          button.classList.remove("poked");
          void button.offsetWidth;
          button.classList.add("poked");
          mark.addEventListener("animationend", () => {
            button.classList.remove("poked");
            mark.textContent = "试试戳戳 Lucky 吧";
          }, { once: true });
          speak("你好，今天想喝点什么？");
          break;
        }
        case "motion": {
          state.motion = !state.motion;
          button.setAttribute("aria-pressed", !state.motion);
          const label = state.motion ? "暂停话题滚动" : "播放话题滚动";
          button.setAttribute("aria-label", label);
          button.title = label;
          button.innerHTML = icon(state.motion ? "pause" : "play");
          view.querySelector(".topic-rows")?.classList.toggle("paused", !state.motion);
          break;
        }
        case "prompt": if (state.overlay) closeLayer(false); send(value); break;
        case "history-use": state.search = value; submitSearch(); break;
        case "history-clear": openLayer("history"); break;
        case "history-confirm": state.history = []; writeHistory(); closeLayer(); render(); toast("搜索历史已清除"); break;
        case "ai-mode":
          state.ai = !state.ai;
          state.results = null;
          render();
          view.querySelector('[data-act="ai-mode"]')?.focus({ preventScroll: true });
          break;
        case "ask-search": state.ai = true; submitSearch(); break;
        case "voice-mode": state.input = "voice"; renderComposer(); $("hold")?.focus(); break;
        case "text-mode": state.input = "text"; renderComposer(); $("chat-input")?.focus(); break;
        case "voice-text":
          closeLayer(false);
          if (state.route === "home") { navigate("search"); $("search-input")?.focus(); }
          else { state.input = "text"; renderComposer(); $("chat-input")?.focus(); }
          break;
        case "voice-access":
          if (!voiceResult || Date.now() - voiceResult > 500) openLayer("voice");
          break;
        case "consent": openLayer("consent"); break;
        case "mic-pref": state.voiceMic = !state.voiceMic; refreshLayer(button); break;
        case "agree": state.consent = true; closeLayer(); renderComposer(); toast("已了解授权提示"); break;
        case "mode": if (state.mode !== value) openLayer("store", { mode: value, filter: "" }); break;
        case "store": openLayer("store", { mode: state.mode, filter: "" }); break;
        case "store-mode":
          state.overlay.mode = value;
          state.overlay.filter = "";
          refreshLayer(button);
          layer.querySelector(".sheet-body").scrollTop = 0;
          break;
        case "store-select":
          state.mode = state.overlay.mode;
          if (state.mode === "pickup") state.store = Number(value);
          else state.address = Number(value);
          closeLayer(false); render(); toast("取餐信息已更新");
          break;
        case "sample-address": openLayer("sample-address"); break;
        case "address-add": {
          let index = D.addresses.indexOf(value);
          if (index < 0) { D.addresses.push(value); index = D.addresses.length - 1; }
          state.address = index;
          state.mode = "delivery";
          closeLayer(false);
          render();
          toast("已添加模拟地址");
          break;
        }
        case "offers": openLayer("offers"); break;
        case "coupons": {
          const products = state.messages.find(message => message.id === Number(id))?.products;
          const items = products?.length ? products : state.cart.length ? state.cart : state.lastRecommendations;
          openLayer("coupons", { items });
          break;
        }
        case "edit": edit(source, key, id); break;
        case "add-cart": {
          const item = findRow(source, key, id);
          if (!item || source !== "message") break;
          try {
            commitCart({ type: "add_items", items: [{ ...item, qty: 1 }] });
            paintCart();
            toast("已加入购物车", "center");
          } catch (error) {
            toast(error.message);
          }
          break;
        }
        case "show-cart": {
          const current = state.messages.at(-1)?.id;
          if (state.liveCartId && state.liveCartId === current) { scrollToMessage(current, "instant"); break; }
          const messageId = cartReply("这是你的购物车，可以调整数量和规格。");
          render();
          view.querySelector(".cart-card-heading")?.focus({ preventScroll: true });
          scrollToMessage(messageId, "instant");
          break;
        }
        case "direct": {
          const item = findRow(source, key, id);
          if (!item || !["search", "library"].includes(source)) break;
          activateChat();
          const messageId = startCheckout([item]);
          render();
          scrollToMessage(messageId);
          break;
        }
        case "choose": state.overlay.item.selections[Number(key)] = Number(value); refreshLayer(button); break;
        case "qty": updateQty(button); break;
        case "spec-save": specSave(false); break;
        case "spec-order": specSave(true); break;
        case "checkout": {
          const messageId = startCheckout(null);
          render();
          if (messageId) {
            view.querySelector(".order-heading")?.focus({ preventScroll: true });
            scrollToMessage(messageId, "instant");
          }
          break;
        }
        case "order-collapse": {
          state.checkout.collapsed = !state.checkout.collapsed;
          render();
          view.querySelector('[data-act="order-collapse"]')?.focus({ preventScroll: true });
          break;
        }
        case "payment-method": openLayer("payment"); break;
        case "payment-select":
          state.payment = value;
          state.aiPayConsent = false;
          closeLayer(false);
          render();
          view.querySelector('[data-act="payment-method"]')?.focus({ preventScroll: true });
          toast("已切换为" + D.methods.find(method => method.id === value).name);
          break;
        case "ai-pay-info": openLayer("ai-pay-info"); break;
        case "pay": {
          const quote = paymentQuote();
          if (!quote) { toast("请先确认订单里的商品"); break; }
          openLayer("receipt", { status: "confirm", quote });
          break;
        }
        case "pay-success": simulatePayment(true); break;
        case "pay-fail": simulatePayment(false); break;
        case "speak-message": speak(state.messages.find(message => message.id === Number(id))?.text || "", true); break;
        case "retry": {
          const message = state.messages.find(entry => entry.id === Number(id));
          if (message) send(message.prompt, message.id);
          break;
        }
        case "feedback": {
          const message = state.messages.find(entry => entry.id === Number(id));
          const previous = message.feedback;
          message.feedback = previous === value ? "" : value;
          button.parentElement.querySelectorAll('[data-act="feedback"]').forEach(control => control.setAttribute("aria-pressed", control.dataset.value === message.feedback));
          toast(message.feedback ? "已记录你的反馈" : "已撤销反馈");
          break;
        }
        case "close": closeLayer(); break;
      }
    });

    phone.addEventListener("submit", event => {
      event.preventDefault();
      if (event.target.id === "search-form") submitSearch();
      if (event.target.id === "chat-form") send(state.draft);
    });

    phone.addEventListener("input", event => {
      const target = event.target;
      if (target.id === "search-input") {
        state.search = target.value;
        $("search-send").disabled = !state.search.trim();
      }
      if (target.id === "chat-input") {
        state.draft = target.value;
        composer.querySelector(".send-btn").disabled = !state.draft.trim() || state.busy;
      }
      if (target.id === "store-filter") {
        state.overlay.filter = target.value;
        const needle = target.value.trim().toLowerCase();
        layer.querySelectorAll('.nearby [data-act="store-select"]').forEach(button => {
          button.hidden = !button.textContent.toLowerCase().includes(needle);
        });
        const blank = ![...layer.querySelectorAll('.nearby [data-act="store-select"]')].some(button => !button.hidden);
        $("no-stores").hidden = !blank;
      }
      if (target.id === "ai-pay-consent") {
        state.aiPayConsent = target.checked;
        view.querySelector('[data-act="pay"]').disabled = !target.checked || checkoutItems().length === 0;
      }
    });

    phone.addEventListener("pointerdown", event => {
      if (event.target.closest("#hold")) {
        const control = $("hold");
        showVoice({ button: event.button, pointerId: event.pointerId, clientY: event.clientY, currentTarget: control });
        return;
      }
      if (event.target.closest(".grabber") || event.clientX - phone.getBoundingClientRect().left < 17) {
        pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId, sheet: Boolean(event.target.closest(".grabber")) };
      }
    });

    phone.addEventListener("pointermove", event => {
      const gesture = state.recording;
      if (!gesture?.started || gesture.id !== event.pointerId) return;
      gesture.canceled = gesture.y - event.clientY > 55;
      updateRecording(gesture);
    });

    phone.addEventListener("pointerup", event => {
      finishVoice(event);
      const from = pointerStart;
      pointerStart = null;
      if (!from || from.id !== event.pointerId) return;
      const dx = event.clientX - from.x, dy = event.clientY - from.y;
      if (from.sheet && dy > 55 && Math.abs(dx) < 50) closeLayer();
      if (!from.sheet && dx > 70 && Math.abs(dy) < 50) back();
    });
    phone.addEventListener("pointercancel", event => { finishVoice(event, true); pointerStart = null; });
    window.addEventListener("blur", () => finishVoice({}, true));

    phone.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        if (state.recording) finishVoice({}, true);
        else if (state.overlay) closeLayer();
        else if (document.activeElement?.matches("input")) document.activeElement.blur();
        else if (state.route !== "home") back();
        return;
      }
      if (event.key !== "Tab" || !state.overlay) return;
      const sheet = layer.querySelector(".sheet");
      const elements = [...sheet.querySelectorAll("input, button:not([disabled])")].filter(element => !element.hidden);
      const first = elements.at(0), last = elements.at(-1);
      const focused = document.activeElement;
      if (event.shiftKey && (focused === first || focused === sheet)) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first?.focus();
      }
    });

    function resizeViewport() {
      const vp = window.visualViewport;
      const keyboard = vp && window.innerWidth <= 530 && window.innerHeight - vp.height > 100 && vp.scale === 1;
      phone.classList.toggle("keyboard-open", Boolean(keyboard));
      if (keyboard) phone.style.setProperty("--visual-height", vp.height + "px");
      else phone.style.removeProperty("--visual-height");
      if (vp && matchMedia("(max-width: 530px)").matches) {
        const bounds = phone.getBoundingClientRect();
        phone.style.setProperty("--toast-x", vp.offsetLeft + vp.width / 2 - bounds.left + "px");
        phone.style.setProperty("--toast-y", vp.offsetTop + vp.height / 2 - bounds.top + "px");
      } else {
        phone.style.removeProperty("--toast-x");
        phone.style.removeProperty("--toast-y");
      }
    }

    window.visualViewport?.addEventListener("resize", resizeViewport);
    window.visualViewport?.addEventListener("scroll", resizeViewport);
    window.addEventListener("resize", updateChatTail);
    resizeViewport();
  }

  bindActions();
  navigate(bootRoute, true);
})();
