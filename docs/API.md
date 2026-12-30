# DeepSeek 接口

通过 Vercel 或 vercel dev 打开项目时，文字、快捷指令、语音示例和重试由同一个 POST /api/chat 请求处理。Vercel 函数使用服务端 API Key 发送请求至 https://api.deepseek.com/chat/completions，默认模型为 deepseek-flash，采用非流式、非思考模式与 JSON 输出。双击 HTML 的 file 模式使用无网络的本地演示。

在 Vercel 设置 DEEPSEEK_API_KEY 后重新部署，DEEPSEEK_MODEL 可选。前端调用代码已经配置，无需另写适配器。浏览器只请求同源 /api/chat。

[DeepSeek Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/) · [模型列表](https://api-docs.deepseek.com/quick_start/pricing/) · [JSON 输出](https://api-docs.deepseek.com/guides/json_mode/)

## 请求

~~~json
{
  "message": "推荐人气新品",
  "requestId": "chat-5",
  "cartRevision": 0,
  "retry": false,
  "history": [{ "role": "user", "content": "我想喝冰的" }],
  "context": {
    "cart": [{ "id": "banana", "selections": [1, 0, 2, 0, 0], "qty": 1, "key": 3 }],
    "mode": "pickup",
    "store": 0,
    "lastRecommendations": [],
    "lastOrder": null
  }
}
~~~

message 最多 160 字。history 最多 12 条，role 为 user 或 assistant。requestId 绑定一条助手回复，同轮重试沿用同一 ID。cartRevision 是浏览器发送时的购物车版本。selections 采用 data.js 中对应商品的规格分组顺序，数组值为该组的选项下标。CartItem 的 qty 范围为 1–20，key 在当前会话内唯一。同款同规格合并，金额以整数分计算。

## 成功响应

~~~json
{
  "message": "给你推荐一杯香蕉可可奶。",
  "requestId": "chat-5",
  "cartRevision": 0,
  "products": [{ "id": "banana", "selections": [1, 0, 2, 0, 0], "qty": 1 }],
  "actions": [],
  "offers": true
}
~~~

| actions[].type | 可选负载与用途 |
| --- | --- |
| add_items | items 为已明确指定的饮品规格和增量杯数 |
| set_quantities | items 为已存在的 key 与绝对 qty，0 删除指定行 |
| remove_item | key 指向已有商品行 |
| replace_item | key 指向已有商品行，item 是已明确指定的合法替换饮品 |
| show_cart | 返回当前模拟购物车 |
| show_offers | 显示优惠信息入口 |
| checkout | 打开或定位同一购物车的待确认订单 |

服务端丢弃 DeepSeek 自行提出的动作，从用户原话和已校验的购物车中独立生成至多一个动作。浏览器重新解析用户原话，核对动作、requestId 和 cartRevision 后才提交写操作。未知 key、无效规格、库存目录上限、过时响应及重复操作均不能新增商品或触发付款。缺少版本字段的旧请求保持只读。

纯推荐的 products 用于展示，actions 为空。推荐中的杯数不代表加购。只有用户点击加号、确认规格或说出明确商品与杯数才允许加购。checkout 只进入原有确认卡，模拟支付始终使用用户确认的购物车与报价快照。

常见推荐入口先从共享饮品目录生成适用组合，再把组合发给 DeepSeek 写推荐说明。冬至入口返回 3 款，主页人气新品返回 5 款。若模型漏掉组合中的饮品，接口补齐既定商品和说明，避免界面上出现文案与列表数量不一致。没有指定组合的请求继续使用经校验的模型结果。

## 错误与启用

缺少密钥返回 503 DEEPSEEK_UNCONFIGURED。请求无效返回 400 / 413 / 415，上游限流返回 429，上游鉴权、余额或回复错误返回相应的 502，超时返回 504。错误体包含 error.code 和 error.message。界面保留原有重试入口，请求失败时显示明确错误。
