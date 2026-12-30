"use strict";

window.LuckyChat = (() => {
  const { pick, catalog, products, money } = window.LuckyData;
  const usesDeepSeek = ["http:", "https:"].includes(location.protocol);
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const newest = ["orange-latte", "tiger", "banana", "jasmine", "orange-tea"];

  function search(text) {
    const query = text.toLowerCase().replace(/\s/g, "").replace(/^(?:我想要|我要买|我要|想喝|来一杯|下单)/, "");
    if (!query) return [];
    if (/无咖啡|不含咖啡|无咖啡因/.test(query)) return products.filter(item => item.tags.includes("caffeine-free"));
    if (/小黑杯|soe/.test(query)) return [catalog.americano];
    if (/黄油/.test(query)) return [catalog.butter];
    return products.filter(item => (item.name + item.note).toLowerCase().replace(/\s/g, "").includes(query));
  }

  function local(request) {
    const text = request.message.replace(/\s/g, "");
    const { cart, lastRecommendations, lastOrder } = request.context;
    const recommend = (ids, message) => ({ message, products: ids.map(id => pick(id)), actions: [] });
    const action = (message, type, details = {}) => ({ message, products: [], actions: [{ type, ...details }] });
    const suggest = (message, suggestions) => ({ message, products: [], actions: [], suggestions });
    if (/测试失败|演示重试/.test(text) && !request.retry) {
      throw new Error("推荐暂时没有加载出来。请重试。");
    }
    if (/购物车|购物篮/.test(text) && !/加入|加进/.test(text)) {
      return action(cart.length ? "这是你当前的购物车，可以继续换规格或调整数量。" : "购物车还是空的，先试试推荐饮品吧。", "show_cart");
    }
    if (/优惠券|专属优惠|9\.9|百大卡/.test(text)) {
      return action("演示中有按商品计算的优惠，结算时会自动显示优惠额。", "show_offers");
    }
    if (/一共花|总共花|总共花|消费记录|花了多少/.test(text)) {
      return suggest("演示消费记录共 " + money(4780 + (lastOrder?.total || 0)) + "，包含两笔示例订单及最近一笔模拟支付。", ["老样子，再来一单", "推荐人气新品"]);
    }
    if (/套餐|周边/.test(text)) return suggest("可以试试双杯搭配。先选饮品，再按需要调整杯型和数量。", ["推荐两杯咖啡", "推荐人气新品"]);
    if (/能帮|怎么用/.test(text)) return suggest("我可以按口味推荐、修改规格、加购和准备模拟订单。", ["推荐不含咖啡的饮品", "推荐人气新品"]);
    if (/老样子|再来一单/.test(text)) {
      const items = lastOrder?.items?.length ? lastOrder.items : [pick("coconut")];
      return { message: "这里是上一次的饮品，可以直接下单或先改规格。", products: items, actions: [] };
    }
    if (/订单状态|取餐码/.test(text)) {
      return suggest(lastOrder ? "最近一笔模拟订单已完成，取餐码 " + lastOrder.code + "。" : "还没有完成的模拟订单。", ["推荐人气新品"]);
    }
    if (/上面|上述|都要/.test(text) && /都要|两杯|[2二]杯/.test(text)) {
      const targets = cart.length ? cart.slice(-2) : lastRecommendations.slice(0, 2);
      if (targets.length) return action("已调整上面的饮品，请核对数量与规格。", "set_quantities", { items: targets.map(item => ({ ...item, qty: /每.*两杯|两杯都要/.test(text) ? Math.max(item.qty, 2) : item.qty })) });
    }
    if (/去下单|确认下单|帮我下单|买单|结算/.test(text) && cart.length) {
      return action("已经整理好订单，请核对商品和取餐方式。", "checkout");
    }
    if (/五杯|5杯/.test(text) && /冷|冰|热/.test(text)) {
      return { message: "搭配好 3 杯冰饮与 2 杯热饮了。可以逐杯调整，再一起下单。", products: [pick("americano"), pick("double"), pick("lemon-coffee"), pick("apple"), pick("orange-latte")], actions: [], suggestions: ["热的不要美式，换成拿铁", "把这一组加入购物车"] };
    }
    if (/换成拿铁|热的不要美式/.test(text)) {
      const coffeeItems = lastRecommendations.length ? lastRecommendations : [pick("americano"), pick("double"), pick("lemon-coffee"), pick("apple"), pick("orange-latte")];
      const items = coffeeItems.map(item => catalog[item.id].tags.includes("americano") && window.LuckyData.selectedOptions(item).some(option => option.name === "热") ? pick("latte", item.qty) : item);
      return action("热美式已替换为拿铁，其他饮品照旧。请核对购物车。", "add_items", { items });
    }
    if (/这一组|上面.*加入/.test(text) && lastRecommendations.length) {
      return action("已把这组饮品加入购物车。", "add_items", { items: lastRecommendations });
    }
    if (/不喜欢橙|不要橙|不要柑橘|别的推荐/.test(text)) {
      return recommend(["coconut", "butter", "floral"], "给你换三杯不带橙味的拿铁，有清甜生椰、烘烤奶香和茉莉花香。");
    }
    if (/再要一杯|再加一杯|加一杯|加入|帮我加/.test(text)) {
      const named = products.find(item => text.includes(item.name.replace(/\s/g, "")));
      const id = named?.id || (/热/.test(text) ? "banana" : /清新|清爽|清新的/.test(text) ? "lemon" : "coconut");
      const groups = catalog[id].groups;
      const hot = groups["温度"]?.findIndex(choice => choice.name === "热" && !choice.unavailable);
      const changes = /热/.test(text) && hot >= 0 ? { "温度": hot } : {};
      const items = [pick(id, 1, changes)];
      if (/热.*推荐/.test(text) && !named) items.push(pick("orange-latte"));
      return action("已为你加上" + items.map(item => catalog[item.id].name).join("和") + "，可以在卡片里调整。", "add_items", { items });
    }
    if (/不含咖啡|无咖啡|怕睡|无咖啡因/.test(text)) {
      return recommend(["banana", "winter-milk"], "这两杯不含咖啡，分别是香蕉可可奶和热的木薯炖奶。");
    }
    if (/冬至|五养/.test(text)) return recommend(["winter-milk", "winter-latte"], "冬日想喝热的，可以试试木薯炖奶或谷物风味的拿铁。");
    if (/生椰/.test(text)) return recommend(["coconut"], "生椰拿铁在这里，可以按口味换糖度和温度。");
    if (/果茶|果蔬|清爽|清新/.test(text)) return recommend(["grape", "lemon", "jasmine"], "推荐三杯清爽的饮品，甜度可以再调。");
    if (/人气|新品|有什么|招牌|推荐咖啡/.test(text)) {
      return { ...recommend(newest, "给你挑了 5 款新品和人气饮品。可以先看看风味，再按口味编辑规格。"), offers: true };
    }
    if (/开工|聚餐|八杯|8杯/.test(text)) {
      return { message: "为聚餐配了 8 杯示例饮品，支持逐项编辑。", products: [pick("americano", 3), pick("coconut", 3), pick("banana", 2)], actions: [], suggestions: ["把这一组加入购物车"] };
    }
    const results = search(text);
    if (results.length) return recommend(results.slice(0, 5).map(item => item.id), "找到了这些饮品，点规格就可以定制。");
    return suggest("可以告诉我想喝热的、清爽的，还是不含咖啡的。也可以直接试试下面的示例。", ["推荐人气新品", "推荐不含咖啡的饮品", "再要一杯清新的"]);
  }

  async function send(request, onStage = () => {}) {
    onStage("正在理解你的需求");
    if (usesDeepSeek) {
      onStage("正在等待 DeepSeek 回复");
      return sendRemote(request);
    }
    await sleep(420);
    onStage("正在查看饮品和规格");
    await sleep(500);
    onStage("正在整理回复");
    await sleep(420);
    return local(request);
  }

  async function sendRemote(request) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 31_000);
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request), signal: controller.signal
      });
      if (response.status === 404 || response.status === 405 || response.status === 501) {
        throw new Error("找不到 DeepSeek 服务。请通过 Vercel 或 vercel dev 打开项目。");
      }
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "DeepSeek 暂时无法回复，请重试。");
      if (typeof result?.message !== "string" || !Array.isArray(result.products) || !Array.isArray(result.actions)) {
        throw new Error("DeepSeek 回复格式异常，请重试。");
      }
      return result;
    } catch (error) {
      if (error.name === "AbortError") throw new Error("DeepSeek 响应超时，请重试。");
      if (error instanceof TypeError) throw new Error("暂时无法连接 DeepSeek，请检查网络后重试。");
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  return { send, search, usesDeepSeek };
})();
