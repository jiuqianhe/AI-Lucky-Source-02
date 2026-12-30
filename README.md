# AI Lucky 移动端交互原型

这是以 AI Lucky 为研究对象的课程用 Web 原型。打开即进入助手首页。饮品及交易数据用于演示，可体验推荐、规格、加购、订单和模拟支付。

## 打开原型

- 解压后双击 index.html，即可在 Chrome、Edge 或 Safari 打开。源码版图像位于 assets/，请保留项目结构。
- 单文件 HTML 已内嵌 CSS、JavaScript 和所有图片，可单独使用。打开地址后加上 ?components=1 可查看组件预览。
- 桌面以 390 × 844 为基准居中，手机随实际视口调整。双击本地 HTML 可离线体验文字和示例语音。通过 Vercel 或 vercel dev 打开的 HTTP(S) 版本由 DeepSeek 生成对话。

## 推荐的演示路径

1. 首页点击「推荐人气新品」查看五款饮品，或点击「我要买冬至五养拿铁」查看三款暖冬饮品。对话推荐卡上方的「查看我的优惠券」可打开当前商品的演示优惠。底部键盘仍可进入普通搜索和 AI 对话。
2. 点击饮品旁的橙色加号，当前手机区域中央会显示「已加入购物车」。继续推荐时，之前选的饮品仍在所有卡片共用的购物车里。
3. 点任一购物袋，在对话内打开全量购物车。调整数量、规格或外送后，点「去下单」，核对各商品小计、模拟优惠和应付金额。
4. 在订单中切换支付方式，可用余额不足的选项查看禁用态。选择支付宝 AI 付后可体验勾选授权的演示。
5. 点击支付，体验失败、重试和成功。订单信息保留在回复区。
6. 可以试「来一杯生椰拿铁，两杯标准美式」直接增量加入购物车，或试「推荐两杯下午喝的咖啡」只查看推荐。离线版输入「测试失败」可演示重试。长按语音按钮可体验波形与上滑取消。

## 项目结构

| 文件 | 用途 |
| --- | --- |
| index.html / styles.css | 移动端入口、响应式布局和组件样式 |
| assets/ / assets.js | 本地图片与别名 |
| data.js | 演示目录、规格、金额、门店地址和渠道 |
| cart.js | 共用的购物车意图、SKU 和事务校验 |
| app.js | 界面、统一购物车状态和模拟订单 |
| chat-service.js | 文件版离线回复及部署版统一对话入口 |
| api/chat.mjs / .env.example | 直连 DeepSeek 的 Vercel Function 及服务端变量模板 |
| docs/ | 研究、素材、接口和验证记录 |

## GitHub 和 Vercel

将项目 ZIP 解压，把其中包含 index.html 和 api/ 的同一层内容放到 GitHub 仓库根目录，保留 .gitignore、.env.example 与 vercel.json。Vercel 导入该仓库，Framework Preset 选择 Other。项目无构建命令和安装依赖，输出目录使用根目录（默认）。部署后打开首页和组件预览，按上面的路径走一遍。

### 配置 DeepSeek

1. 在 Vercel 项目的 Settings → Environment Variables 添加 DEEPSEEK_API_KEY，值填写你的 DeepSeek API Key，并选择要启用的部署环境。
2. 可选添加 DEEPSEEK_MODEL。默认 deepseek-flash，也可设为 deepseek-v4-pro。保存后重新部署。
3. 打开部署 URL，点击「推荐人气新品」核对对话文字、商品卡和规格。所有对话入口经同源 /api/chat 调用 DeepSeek。

密钥只填写在 Vercel 服务端环境变量中。本地通过 vercel dev 联调时，可将 .env.example 复制为 .env.local 后填写，.gitignore 已排除该文件。双击 HTML 的离线演示无需配置。

[接口协议与错误处理](docs/API.md) · [DeepSeek 官方接入文档](https://api-docs.deepseek.com/) · [Vercel Node.js Runtime](https://vercel.com/docs/functions/runtimes/node-js)

[研究记录](docs/RESEARCH.md) · [素材与组件](docs/ASSETS.md) · [API 接口](docs/API.md) · [验证记录](docs/VALIDATION.md)
