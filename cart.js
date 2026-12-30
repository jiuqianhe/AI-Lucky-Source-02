"use strict";

const luckyCart = (D => {
  const clean = text => text.normalize("NFKC").replace(/\s/g, "");
  const names = new Map(D.products.map(drink => [clean(drink.name), drink.id]));
  const digits = "零一二三四五六七八九";
  const numberPattern = "[0-9零一二两三四五六七八九十]+";
  const countPrefix = new RegExp("^(" + numberPattern + ")杯");
  const countSuffix = new RegExp("(" + numberPattern + ")杯$");
  const readOnly = { kind: "read" };
  const clarify = message => ({ kind: "clarify", message });
  const plan = (type, payload = {}) => ({ kind: "action", action: { type, ...payload } });
  const copy = ({ selections, ...item }) => ({ ...item, selections: [...selections] });
  const validVersion = request => typeof request.requestId === "string" && /^[a-z0-9-]{1,48}$/i.test(request.requestId)
    && Number.isSafeInteger(request.cartRevision) && request.cartRevision >= 0;
  const sameSku = (a, b) => a.id === b.id && a.selections.length === b.selections.length
    && a.selections.every((choice, index) => choice === b.selections[index]);

  function count(value) {
    if (/^\d+$/.test(value)) return Number(value);
    const normalized = value.replaceAll("两", "二");
    if (normalized.length === 1 && normalized !== "十") return digits.indexOf(normalized);
    const parts = normalized.split("十");
    if (parts.length !== 2 || parts.some(part => part.length > 1 || (part && !digits.includes(part)))) return -1;
    return (parts[0] ? digits.indexOf(parts[0]) : 1) * 10 + (parts[1] ? digits.indexOf(parts[1]) : 0);
  }

  function validItem(item) {
    if (!item || typeof item.id !== "string" || !Object.hasOwn(D.catalog, item.id)
      || !Number.isInteger(item.qty) || item.qty < 1 || item.qty > D.maxQty || !Array.isArray(item.selections)) return false;
    const groups = Object.values(D.catalog[item.id].groups);
    return item.selections.length === groups.length && groups.every((options, group) => {
      const index = item.selections[group];
      return Number.isInteger(index) && options[index] && !options[index].unavailable;
    });
  }

  function itemRequest(raw) {
    const value = raw.replace(/[。!！?？]+$/, "");
    const prefix = value.match(countPrefix);
    const suffix = prefix ? null : value.match(countSuffix);
    const amount = prefix || suffix;
    let drinkName = prefix ? value.slice(prefix[0].length) : suffix ? value.slice(0, -suffix[0].length) : value;
    let temperature = "";
    if (!names.has(drinkName)) {
      const marked = drinkName.match(/^(冰|热)(.+)$/) || drinkName.match(/^(.+)[(（](冰|热)[)）]$/);
      if (marked) {
        [temperature, drinkName] = /^[冰热]$/.test(marked[1]) ? [marked[1], marked[2]] : [marked[2], marked[1]];
      }
    }
    const id = names.get(drinkName);
    if (!id) return null;
    const qty = amount ? count(amount[1]) : null;
    if (qty !== null && (!Number.isInteger(qty) || qty < 1 || qty > D.maxQty)) return null;
    const option = temperature ? D.catalog[id].groups["温度"]?.findIndex(choice => choice.name === temperature && !choice.unavailable) : -1;
    if (temperature && !(option >= 0)) return null;
    const item = D.pick(id, qty ?? 1, temperature ? { "温度": option } : {});
    return { item, qty, temperature };
  }

  function existing(cart, phrase) {
    const requested = itemRequest(phrase);
    if (!requested || requested.qty !== null) return null;
    const rows = cart.filter(row => row.id === requested.item.id
      && (!requested.temperature || D.selectedOptions(row).some(option => option.name === requested.temperature)));
    return rows.length === 1 ? rows[0] : null;
  }

  function interpret(message, cart) {
    const input = clean(message).replace(/[。!！?？]+$/, "");
    const query = input.replace(/^(?:请)?(?:帮我|给我|麻烦)?/, "");
    if (/推荐|有没有|还有什么|还有其他|哪款|想看看|换一批|想了解|别加|不要加|不用加|不要下单|不要买|别下单|先不|不下单/.test(query)) return readOnly;
    if (/^(?:(?:查看|打开|看看)(?:我的)?购物[车篮]|购物[车篮](?:里有什么)?|我加了哪些)$/.test(query)) return plan("show_cart");
    if (/^(?:去下单|确认下单|帮我下单|买单|结算(?:购物车)?|把购物车(?:里)?的(?:都)?结算)$/.test(query)) return plan("checkout");
    if (/^(?:查看我的优惠券|我的专属优惠|9\.9点击立刻使用)$/.test(query)) return plan("show_offers");

    const target = query.replace(/^把/, "").replace(/^(?:我的)?购物车(?:里|中)?的?/, "");
    const ambiguousRow = "请说清要调整购物车里的哪一杯。如果同款有多个规格，请一并说明冰或热，或直接在购物车里编辑。";
    const replacement = target.match(/^(.+?)(?:换成|替换为|替换成|换为)(.+)$/);
    if (replacement) {
      const row = existing(cart, replacement[1]);
      const request = itemRequest(replacement[2]);
      if (!row || !request) return clarify(ambiguousRow);
      return plan("replace_item", { key: row.key, item: { ...request.item, qty: request.qty ?? row.qty } });
    }

    const set = target.match(new RegExp("^(.+?)(?:的数量)?(?:改成|改为|调整为|调到|设为)(" + numberPattern + ")杯$"));
    if (set) {
      const row = existing(cart, set[1]);
      const qty = count(set[2]);
      if (!row) return clarify(ambiguousRow);
      if (!Number.isInteger(qty) || qty < 0 || qty > D.maxQty) return clarify("请说出有效的杯数，或在购物车里直接调整。");
      return plan("set_quantities", { items: [{ key: row.key, qty }] });
    }

    const removal = target.match(/^(?:删除|删掉|移除|去掉|拿掉)(.+)$/) || target.match(/^(.+?)(?:删掉|移除|不要了|去掉)$/);
    if (removal) {
      const row = existing(cart, removal[1].replace(/^(?:我的)?购物车(?:里|中)?的?/, ""));
      return row ? plan("remove_item", { key: row.key }) : clarify(ambiguousRow);
    }
    const decrease = target.match(new RegExp("^(.+?)(?:减|少|减少)(" + numberPattern + ")杯$"));
    if (decrease) {
      const row = existing(cart, decrease[1]);
      const qty = count(decrease[2]);
      if (!row) return clarify(ambiguousRow);
      if (!Number.isInteger(qty) || qty < 1 || qty > row.qty) return clarify("减少的杯数超过了当前数量，请核对一下。");
      return plan("set_quantities", { items: [{ key: row.key, qty: row.qty - qty }] });
    }

    const addVerb = /^(?:再(?:来|加|要|买|点)|来|加购|加入|加|要买|要点|要|买|点)/;
    const toCart = /(?:加入|加进|加到|放入|放进|放到)(?:我的)?购物车$/;
    if (!addVerb.test(query) && !toCart.test(query)) return readOnly;
    if (!/[杯]/.test(query) && !toCart.test(query)) return readOnly;
    if (!/[杯]/.test(query) && !/(?:咖啡|奶|茶|拿铁|美式|橘)/.test(query)) return readOnly;
    const clauses = query.replace(/^把/, "").replace(toCart, "").split(/[、,;和及+]+/);
    const requested = clauses.map(clause => itemRequest(clause.replace(addVerb, "")));
    if (requested.some(part => !part || part.qty === null)) {
      return clarify("请确认每种饮品的名称和杯数。我会等全部确认后一起加入购物车。");
    }
    return plan("add_items", { items: requested.map(part => part.item) });
  }

  function apply(rows, action, newKey = () => undefined) {
    const draft = rows.map(copy);
    const isCount = qty => Number.isInteger(qty) && qty >= 0 && qty <= D.maxQty;
    const invalid = () => { throw new Error("商品、规格或数量无效，请重新确认。"); };
    const rowIndex = key => {
      const index = draft.findIndex(row => row.key === key);
      if (index < 0) throw new Error("这杯饮品已不在购物车，请重新确认。");
      return index;
    };

    function merge(item, originalKey) {
      if (!validItem(item)) invalid();
      const previous = draft.find(row => sameSku(row, item));
      if (!previous) { draft.push({ ...copy(item), key: originalKey }); return; }
      if (previous.qty + item.qty > D.maxQty) throw new Error("同款同规格最多 " + D.maxQty + " 杯，请调整数量后再试。");
      previous.qty += item.qty;
    }

    switch (action.type) {
      case "add_items":
        if (!Array.isArray(action.items) || !action.items.length) invalid();
        action.items.forEach(item => merge(item));
        break;
      case "set_quantities":
        if (!Array.isArray(action.items) || !action.items.length) invalid();
        for (const { key, qty } of action.items) {
          const index = rowIndex(key);
          if (!isCount(qty)) invalid();
          if (qty === 0) draft.splice(index, 1);
          else draft[index].qty = qty;
        }
        break;
      case "remove_item":
        draft.splice(rowIndex(action.key), 1);
        break;
      case "update_spec":
      case "replace_item": {
        const index = rowIndex(action.key);
        const previous = draft[index];
        if (!validItem(action.item) || (action.type === "update_spec" && previous.id !== action.item.id)) invalid();
        const item = { ...copy(action.item), key: previous.key };
        const duplicate = draft.some((row, candidate) => candidate !== index && sameSku(row, item));
        if (duplicate) {
          draft.splice(index, 1);
          merge(item);
        } else {
          draft[index] = item;
        }
        break;
      }
      default:
        invalid();
    }
    return draft.map(row => row.key === undefined ? { ...row, key: newKey() } : row);
  }

  const writes = new Set(["add_items", "set_quantities", "remove_item", "replace_item", "update_spec"]);

  function responseFor(reply, request, cart) {
    const intent = interpret(request.message, cart);
    const metadata = { requestId: request.requestId, cartRevision: request.cartRevision };
    if (intent.kind === "clarify") return { ...metadata, message: intent.message, products: [], actions: [] };
    if (intent.kind === "action" && validVersion(request)) {
      try {
        if (writes.has(intent.action.type)) apply(cart, intent.action);
      } catch (error) {
        return { ...metadata, message: error.message, products: [], actions: [] };
      }
      return { ...metadata, message: reply.message, products: [], actions: [intent.action] };
    }
    const claimsWrite = /(?:已|已经)(?:经|帮你|为你|将|把|给你|成功|为您|给您|替你|自动){0,4}.{0,24}(?:加购|加[入进到至]|放[入进到]|下单|结算|支付|付款|删除|移除|替换|改成|更新|清空)/.test(reply.message);
    const message = reply.actions?.length || claimsWrite
      ? reply.products?.length ? "给你找到了这些饮品，可以查看规格，再选你想加购的饮品。" : "你可以继续告诉我想喝什么，或说清楚要加购的饮品和杯数。"
      : reply.message;
    return { ...reply, ...metadata, message, actions: [] };
  }

  return { interpret, responseFor, apply, validItem, validVersion, sameSku, writes, copy };
})(typeof module === "object" && module.exports ? require("./data.js") : window.LuckyData);

if (typeof module === "object" && module.exports) {
  module.exports = luckyCart;
} else {
  window.LuckyCart = luckyCart;
}
