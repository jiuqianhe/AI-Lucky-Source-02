# DeepSeek 接口

通过 Vercel 或 vercel dev 打开项目时，文字、快捷指令、语音示例和重试由同一个 POST /api/chat 请求处理。Vercel 函数使用服务端 API Key 发送请求至 https://api.deepseek.com/chat/completions，默认模型为 deepseek-flash，采用非流式、非思考模式与 JSON 输出。双击 HTML 的 file 模式使用无网络的本地演示。

在 Vercel 设置 DEEPSEEK_API_KEY 后重新部署，DEEPSEEK_MODEL 可选。前端调用代码已经配置，无需另写适配器。浏览器只请求同源 /api/chat。

[DeepSeek Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/) · [模型列表](https://api-docs.deepseek.com/quick_start/pricing/) · [JSON 输出](https://api-docs.deepseek.com/guides/json_mode/)

## 请求

~~~json
{
  "message": "推荐人气新品",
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

message 最多 160 字。history 最多 12 条，role 为 user 或 assistant。selections 与 data.js 中对应商品的规格分组顺序一致，数组值为该组的选项下标。qty 范围为 1–20。金额统一使用分。购物车 key 供本次会话识别购物车行。

## 成功响应

~~~json
{
  "message": "给你推荐一杯香蕉可可奶。",
  "products": [{ "id": "banana", "selections": [1, 0, 2, 0, 0], "qty": 1 }],
  "actions": [],
  "offers": true
}
~~~

| actions[].type | 可选负载与用途 |
| --- | --- |
| add_items | items 为饮品规格数组 |
| set_quantities | items 为数量调整后的购物车行，已有行携带 key |
| show_cart | 返回当前模拟购物车 |
| show_offers | 显示优惠信息入口 |
| checkout | 打开当前篮子的订单确认 |

服务端用共享目录校验商品 ID、可用规格和数量，并限制动作类型。AI 返回的价格字段不会进入结果。购物车、门店、优惠计算和模拟支付沿用原有应用逻辑。

常见推荐入口先从共享饮品目录生成适用组合，再把组合发给 DeepSeek 写推荐说明。冬至入口返回 3 款，主页人气新品返回 5 款。若模型漏掉组合中的饮品，接口补齐既定商品和说明，避免界面上出现文案与列表数量不一致。没有指定组合的请求继续使用经校验的模型结果。

## 错误与启用

缺少密钥返回 503 DEEPSEEK_UNCONFIGURED。请求无效返回 400 / 413 / 415，上游限流返回 429，上游鉴权、余额或回复错误返回相应的 502，超时返回 504。错误体包含 error.code 和 error.message。界面保留原有重试入口，请求失败时显示明确错误。
