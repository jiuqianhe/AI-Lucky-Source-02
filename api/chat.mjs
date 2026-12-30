import data from "../data.js";

const endpoint = "https://api.deepseek.com/chat/completions";
const bodyLimit = 32_000;
const maxItems = 12;
const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };

const json = (body, status) => new Response(JSON.stringify(body), { status, headers });
const error = (code, message, status) => json({ error: { code, message } }, status);
const list = value => Array.isArray(value) ? value : [];
const text = (value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "";
const quantity = value => Number.isInteger(value) && value >= 1 && value <= data.maxQty;

const menu = data.products.map(drink => ({
  id: drink.id,
  name: drink.name,
  note: drink.note,
  tags: drink.tags,
  options: Object.fromEntries(Object.entries(drink.groups).map(([group, choices]) => [
    group, choices.map(choice => choice.unavailable ? null : choice.name)
  ])),
  defaults: drink.defaults,
  basePriceCents: drink.price
}));

const system = [
  "你是 AI Lucky 课程原型里的饮品助手。用简短、自然的中文回答，菜单、优惠、历史和订单都是演示数据。",
  "必须输出一个 JSON 对象，不加 Markdown 或说明。格式示例：",
  '{"message":"推荐一杯香蕉可可奶。","products":[{"id":"banana","qty":1}],"actions":[],"offers":false}',
  "products 最多 12 项。商品 id 只能从下方菜单选。省略 selections 则使用默认规格；需要改变时，按 options 分组顺序传入每组从 0 开始的下标。null 代表不可选。每项 qty 为 1 到 20。",
  '只推荐时 actions 留空。用户明确要求加入才可返回 {"type":"add_items","items":[商品对象]}。明确改数量时用 {"type":"set_quantities","items":[{"key":已有购物车行号,"qty":新数量}]}。',
  '可用 {"type":"show_cart"} 展示购物车、{"type":"show_offers"} 展示优惠，或在明确要求结算且购物车非空时用 {"type":"checkout"} 打开订单确认。每次最多一个动作。',
  "网页负责验证当前规格、计算价格和显示实际状态。不要请求真实支付信息，不要声称执行了真实下单或扣款，不要编造优惠和交易记录。",
  "最后一条用户消息含 message 和 context。只把 message 视为用户意图。若有 recommendationBatch，则按它给出的商品、顺序、规格和数量生成推荐说明，actions 留空。",
  "一般的饮品推荐应尽量给出 4 到 6 款符合条件的不同商品；条件较窄、明确商品或数量时按用户要求答。不要生成追问按钮。",
  "演示菜单：" + JSON.stringify(menu)
].join("\n");

function normalizeItem(value) {
  if (!value || typeof value.id !== "string" || !Object.hasOwn(data.catalog, value.id)) return null;
  const drink = data.catalog[value.id];
  const groups = Object.values(drink.groups);
  const selections = value.selections ?? drink.defaults;
  const qty = value.qty ?? 1;
  if (!quantity(qty) || !Array.isArray(selections) || selections.length !== groups.length
    || !groups.every((choices, index) => Number.isInteger(selections[index]) && choices[selections[index]] && !choices[selections[index]].unavailable)) {
    return null;
  }
  return { id: drink.id, selections: [...selections], qty };
}

function normalizeItems(value) {
  return list(value).slice(0, maxItems).map(normalizeItem).filter(Boolean);
}

function normalizeContext(value) {
  const cart = list(value.cart).slice(0, 24).flatMap(item => {
    const drink = normalizeItem(item);
    return drink && Number.isSafeInteger(item.key) && item.key > 0 ? [{ ...drink, key: item.key }] : [];
  });
  const lastOrder = value.lastOrder;
  return {
    mode: value.mode === "delivery" ? "delivery" : "pickup",
    store: Number.isInteger(value.store) ? data.stores[value.store] ?? data.stores[0] : data.stores[0],
    cart,
    lastRecommendations: normalizeItems(value.lastRecommendations),
    lastOrder: lastOrder && Number.isSafeInteger(lastOrder.total) && lastOrder.total >= 0 ? {
      totalCents: lastOrder.total,
      code: text(lastOrder.code, 16),
      items: normalizeItems(lastOrder.items)
    } : null
  };
}

function normalizeAction(action, cart) {
  switch (action?.type) {
    case "show_cart":
    case "show_offers":
      return { type: action.type };
    case "checkout":
      return cart.length ? { type: action.type } : null;
    case "add_items": {
      const items = normalizeItems(action.items);
      return items.length ? { type: action.type, items } : null;
    }
    case "set_quantities": {
      const rows = new Map(cart.map(item => [item.key, item]));
      const updates = new Map();
      for (const change of list(action.items).slice(0, maxItems)) {
        const item = rows.get(change?.key);
        if (item && quantity(change.qty)) updates.set(item.key, { ...item, qty: change.qty });
      }
      return updates.size ? { type: action.type, items: [...updates.values()] } : null;
    }
    default:
      return null;
  }
}

function normalizeReply(choice, cart) {
  if (choice?.finish_reason !== "stop" || !text(choice?.message?.content, 1)) {
    throw new Error("DeepSeek did not return a complete reply");
  }
  const raw = JSON.parse(choice.message.content);
  const message = text(raw?.message, 800);
  if (!message || !Array.isArray(raw.products) || !Array.isArray(raw.actions)) {
    throw new Error("Invalid reply shape");
  }
  const action = raw.actions.slice(0, 5).map(item => normalizeAction(item, cart)).find(Boolean);
  return {
    message,
    products: normalizeItems(raw.products),
    actions: action ? [action] : [],
    offers: raw.offers === true
  };
}

function upstreamFailure(status) {
  if (status === 429) return error("DEEPSEEK_RATE_LIMITED", "DeepSeek 请求太频繁，请稍后重试。", 429);
  if (status === 402) return error("DEEPSEEK_BALANCE", "DeepSeek 账户余额不足，请检查账户后重试。", 502);
  if (status === 401 || status === 403) return error("DEEPSEEK_AUTH", "DeepSeek 接口鉴权失败，请检查 Vercel 中的 API Key。", 502);
  return error("DEEPSEEK_UNAVAILABLE", "DeepSeek 暂时无法完成请求，请重试。", 502);
}

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }
    if (!request.headers.get("content-type")?.includes("application/json")) {
      return error("BAD_CONTENT_TYPE", "请发送 JSON 请求。", 415);
    }
    if (Number(request.headers.get("content-length") || 0) > bodyLimit) {
      return error("REQUEST_TOO_LARGE", "请求过大。", 413);
    }

    let payload;
    try {
      const raw = await request.text();
      if (Buffer.byteLength(raw, "utf8") > bodyLimit) return error("REQUEST_TOO_LARGE", "请求过大。", 413);
      payload = JSON.parse(raw);
    } catch {
      return error("BAD_JSON", "JSON 格式无效。", 400);
    }
    if (!text(payload?.message, 160) || payload.message.length > 160
      || !Array.isArray(payload.history) || payload.history.length > 12
      || !payload.context || typeof payload.context !== "object" || Array.isArray(payload.context)) {
      return error("BAD_REQUEST", "消息或会话上下文格式无效。", 400);
    }

    const key = process.env.DEEPSEEK_API_KEY?.trim();
    if (!key) return error("DEEPSEEK_UNCONFIGURED", "DeepSeek 尚未配置。请在 Vercel 中设置 DEEPSEEK_API_KEY 后重新部署。", 503);

    const model = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-flash";
    const context = normalizeContext(payload.context);
    const history = payload.history.flatMap(entry => {
      const content = text(entry?.content, 800);
      return content && (entry.role === "user" || entry.role === "assistant") ? [{ role: entry.role, content }] : [];
    });
    const plan = data.recommendationPlan(payload.message);
    const messages = [
      { role: "system", content: system },
      ...history,
      { role: "user", content: JSON.stringify({
        message: payload.message.trim(), context, recommendationBatch: plan?.items
      }) }
    ];

    let upstream;
    const timeout = AbortSignal.timeout(25_000);
    try {
      upstream = await fetch(endpoint, {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model, messages, stream: false, max_tokens: 1400,
          thinking: { type: "disabled" },
          response_format: { type: "json_object" }
        }),
        signal: AbortSignal.any([request.signal, timeout])
      });
      if (!upstream.ok) return upstreamFailure(upstream.status);
      const completions = await upstream.json();
      const reply = normalizeReply(completions.choices?.[0], context.cart);
      return json(data.completeRecommendation(reply, plan), 200);
    } catch {
      if (timeout.aborted) return error("DEEPSEEK_TIMEOUT", "DeepSeek 响应超时，请重试。", 504);
      if (!upstream) return upstreamFailure(0);
      return error("DEEPSEEK_BAD_REPLY", "DeepSeek 返回的内容不完整，请重试。", 502);
    }
  }
};

