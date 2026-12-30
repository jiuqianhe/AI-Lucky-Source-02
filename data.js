"use strict";

const luckyData = (() => {
  const option = (name, extra = 0, unavailable = false) => ({ name, extra, unavailable });
  const size = [option("大杯"), option("超大杯", 300)];
  const temp = [option("冰"), option("热")];
  const sugar = ["标准甜", "少少甜", "微甜", "不另外加糖"].map(name => option(name));
  const milk = [option("牛奶"), option("燕麦奶", 200)];
  const topping = [option("不含爆珠"), option("燕麦爆珠", 150)];
  const coffee = { "杯型": size, "温度": temp, "糖度": sugar, "奶基": milk };

  function product(id, name, image, price, original, note, groups, defaults, tags = []) {
    return { id, name, image, price, original, note, groups, defaults, tags };
  }

  const products = [
    product("orange-latte", "褚橙拿铁", "orange-latte", 1390, 2100, "柑橘果香 · 醇厚拿铁", coffee, [0, 1, 0, 0], ["orange", "coffee"]),
    product("tiger", "虎斑橘", "tiger", 1390, 2200, "绵密奶盖 · 橘皮清香", { "杯型": [option("特调杯")], "温度": [option("冰"), option("热", 0, true)], "咖啡豆": [option("深烘拼配")], "糖度": sugar, "奶基": [option("牛奶")] }, [0, 0, 0, 1, 0], ["orange", "coffee"]),
    product("banana", "香蕉可可奶", "banana", 1290, 2100, "香蕉与可可 · 不含咖啡", { ...coffee, "小料": topping }, [1, 0, 2, 0, 0], ["no-coffee"]),
    product("jasmine", "橙 C 茉莉冰奶", "jasmine", 990, 1800, "茉莉花香 · 清爽橙乳", { "杯型": [option("大杯")], "温度": [option("冰"), option("热", 0, true)], "糖度": sugar, "茶底": [option("茉莉花香"), option("去茶底")] }, [0, 0, 3, 0], ["orange", "tea"]),
    product("winter-latte", "冬至五养拿铁", "winter-latte", 1290, 2000, "暖冬限定 · 谷物咖啡香", { "杯型": size, "温度": temp, "咖啡豆": [option("深烘拼配")], "浓度": [option("默认浓度")], "糖度": sugar }, [0, 1, 0, 0, 2], ["coffee", "winter"]),
    product("winter-milk", "冬至五养木薯炖奶", "winter-milk", 1590, 2300, "温热炖奶 · 软糯木薯", { "杯型": [option("暖炖杯")], "温度": [option("热")], "糖度": [option("不另外加糖"), option("微甜")], "奶量": [option("单份奶")], "奶基": [option("黑芝麻奶")], "小料": [option("三倍木薯"), option("单份木薯")] }, [0, 0, 0, 0, 0, 0], ["winter", "no-coffee"]),
    product("tapioca-peach-milk", "木薯桃胶炖奶", "tapioca-peach-milk", 1490, 2100, "木薯桃胶 · 热牛奶", { "杯型": [option("暖炖杯")], "温度": [option("热")], "糖度": [option("不另外加糖")], "奶基": [option("牛奶")], "小料": [option("三倍木薯")] }, [0, 0, 0, 0, 0], ["winter", "no-coffee"]),
    product("coconut", "生椰拿铁", "coconut", 1600, 2300, "清甜生椰 · 经典搭配", { ...coffee, "奶基": [option("椰乳")] }, [0, 0, 2, 0], ["coffee", "coconut"]),
    product("americano", "标准美式", "americano", 990, 1700, "干净明亮 · 咖啡香气", { "杯型": size, "温度": temp, "咖啡豆": [option("意式拼配"), option("深烘拼配"), option("SOE 小黑杯", 300)], "糖度": [option("不另外加糖")] }, [0, 0, 0, 0], ["coffee", "americano"]),
    product("grape", "羽衣葡萄果茶", "grape", 1190, 1800, "水果清香 · 清爽轻盈", { "杯型": size, "温度": [option("冰")], "糖度": sugar, "茶底": [option("茉莉花香")] }, [0, 0, 2, 0], ["tea"]),
    product("lemon", "柠檬茉莉冰奶", "jasmine", 990, 1800, "柠檬果香 · 冰爽茉莉", { "杯型": size, "温度": [option("冰")], "糖度": sugar, "茶底": [option("茉莉花香")] }, [0, 0, 1, 0], ["tea"]),
    product("butter", "小黄油拿铁", "butter", 1600, 2100, "烘烤奶香 · 柔和拿铁", coffee, [0, 1, 2, 0], ["coffee"]),
    product("floral", "茉莉花香拿铁", "latte", 1390, 1800, "茉莉尾韵 · 热拿铁", coffee, [0, 1, 3, 0], ["coffee"]),
    product("double", "加浓澳美", "americano", 2000, 2300, "深烘拼配 · 无奶", { "杯型": size, "温度": temp, "咖啡豆": [option("深烘拼配")], "糖度": [option("不另外加糖")] }, [1, 0, 0, 0], ["coffee", "americano"]),
    product("lemon-coffee", "柠 C 美式", "lemon-coffee", 1490, 2500, "柠檬果香 · 气泡美式", { "杯型": size, "温度": [option("冰")], "糖度": sugar }, [1, 0, 1], ["coffee", "americano"]),
    product("apple", "苹果肉桂美式", "apple", 1050, 2000, "温热肉桂 · 苹果香气", { "杯型": size, "温度": temp, "糖度": sugar }, [0, 1, 2], ["coffee", "americano"]),
    product("latte", "拿铁", "latte", 1390, 1700, "柔和牛奶 · 经典意式", coffee, [0, 1, 3, 0], ["coffee"]),
    product("orange-tea", "鲜橙茉莉冰茶", "orange-tea", 750, 1800, "鲜橙与茉莉 · 清新冰茶", { "杯型": size, "温度": [option("冰")], "糖度": sugar, "茶底": [option("茉莉花香")] }, [1, 0, 1, 0], ["tea", "orange"])
  ];

  const catalog = Object.fromEntries(products.map(drink => [drink.id, drink]));
  const pick = (id, qty = 1, overrides = {}) => {
    const item = catalog[id];
    const selections = Object.keys(item.groups).map((name, index) => overrides[name] ?? item.defaults[index]);
    return { id, selections, qty };
  };
  const selectedOptions = item => Object.values(catalog[item.id].groups).map((options, index) => options[item.selections[index]]);
  const unitExtra = item => selectedOptions(item).reduce((sum, choice) => sum + choice.extra, 0);
  const price = item => catalog[item.id].price + unitExtra(item);
  const original = item => catalog[item.id].original + unitExtra(item);
  const summary = item => selectedOptions(item).map(choice => choice.name).join(" / ");
  const amount = cents => (cents / 100).toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
  const money = cents => "¥" + amount(cents);
  const totals = (items, mode) => {
    const count = items.reduce((sum, item) => sum + item.qty, 0);
    const list = items.reduce((sum, item) => sum + original(item) * item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + price(item) * item.qty, 0);
    const delivery = count && mode === "delivery" ? 500 : 0;
    return { count, list, subtotal, discount: list - subtotal, delivery, due: subtotal + delivery };
  };

  const featured = ["orange-latte", "tiger", "banana", "jasmine", "orange-tea"];
  const winter = ["winter-milk", "tapioca-peach-milk", "winter-latte"];
  const noCoffee = ["banana", "winter-milk", "tapioca-peach-milk"];
  const refreshing = ["grape", "lemon", "jasmine", "orange-tea"];

  function recommendationPlan(input) {
    const query = input.replace(/\s/g, "");
    const plan = (ids, message, temperature = "") => {
      const items = ids.flatMap(id => {
        if (!temperature) return [pick(id)];
        const option = catalog[id].groups["温度"]?.findIndex(choice => choice.name === temperature && !choice.unavailable);
        return option >= 0 ? [pick(id, 1, { "温度": option })] : [];
      });
      return items.length ? { items, message } : null;
    };
    if (/购物车|结算|下单|优惠券|订单|都要|换成|只要|仅要|只喝|只推荐|不要推荐|[0-9一二两三四五六七八九十]+杯/.test(query)) return null;
    if (/不喜欢橙|不要橙|不要柑橘/.test(query)) {
      return plan(["coconut", "butter", "floral"], "给你找了几款不带橙味的拿铁，有生椰、小黄油和茉莉花香。");
    }
    if (/不含咖啡因|无咖啡因/.test(query)) return null;
    if (/不含咖啡|不喝咖啡|无咖啡|怕睡/.test(query)) return plan(noCoffee, "给你找了几款不含咖啡的饮品，看看可可奶和暖炖系列。");
    if (/冬至|五养|暖炖|木薯|炖奶/.test(query)) return plan(winter, "为你找到了冬至相关的暖炖饮品，木薯炖奶和五养拿铁都可以编辑规格哦～");
    if (/人气|新品|招牌/.test(query)) return plan(featured, "给你挑了 5 款新品和人气饮品，点商品规格就能按口味调整。");
    if (/清爽|清新|果茶|果蔬/.test(query) && !/加|不要|不喜欢/.test(query)) return plan(refreshing, "给你挑了几款清爽的饮品，可以按口味调糖度。");
    if (!/推荐|有什么|有哪些|哪个好喝/.test(query)) return null;
    if (products.some(drink => drink.name.length >= 4 && query.includes(drink.name.replace(/\s/g, "")))) return null;
    const temperature = /热的|热饮|热咖啡|热拿铁|热美式/.test(query) ? "热" : /冰的|冰饮|冰咖啡|冰拿铁|冰美式/.test(query) ? "冰" : "";
    if (/拿铁/.test(query) && !/不要|不喜欢|无奶/.test(query)) return plan(["latte", "coconut", "butter", "winter-latte", "floral"], "给你找了几款拿铁，可以按口味换杯型或温度。", temperature);
    if (/美式/.test(query) && !/不要|不喜欢/.test(query)) return plan(["americano", "double", "lemon-coffee", "apple"], "给你挑了几款美式，点规格就能调整。", temperature);
    if (/^(?:(?:请|能|可以)?(?:帮我|给我|为我)?推荐(?:些|一些|几款|下)?(?:好喝的|你喜欢的)?(?:咖啡|饮品|喝的)?|有什么(?:推荐|好喝的)|有哪些(?:好喝的)?)(?:吗|吧|呢)?[？?！!。]*$/.test(query)) {
      return plan(featured, "给你挑了 5 款人气饮品，看看有没有喜欢的口味。");
    }
    return null;
  }

  function completeRecommendation(reply, plan) {
    if (!plan) return reply;
    const matches = !reply.actions.length && reply.products.length === plan.items.length
      && plan.items.every((item, index) => reply.products[index].id === item.id
        && reply.products[index].qty === item.qty
        && reply.products[index].selections.every((choice, group) => choice === item.selections[group]));
    return { ...reply, message: matches ? reply.message : plan.message, products: plan.items, actions: [] };
  }

  const stores = [
    { name: "梧桐路店", distance: "260 m", address: "梧桐路 18 号一层", minutes: 8 },
    { name: "云湾广场店", distance: "650 m", address: "云湾广场 B1 层", minutes: 12 },
    { name: "大学城南门店", distance: "1.2 km", address: "大学城南门 3 号铺", minutes: 15 }
  ];
  const addresses = ["校园南门自提柜", "图书馆东侧服务台", "实验楼一层大厅"];
  const methods = [
    { id: "wallet", name: "钱包余额", mark: "¥", color: "steel", note: "剩余 ¥0 · 余额不足", disabled: true },
    { id: "alipay", name: "支付宝", mark: "支", color: "sky", recommended: true },
    { id: "wechat", name: "微信支付", mark: "微", color: "mint", recommended: true },
    { id: "douyin", name: "抖音支付", mark: "抖", color: "steel", recommended: true },
    { id: "digital", name: "数字人民币", mark: "¥", color: "rose", recommended: true },
    { id: "union", name: "银联云闪付", mark: "银", color: "rose", recommended: true },
    { id: "abc", name: "农银快 e 付", mark: "农", color: "mint", recommended: true },
    { id: "cmb", name: "招行一网通", mark: "招", color: "rose", recommended: true },
    { id: "ai", name: "支付宝 AI 付", mark: "AI", color: "sky" },
    { id: "pab", name: "平安口袋支付", mark: "平", color: "amber" }
  ];

  return { products, catalog, pick, selectedOptions, price, original, summary, money, totals, recommendationPlan, completeRecommendation, stores, addresses, methods, maxQty: 20 };
})();

if (typeof module === "object" && module.exports) {
  module.exports = luckyData;
} else {
  window.LuckyData = luckyData;
}
