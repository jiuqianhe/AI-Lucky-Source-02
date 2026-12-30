# 素材与组件

交付采用对话中确认的复用范围。所有位图来自用户提供的截图和录屏，提取时只截取单独的背景、角色、饮品、入口图标和支付图标。界面、文字、控件、遮罩和状态均由 HTML/CSS/JS 构建。

| 本地文件 | 来源与处理 |
| --- | --- |
| hero.jpg | 补充录屏 a890591a 01:00.87，截取无角色的冬日场景。去除屏幕状态栏、导航按钮和录屏浮球区域，保留场景内容 |
| map-thumb.jpg | 第 1 张截图门店卡右上角的地图底纹 |
| character.png | 第 4 张截图内的 Lucky 角色，沿轮廓分离为带透明通道的 PNG，网页内独立动画 |
| avatar.jpg | 第 1 张截图里的对话头像 |
| repeat-icon.jpg / new-icon.jpg | 第 4 张截图里的两张快捷入口小图 |
| tiger.jpg / orange-latte.jpg / banana.jpg / winter-milk.jpg | 分别从第 1、1、2、6 张截图裁切相应饮品 |
| jasmine.jpg / orange-tea.jpg | a62a10ff 约 00:08.4 的商品画面 |
| americano.jpg / lemon-coffee.jpg / apple.jpg | e7fafcef 约 00:31 的商品画面 |
| coconut.jpg / butter.jpg / latte.jpg | 0e4d1e74 约 00:36 的商品画面 |
| payment-*.jpg | 第 6 张截图的各支付选项图标，保留为独立图片 |

没有单独清晰正面的羽衣葡萄果茶、冬至五养拿铁、柠檬茉莉冰奶和茉莉花香拿铁素材。这些非主路径示例使用同类的已提供饮品图作为占位。地图为无真实地理坐标的示意，门店和地址使用虚构数据。录屏中的账号、手机号、收货人及地址个人记录均未进入交付。

## 网页组件

将 index.html 加上查询参数 ?components=1 可浏览组件预览。与应用共用 styles.css、assets.js 和 app.js，含线性图标、快捷卡、胶囊分段、商品卡、步进器、规格选择、取餐方式、授权和支付方式弹层。app.js 的 glyph 对象集中维护线性图标，assets.js 维护位图别名，data.js 管理各饮品可选规格和价格。

Flutter 的 LkcnSegment、LkcnStepper、LkcnPrice、LkcnProductCard 和设计变量用于核对状态及间距。Web 版按录屏对应状态实现，并按现有用户素材对齐配色和视觉。[LKCN UI Flutter](https://github.com/qwfy5287/lkcn-ui-flutter)
