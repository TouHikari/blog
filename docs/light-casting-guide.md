# 光投射系统（Light Casting）

> **状态**：**已回退，暂不实施**。连续五版实现（DOM 文字副本+模糊、长阴影堆叠、方向模糊、Canvas 光场、WebGL 体积光）均未达到预期观感，代码已从分支移除，仅留在 `feat/light-casting` 的历史里。本文档作为设计素材保留：第 1、2 节的场景与几何模型仍然有效，第 3~7 节的实现方案已被证伪，勿直接照做。
> **已定决策**：不渲染可见光源体（先看纯投影的真实效果）；启用鼠标微扰；首期只覆盖文章正文与首页标题。
> **一句话**：视口中心有一盏虚拟光源，所有带辉光的文字悬浮在背景平面上方，向远离光源的方向投出一块**发光**的轮廓投影；滚动时投影的方向、长度、强度连续变化。
>
> **需先确认的关键结论**：本系统的投射在数学上是「以视口中心为中心的位似放大」，因此**逐字符精度不需要拆字**——一个整层 `transform` 就能同时满足每个字的径向方向。据此放弃「逐字符拆成 `<span>` + 逐帧 `text-shadow`」路线（成本高两个量级，且会撕裂连字、影响选区与复制）。详见第 4 节。

## 1. 视觉场景

三层纵深，从后到前：

| 层 | 内容 | 位置 |
| --- | --- | --- |
| L0 背景平面 | `html` 底色、扫描线（`body::before`）；项目当前没有网格 | 屏幕平面 |
| L1 悬浮文字 | 使用了 `glow-text-*` mixin 的文字 | 平面之上 `h` 米 |
| L2 观察者 | 相机 | 最前 |

普通正文留在 L0 平面（无纵深、无投影）；只有 L1 的字有「离开纸面」的体积感，因而会有投影。

投影的四条视觉法则：

1. 投影从字形向外侧（远离视口中心）甩出，不是灰色暗影，而是 `currentColor` 的光。
2. 离中心越远，投影越长、越散、越亮；贴近中心几乎不投。
3. 滚动改变文字与光源的相对位置，方向与长度实时跟随，像举着光源扫过一面墙。
4. 光源**不被渲染**：视野里没有灯，只有字各自朝外甩的光，光源位置靠这些方向反推。

第 4 条是首期的刻意选择：先看纯投影的实际观感，再决定要不要补暗角或光斑。

## 2. 几何模型

### 2.1 为什么光源必须在文字「前方」

设光源在地面投影点 `L`（即视口中心）上方高度 `D`，文字平面高度 `h`（`0 < h < D`）。字形点 `G` 距 `L` 水平距离 `d`，射线 `SG` 交平面于 `G'`：

```text
|LG'| = s · d,  s = D / (D − h) = 1 / (1 − h/D)
k = s − 1 = h / (D − h)        // 投射比
```

这个式子决定了三种构型：

- `D = 0`（光源贴在平面上）→ `s = 1`，投影恒等于本体，什么也看不到；
- 光源在文字**之后**（文字位于光源与平面之间）→ `s < 1`，投影向内**收缩**；
- 光源在文字**之前**（文字位于光源与平面之间）→ `s > 1`，投影向外**放大**。

「向外甩的放大的光投影」只有第三种构型成立。所以需求里「光源在背景层正中心」在实现上应理解为：**光源位于文字与观察者之间的中轴线上，距平面 `D`**。视觉结果与直觉一致，数学上才自洽——这也是本项目把参数主旋钮定为 `k`（而非「光源位置」）的原因。

### 2.2 位似不变的后果

整个 `h` 高度上的文字平面是一个平行平面，其投影必然是以 `L` 为中心的**位似副本**：

- 每个字、每一行的方向与长度由它自身到 `L` 的向量决定 → **逐字符正确性是免费的**；
- 投影字形被放大 `s` 倍（这是平行平面投影的必然结果，不是失真）；
- 多行文字的投影行距同步放大，形成自然的「展开」透视。

### 2.3 强度

平面上照度按 `1 / |SG'|²` 衰减，即近中心最亮、边缘最暗。**本系统刻意反转这条物理规律**：需求要的是「越远越亮」的外向辐射感。这是有意为之的偏离，不是建模错误；若日后要回到物理版本，把 `$light-cast-opacity-*` 三档顺序反转即可。

### 2.4 高度分档

字号即高度：大字看起来浮得更高，投影更长。因此复用存量 mixin 的三档命名：

| 档位 | 使用者 | 投射比 `k` | 放大倍数 `s` | 等效高度（`D = 6m`） |
| --- | --- | --- | --- | --- |
| `sm` | `strong`、侧栏标题、页脚小字 | 0.06 | 1.06 | 0.34 m |
| `md` | `h2`、列表标题、错误页码 | 0.12 | 1.12 | 0.64 m |
| `lg` | `h1` | 0.20 | 1.20 | 1.00 m |

### 2.5 光源点与鼠标微扰

光源点 `L` 的基准是视口中心 `L0 = (50vw, 50vh)`，并随光标漂移：

```text
target = L0 + (cursor − L0) · μ            // μ = 扰动强度
target = L0 + clampRadius(target − L0)     // 位移上限，防投影甩出视口
L     += (target − L) · ease               // 每帧阻尼收敛
```

- 初值 `μ = 0.25`、位移上限为视口对角线的 12%、`ease = 0.12`，全部为 `$light-mouse-*` 令牌。
- 光标移出窗口 → `target` 回到 `L0`，仍走阻尼，不会瞬跳。
- 微扰让「近中心几乎不投」的静默区跟着光标走：静止时是一块会呼吸的光斑，移动时有滞后跟随感。
- 阻尼收敛到阈值以下即停止排帧，静止后重新回到零开销（见 5.3）。

## 3. 层结构

每个参与元素内部三样东西：

```text
[host]  真实文字（保留现有静态辉光 + flicker）      ← z-index 自动
  └ [layer]  投影层（host 的文字副本，blur 后作为光）  ← position:absolute; z-index:-1
```

- **静态辉光不删除**（叠加保底）：元素走到光源正下方时 `s → 1`，投影消失，但底光仍在，不会「灭灯」。
- **flicker 不需要额外同步**：现有 mixin 的 `animation` 作用在 host 的 `opacity` 上，会作用于整个子树，投影层自动跟着闪。
- **颜色**：投影层 `color: inherit` + `opacity`，天然是 `currentColor`，不引入 `color-mix`、不依赖新特性。
- **模糊即光的衰减**：`filter: blur()` 半径按档位给出；层级放大后模糊随 `s` 等比放大，远端自然更散。

## 4. 实现路线决策

### 4.1 采用：位似投影层（文字副本层 + 单次 transform）

对每个 host，投影层只需一个仿射变换。设 host 左上角在视口坐标为 `O`，光源点 `L`，则：

```text
transform: translate3d(tx, ty, 0) scale(s)   // transform-origin: 0 0
tx = k · (Lx − Ox)
ty = k · (Ly − Oy)
```

推导：镜像件在自身局部坐标系下，点 `q` 映射到 `O + s·q + t`，而位似要求 `O + q ↦ L + s·(O + q − L)`，两式相等得 `t = k · (L − O)`。鼠标微扰只改变 `L` 的取值，公式结构不变，仍是每元素两次乘法。

这个写法的三个直接收益：

1. **滚动不重绘文字**：`s` 与 `k` 只随档位与 resize 变化，滚动只改 `tx / ty`，即纯合成层位移，浏览器可复用已栅格化的光斑。
2. **逐字符方向自动正确**（第 2.2 节），无需拆字，不破坏连字、选区、复制与屏幕阅读器。
3. **JS 每帧工作量恒定**：每个元素两次乘法 + 一次 `style.transform` 写入。

### 4.2 已评估、不采用

| 方案 | 不采用的原因 |
| --- | --- |
| 逐字符 `<span>` + 逐帧 `text-shadow` | 每帧重绘全部字形阴影；文章页 500+ 字符 span，滚动必掉帧；且破坏 `liga`/`calt` 连字（页脚 `===`、等宽字体受损） |
| 纯 CSS scroll-driven animation | 方向依赖元素的水平位置，keyframes 无法逐元素表达径向，只能近似 |
| Canvas / WebGL 覆盖层 | 正文必须可选中、可搜索、可复制；字体回退与 SEO 全部失控 |
| SVG `feOffset` | `feOffset` 是均匀位移，无法表达径向场 |
| 全页单一投影层（3 个档位各一层） | 需在页面坐标系里镜像全部布局，内容变更即漂移，脆弱度远高于收益 |
| `::before { content: attr(...) }` 轻量层 | 需把文本写进属性才能生成，且伪元素内容无法 `aria-hidden`，部分读屏器仍会朗读 |

### 4.3 视觉差异提示

位似层的投影字形是**放大的**（`1.06 ~ 1.20`），本质是「真投影」；逐字 `text-shadow` 得到的是**等大轮廓平移**，更像「影子」。若实测觉得放大感过强，调小 `k` 即可，不需要换路线。

## 5. 运行时架构

### 5.1 契约：mixin 即入场券

参与投射的唯一前提是元素**用到了 `glow-text-*` mixin**。做法是让 9 个 mixin 额外输出一个自定义属性：

```scss
@mixin glow-text-md-1 {
  --glow-cast-k: #{$light-cast-k-md};
  text-shadow: /* 存量不变 */;
  @include flicker-effect();
}
```

JS 侧在白名单容器内读 `getComputedStyle(el).getPropertyValue('--glow-cast-k')`，非空即参与；加 `data-glow-cast="off"` 可单独退出（投影被自身 `overflow` 裁掉、或与自身动效冲突时使用）。

**首期范围是显式白名单**，只有带 `data-light-cast-scope` 的容器生效：

| scope | 位置 | 覆盖元素 |
| --- | --- | --- |
| 文章正文 | `ArticlePage.vue` 根节点 | 仅 `h1~h6`；正文内联 `strong` 不参与 |
| 首页标题 | `home/Title.vue` 的 `.home-title-container` | 仅 `h1.title`；slogan 是 `p > span`，无候选元素 |

容器内候选集常量（仅一处）：`h1,h2,h3,h4,h5,h6`。正文中的 `strong` 不算候选元素（需求上只让标题有投射）；首页 `.heart-icon` 同样不是候选元素（`Icon` 渲染为 `span.icon`）。

不用 `.content-prose` 当 scope 的原因：归档页 `blog/index.vue` 的 `h2.year-title` 同样继承正文 `h2` 样式，会被误命中。两个 scope 属性是一次性的模板改动，换来零误伤，且后续扩站点只需加属性。

### 5.2 插件骨架

新增 `app/plugins/light-casting.client.ts`，结构与 `mouse-follower.client.ts` 对齐：

```text
nuxtApp.hook('app:mounted')
  ├─ 门闩：pointer: coarse / prefers-reduced-motion → 整体禁用
  ├─ init()
  │   ├─ 采集目标：data-light-cast-scope 内候选集 → 读 --glow-cast-k → 建投影层
  │   ├─ 缓存 pageTop / left / width / height（滚动不改，只随布局失效）
  │   └─ 注册 mousemove / mouseleave / scroll / resize / fonts.ready / ResizeObserver / page:finish
  └─ requestIdleCallback 延迟初始化（timeout 兜底）
```

### 5.3 帧调度

- 触发源：`scroll`、`mousemove`、`mouseleave`、`resize`（前三个 passive）。任一触发 → 若未排帧则 `requestAnimationFrame` 排一帧；**不常驻 rAF 循环**。
- 光源点带阻尼收敛：每帧 `L += (target − L) · ease`，位移小于 `$light-mouse-settle` 时吸附为 `target` 并停止排帧。鼠标静止且无滚动时**零开销**。
- 帧内先收敛 `L`，再对每个目标做算术可见性判定（`top` 是否落在视口外扩 15% 区间），**不使用 IntersectionObserver**——避免「回调先于/后于 rAF」的时序问题导致进入视口首帧用旧变换。
- 只写 `style.transform` 与投影层的 `data-band`，**帧内零布局读取**（不调用 `getBoundingClientRect`）。
- 滚动与微扰共用同一条帧管线：同时发生时每帧仍只有一次 transform 写入。

### 5.4 缓存失效源

| 失效源 | 处理 |
| --- | --- |
| `resize` | 全量重测 + 重读 `--glow-cast-k` |
| `document.fonts.ready` | 全量重测（字体晚到会改行宽与折行） |
| 每个 host 的 `ResizeObserver` | 仅重测该 host |
| `page:finish` | 销毁全部投影层并重建（SPA 导航后 DOM 已替换） |
| 断点跨越 768px | 视为禁用开关变化，执行清理或重建 |

### 5.5 强度分档

`data-band` 由归一化距离决定：`u = |元素中心 − L| / R`，`R = hypot(vw, vh) / 2`。阈值为 `u < 0.35` → `near`、`0.35 ~ 0.7` → `mid`、`> 0.7` → `far`。带 **5% 迟滞**避免在阈值附近抖动导致属性反复写。档位只改 `opacity`（合成层可廉价更新），不改 `blur`（改 blur 要重新栅格化）。光源点会随鼠标漂移，迟滞是必需的，不是优化项。

## 6. CSS 契约

新增 `app/styles/_light-casting.scss`（零文档歧义：只放投影层的结构样式，不含关键帧）：

```css
.glow-cast-layer {
  position: absolute;
  inset: 0;
  padding: inherit;          /* 抵消 host 的 padding，使内容盒与 host 对齐 */
  margin: 0;
  border: 0;
  box-sizing: border-box;
  z-index: -1;
  pointer-events: none;
  user-select: none;
  text-shadow: none;         /* 不继承 host 的静态辉光，避免叠加过曝 */
  transform-origin: 0 0;
  will-change: transform;
  filter: blur(var(--glow-cast-blur));
  opacity: var(--glow-cast-opacity);
}
```

- host 需要一个含 `position: relative; isolation: isolate;` 的类（`.glow-cast-host`），保证 `z-index: -1` 落在 host 自己的层叠上下文内、位于文字之下但不沉到父级背景之后。
- 档位变量（`--glow-cast-k` / `--glow-cast-blur` / `--glow-cast-opacity`）全部来自 `_variables.scss` 的 `$light-cast-*` 令牌，JS 只读不写。
- 打印与降级屏蔽集中在此文件：`@media print` 与 `@media (prefers-reduced-motion: reduce)` 下 `display: none`。

## 7. 令牌（`_variables.scss` 新增）

```scss
// 投射比：与字号档位绑定（sm/md/lg）
$light-cast-k-sm: 0.06;
$light-cast-k-md: 0.12;
$light-cast-k-lg: 0.20;

// 光斑模糊半径：必须大于位移量级，否则光斑会看成重影而不是光
$light-cast-blur-sm: 10px;
$light-cast-blur-md: 18px;
$light-cast-blur-lg: 28px;

// 强度分档（刻意反转物理衰减：远端最亮）
$light-cast-opacity-near: 0.25;
$light-cast-opacity-mid: 0.46;
$light-cast-opacity-far: 0.62;

// 分档阈值与迟滞
$light-cast-band-near: 0.35;
$light-cast-band-far: 0.70;
$light-cast-band-hysteresis: 0.05;

// 鼠标微扰：强度、位移上限（视口对角线比例）、阻尼、收敛阈值
$light-mouse-strength: 0.25;
$light-mouse-radius-ratio: 0.12;
$light-mouse-ease: 0.12;
$light-mouse-settle: 0.15px;
```

以上数值均为**初稿**，需在浏览器内目测三档并录制对照后再定稿。

## 8. 裁剪与层叠审计

投影层会溢出 host 的边框盒，因此每个站点都要确认两件事：不会被父级 `overflow` 剪掉，不会撑出水平滚动条。

| 站点 | 现状 | 处理 |
| --- | --- | --- |
| 文章正文 `h1~h6` / `strong` | `.content-prose` 无 `overflow` | 直接生效；靠布局层 `overflow-x: clip` 兜底 |
| 文章内 `Alert` / `Tabs` 中的发光文字 | 容器 `overflow: hidden` | 投影会被裁掉；视觉明显时局部改 `clip`，或对该容器设 `data-glow-cast="off"` |
| 首页 `h1.title` | `.title` 有 `opacity: 0.1` + `bootup` 动画 | 动画只作用于 host，不影响子层；`bootup` 期间投影同步淡入，无需特殊处理 |
| 首页 `.slogan-container` | 打字机文本位于 `p > span`，且行首有心形图标 | 无候选元素，天然不参与；也避开了纯文本副本与图标错位的问题 |
| 首页 `.heart-icon` | `.icon` 强制 `text-shadow: none`，且自带 `drop-shadow` + heartbeat | 不是候选元素，天然不参与 |
| 页脚 / 侧栏 / 归档列表 | 首期不参与 | 无需处理 |
| 跨行的内联元素 | `getClientRects().length > 1` 时 `inset: 0` 会塌成零宽 | 采集与清理两端都跳过；当前候选集全是块级标题（恒为 1 个片段），此判定作为以后扩到内联元素时的保险 |

**水平滚动条**：`html` 已有 `overflow-y: scroll`，新增 `overflow-x: clip` 于三个布局的最外层容器（而非 `html`）。`clip` 不创建滚动容器、不破坏 `position: fixed` 的 `AppHeader`；`hidden` 会有此风险。

## 9. 无障碍与降级边界

- `prefers-reduced-motion: reduce` → **整体不启用**（不建层、不排帧），只保留存量静态辉光。沿用 Lock Marked 的「全有或全无」原则，不做残血版。
- `pointer: coarse`（触摸设备）→ 整体不启用。
- `aria-hidden="true"` + `inert` + `user-select: none`：投影层不进入无障碍树、不可聚焦、不可选中。
- **复制风险**：投影层内含一份文字，必须验证「全选复制」不会得到重复文本。若不达标，改为在复制时临时移除层（`copy` 事件）——列为阶段 2 的验收项。
- **无 JS**：不建层，页面与今天完全一致，无布局跳变。
- 首帧防闪：层插入时先不可见，同帧写入最终 `transform` 后再显示。

## 10. 实施分期

| 阶段 | 内容 | 交付判据 |
| --- | --- | --- |
| 0 令牌与契约 | `_variables.scss` 新增 `$light-cast-*` / `$light-mouse-*`；`terminal-glow.scss` 9 个 mixin 追加 `--glow-cast-k`；新建 `_light-casting.scss` 并在 `main.scss` 接入；`ArticlePage.vue` 与 `home/Title.vue` 各加一个 `data-light-cast-scope` | mixin 仍是零 CSS 输出，构建产物无新增冗余 CSS |
| 1 引擎骨架 | `light-casting.client.ts`：目标采集、缓存、帧调度、`transform` 写入、鼠标微扰与阻尼、可见性判定、失效源 | 滚动与鼠标移动时投影正确跟随，DevTools 中滚动期间**无 Repaint** |
| 2 投影层 | 投影层改为文字副本（`textContent` + 继承排版）、裁剪审计、复制验证 | 两个 scope 视觉达标；复制无重复文本 |
| 3 调参与分档 | 三档 `k` / blur / opacity 目测定稿；band 迟滞调稳 | 阈值附近无抖动，近中心不「灭灯」 |
| 4 收口 | 性能与内存测量、文档索引更新（`style-system.md` / `AGENTS.md`） | 验收清单全绿 |

## 11. 验收标准

- 滚动 60fps 无掉帧（文章页含 20+ 发光元素），DevTools Performance 中滚动区间无 `Recalculate Style` 峰值 > 4ms、无 `Paint`。
- 滚动期间 `transform` 之外无内联样式写入。
- 鼠标横穿页面：投影阻尼跟随，停手后 3 帧内停止排帧（DevTools 中无持续 rAF）。
- 页面无水平滚动条；无层叠穿透（投影不出现在父级背景之上、文字之下以外的位置）。
- 三档 `k` 目视可辨：`h1` 明显比 `strong` 甩得更远。
- 关闭 JS / 开 `prefers-reduced-motion` 后，视觉与当前线上一致。

## 12. 测试用例（边缘案例）

1. 视口中心正好落在某 `h2` 上：该处投影应趋近于零，无「整块被放大」的突兀感。
2. 长标题横跨视口中心：左右两端的投影方向相反（位似正确性验证）。
3. 视口最底缘的 `h2`：投向外下方，检查最大位移处是否触发水平滚动条。
4. `h2` 内含行内 `code` / 链接：文字副本按宿主字体渲染，光斑统一为 `currentColor`（内联配色不参与）。
5. 行内 `strong` 折成两行后：该宿主退出投射，页面上不出现零宽竖排的点状带；缩回单行后重新参与。
6. 首屏 `scrollY = 0` 首次渲染：无投影层在错误位置闪现一帧。
7. 字体晚到（弱网）：缓存在 `fonts.ready` 后失效并重测，折行不变。
8. 窗口从 1400px 拖到 600px：跨断点后图层清理干净，无残留层。
9. SPA 导航：首页 → 文章 → 分类 → 返回，无重复层、无控制台报错。
10. 全选复制正文：剪贴板文本与页面文字严格一致（不重复、不缺失）。
11. 屏幕阅读器：标题只朗读一次，投影层不被朗读。
12. 打印预览：投影层不出现。
13. 深色底 + `Alert` / `Tabs` 内的发光元素：容器 `overflow: hidden` 是否裁掉投影（按第 8 节结论验收）。
14. 触屏设备 + `prefers-reduced-motion`：完全不建层，仅存量辉光。
15. 投影层与 Lock Marked 光标共存：`z-index: -1` 不干扰吸附框层级提升。
16. 鼠标快速划过标题：阻尼跟随、不抖动；停手后收敛并停止排帧。
17. 鼠标移出窗口：光源回到视口中心（走阻尼，不瞬跳）。
18. 滚轮滚动同时移动鼠标：两者叠加时无重复写入、无跳变。
19. 首页 `h1.title` 的 `bootup` 动画结束后：投影与文字仍对齐，档位未因透明度动画跳变。

## 13. 待决事项

**已决**：不渲染可见光源体；启用鼠标微扰；首期只覆盖文章正文与首页标题。

剩余：

1. `_variables.scss` 里的 `$grid-size`、`$grid-color-primary`、`$grid-color-secondary` 目前**没有任何样式引用**（死令牌）。要么删除，要么补上真实网格装饰——若补，再谈是否让网格随光源明暗。
2. 三档 `k`、blur、opacity 与微扰参数都是初稿，需在浏览器内目测后定稿。
3. 文章内 `Alert` / `Tabs` 的裁剪策略：局部把 `overflow: hidden` 改为 `clip`，还是让该容器下的文字退出投射。
4. 首页打字机文本若要纳入投射，需要为其单独提供宿主（当前 slogan 不是候选元素）。
