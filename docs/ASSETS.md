# 素材与组件

交付采用对话中确认的复用范围。所有位图来自用户提供的截图和录屏，提取时只截取单独的背景、角色、饮品、入口图标和支付图标。界面、文字、控件、遮罩和状态均由 HTML/CSS/JS 构建。

| 本地文件 | 来源与处理 |
| --- | --- |
| hero.jpg | 补充录屏 a890591a 01:00.87，截取无角色的冬日场景。去除屏幕状态栏、导航按钮和录屏浮球区域，保留场景内容 |
| map-thumb.jpg | 第 1 张截图门店卡右上角的地图底纹 |
| character.png | 第 4 张截图内的 Lucky 角色，沿轮廓分离为带透明通道的 PNG，网页内独立动画 |
| avatar.jpg | 第 1 张截图里的对话头像 |
| repeat-icon.jpg / new-icon.jpg | 第 4 张截图里的两张快捷入口小图 |
| tiger.jpg / orange-latte.jpg / banana.jpg | 分别从最初的第 1、1、2 张截图裁切相应饮品 |
| winter-milk.jpg / tapioca-peach-milk.jpg / winter-latte.jpg | 从新提供的冬至商品列表截图逐杯裁切。使用未被弹层遮暗的白底图 |
| jasmine.jpg / orange-tea.jpg | a62a10ff 约 00:08.4 的商品画面 |
| americano.jpg / lemon-coffee.jpg / apple.jpg | e7fafcef 约 00:31 的商品画面 |
| coconut.jpg / butter.jpg / latte.jpg | 0e4d1e74 约 00:36 的商品画面 |
| payment-*.jpg | 第 6 张截图的各支付选项图标，保留为独立图片 |

没有单独清晰正面的羽衣葡萄果茶、柠檬茉莉冰奶和茉莉花香拿铁素材。这些示例使用同类的已提供饮品图作为占位。地图为无真实地理坐标的示意，门店和地址使用虚构数据。录屏中的账号、手机号、收货人及地址个人记录均未进入交付。

## 网页组件

将 index.html 加上查询参数 ?components=1 可浏览组件预览。与应用共用 styles.css、assets.js 和 app.js，含线性图标、快捷卡、胶囊分段、商品卡、步进器、规格选择、取餐方式、授权和支付方式弹层。app.js 的 glyph 对象集中维护线性图标，assets.js 维护位图别名，data.js 管理各饮品可选规格和价格。

Flutter 的 LkcnSegment、LkcnStepper、LkcnPrice、LkcnProductCard 和设计变量用于核对状态及间距。Web 版按录屏对应状态实现，并按现有用户素材对齐配色和视觉。[LKCN UI Flutter](https://github.com/qwfy5287/lkcn-ui-flutter)

| 组件库参考 | 网页实现 |
| --- | --- |
| LkcnColors、LkcnRadius | 对话灰底、卡片白底、分隔线和 12px 卡片圆角使用相同规范。确认按钮和价格依据 AI Lucky 录屏使用橙红 |
| LkcnSegment、LkcnLocationBar | 自提 / 外送胶囊、选中状态及门店名称和说明 |
| LkcnProductCard、LkcnPrice | 单杯图片、规格编辑、预估价、原价和去下单排列 |
| LkcnStepper | 商品数量正负步进、上下限和禁用反馈 |

原库包含 Flutter 实现，网页使用原生 HTML/CSS 重写这些组件。没有直接运行 Flutter 组件。

推荐底栏和购物车头部使用同一枚购物袋。透明图像 assets/cart-bag.png 由内置图像生成工具参考用户最新提供的图二制作，保留牛皮纸袋、提手和蓝色鹿影。右上角标独立渲染，颜色从参考图获取，数字由当前购物车实时更新。橙色加号复用现有 plus 图标，交易继续复用 .btn.purchase。
