---
name: ldr-visual-styles
description: 《爱、死亡和机器人》全 14 大电影级纯画风解耦库 v4.0（01–14 纯画风双解耦 + 品牌/隐喻色盘锁定 + 故事板首帧锚定铁律 + 主流 Top 6 旗舰视频模型 Google Veo/Flow、Seedance 2.6/2.5、MiniMax H3/H3 Max、Sand.ai MAGI-2、Kling 4.5/4.0/O3、Wan 3.0/2.7/2.6 统一 Prompt 适配与同镜对照）。当用户调用这 14 种画风生成概念图、角色三视图、故事板或使用任意主流视频模型拍短片时使用本技能。
---

# 《爱、死亡和机器人》14 大电影级画风全库（v4.0 · 多模型首帧锚定版）

> **核心原则（三层彻底解耦）**：
> 1. **画风与原片场景解耦**：本库沉淀的是可迁移的美术语言，**不绑定任何原剧集的具体地点或道具**。
> 2. **固定画风 DNA 与分场光影/运镜解耦**：Prompt 模板只锁定**造型比例、笔触/线条、材质着色器、光学颗粒基调**；**曝光明暗、实用光源色温、焦段与机位必须由当前场次的色彩脚本与剧本决定**。严禁把“始终明亮日光”或“70% 暗部”硬锁死在全片前缀里。
> 3. **画风与视频模型解耦（v4.0 核心升级）**：同一套 01–14 纯画风 DNA + 批准后的 **16:9 故事板首帧锚点**，可直接无缝适配 **Top 6 主流旗舰视频模型**（Google Veo/Flow、Seedance 2.6/2.5、MiniMax H3/H3 Max、Sand.ai MAGI-2、Kling 4.5/4.0/O3、Wan 3.0/2.7/2.6，附 Runway Gen-4.5 / Sora 2 / Vidu Q4）。详细语法与同镜六模型对照见 [references/top5-video-models.md](references/top5-video-models.md)。
>
> 配套线上三馆放映厅：`https://deaglepc.github.io/ldr-cinema-vault/`

---

## 一、14 大画风全景矩阵与多镜验证边界

> **实测诚实边界与 v4.0 突破**：
> - 8 秒单镜样片只能证明**单镜风格成立**，绝不能证明 8 分钟多场跨镜不漂移；
> - **v4.0 首帧视觉锚定突破**：《静默握手》v4.0/v5.0 实测证明，先用 0 积分生成完整 **16:9 故事板画板（经用户审定）** 并直接作为视频引擎首帧锚点，可将多镜返工率从传统 `Ingredients` 拼装的 `11.11%` 压低至 **`5.56%–6.90%`**，同时彻底锁死构图与品牌配色；
> - **品牌/隐喻色盘锁定规范**：若角色带有现实隐喻色彩（例如暖米 `#F4EFE6` + 赤陶 `#D97757`、纯白 `#FFFFFF` + 翠绿 `#10A37F`），必须在三视图定妆与故事板阶段写死十六进制色值与专属几何徽记，严禁不同角色共享冲突的高饱和强调色。

| 编号 | 画风名称 | 参考出处 / 工作室 | 固定纯画风 DNA（不绑死场次光位） | 默认超分路径（零掉帧兜底） | 多镜连续性重点风险 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **01** | **超写实电影级 3D CGI** | 《差劲旅行》<br>Blur / David Fincher | 次表面散射皮肤/湿润织物微纤维/做旧包浆 + 35mm 变形宽银幕浅景深与微色散 | `lanczos`（或 RTX 5080 `Real-ESRGAN`） | 暗面转头时眼线与脸部结构易丢失；须测试暗部可读性而非死守固定黑面积 |
| **02** | **印象派手绘 2.5D** | 《证人》<br>Alberto Mielgo | 3D 空间透视叠加粗犷可见 2D 油画/水粉笔触 + 大胆图形化色块 | `anime4k_light`（掉帧自动回退 `lanczos`） | 快速转身易退化为光滑 3D，且远近景笔触密度需保持分层 |
| **03** | **极简欧漫扁平几何 2D** | 《齐马蓝》<br>Robert Valley | 锐利粗黑硬墨线 + 修长棱角人物比例 + 细腻纸纹平涂块面 + 单一/受控高饱和叙事强调色 | `anime4k_full`（掉帧自动回退 `lanczos`） | 避免过度依赖绝对居中构图，需加非对称反打测试；I2V 必写禁转 3D 约束 |
| **04** | **莫比乌斯 / 迷幻三渲二** | 《机器的脉动》<br>Moebius / Polygon | 欧漫清线（Ligne Claire）细黑轮廓 + 粉彩渐变赛璐璐分层 | `anime4k_full`（掉帧自动回退 `lanczos`） | 防止仅靠粉紫滤色冒充画风；须测前景遮挡时线宽是否稳定 |
| **05** | **移轴微缩沙盘风** | 《迷你亡灵之夜》<br>BUCK Studios | 长焦高位微缩比例（蚂蚁级人物）+ 上下极浅光学移轴焦带 + 玩具化节奏 | `lanczos`（防破坏焦外虚化） | 焦带高度漂移与远近人群运动速度混层 |
| **06** | **风格化卡通讽刺 3D** | 《三个机器人》<br>Blow Studio | 讨喜怪趣风格化比例 + 哑光漆面与细微做旧擦痕 PBR 材质 + 冷面停顿肢体语言 | **`lanczos` 优先**（防细边/高光出振铃） | 切忌全片硬锁“明亮日光”；须按场次切换光源状态（见下文 06 四态表） |
| **07** | **幽暗厚涂油画笔触 2.5D** | S02E05《高草丛》<br>Axis Studios | 瘦长棱角 3D 造型叠加厚重油画刮刀可见笔触 + 画布肌理 | `anime4k_light`（掉帧自动回退 `lanczos`） | 单一极小亮点下形体与笔触易退化为写实糊团 |
| **08** | **暗黑手作黏土定格风** | S02E06《全屋寂静》<br>Blink Industries | 手工油泥微指纹 + 哑光微缩毛毡织物 + 局部湿润硅胶 + 12fps 停格质感 | `lanczos`（保留真实泥纹与颗粒） | 遮挡运动时指纹贴图易游移、停格节拍易滑成 24fps 顺滑 |
| **09** | **80s 硬核粗线美漫 2D** | S03E05《杀戮小队》<br>Titmouse | 狂放变粗黑硬墨线 + 锯齿块面排线硬阴影 + 复古低饱和赛璐璐 | `anime4k_full`（掉帧自动回退 `lanczos`） | 去掉火花粒子后纯剪影与硬阴影是否仍清晰可读 |
| **10** | **幽暗生物荧光写实 CGI** | S03E06《虫群》<br>Blur Studio | 超写实 SSS 潮湿半透明有机肌理 + 体积雾散射 + 青蓝生物自发光微尘 | `lanczos` / RTX 5080 | 防止一味压黑丢失中间雾层深度（原片参考帧具丰富中间灰层） |
| **11** | **英式偶动画手作 PBR 3D** | S03E07《梅森的老鼠》<br>Axis Studios | 瘦长偶动画雕塑五官与细长四肢 + 粗毛呢/旧木与冷硬拉丝钢并置 PBR | `lanczos` vs `anime4k_light` A/B | 变焦与切景别时毛呢、旧木、金属反光响应易趋同 |
| **12** | **极繁巴洛克印象派写实 3D** | S03E09《吉巴罗》<br>Alberto Mielgo | 前景微距极致写实（湿润皮肤/古金珠饰）强撞背景粗犷印象派油画大光斑虚化 | `lanczos`（保护背景油画虚化） | 运动中金属高光闪烁与焦平面跳动 |
| **13** | **强对比霓虹剪影欧漫 2D** | S02E02《冰》<br>Robert Valley | 修长锐利几何剪影 + 大面积纯黑负形 + 干笔水粉 2D + 双色高饱和强调光 | `anime4k_full`（掉帧自动回退 `lanczos`） | 需测灰度下人物与背景是否可分离，不能全靠色相区分 |
| **14** | **夸张软胶潮玩讽刺 3D** | S02E01《自动化客户服务》<br>Ataboy Studios | 极度夸张卡通比例（细肢、拉长颈、大头厚眼睑）+ 光滑软胶哑光 3D 材质 | `lanczos` 优先 | 易因整体过亮过平丢失冷面喜感；需靠偏置构图与动作后半拍停顿 |

---

## 二、主流 Top 6 旗舰视频模型统一适配速查（v4.0 新增）

> 完整公式、LibTV 实时模型键、负面词表、Bonus（Runway Gen-4.5 / Sora 2 / Vidu Q4）与同镜六模型实战范例，见 **[references/top5-video-models.md](references/top5-video-models.md)**。

| 视频模型 | 参考绑定方式 | 提示词写作核心差异 | 音频与时基约束铁律 |
| :--- | :--- | :--- | :--- |
| **1. Google Veo 3.1 / Flow (`Omni 1.2 Flash`)** | `/video` 或 `/animate` 故事板首帧锚定，或 `Characters` + `Ingredients ≤ 3` | 结构化英文电影镜头清单；明写风格 DNA + 动作顺序 + 光影运镜 | `[Audio: ...]` 仅列环境/拟音，末尾写死 `no speech, no voiceover, no background music` |
| **2. ByteDance Seedance 2.6 / 2.5**（`star-video2.6`） | `@图1` / `@Image1` / `@Audio1`（LibTV 为 `{{Node <id>}}`），声明每图分工且禁带入白底 | **中英文导演分镜稿均极强**；推荐 **`0–2s / 2–5s / 5–8s` 分时节拍**；I2V 不复述首帧静态背景 | 默认音画同出！路线 A（后期配音）写死**严禁人声与 BGM**；路线 B（原生口型）写明原话且**仍禁 BGM** |
| **3. MiniMax H3 / H3 Max**（`MiniMax-Hailuo-H3` / `H3-Max`） | 最多 **12 路参考**（9 图 + 3 视频 + 3 音频：`@Image1` / `@Video1` / `@Audio1`），支持 T2VA / I2VA / FL2VA 首尾帧 | 原生 **2K · 24fps · 5–15s**；内联括号运镜 `[tracking]` `[push-in]` `[pan]`（每镜 1 个主运镜）；**严禁堆砌 10 个风格热词**，单镜 1–2 个核心主体最稳 | 原生立体声同出！走后期配音写死 `Clean room tone and foley only; no speech, no background music`；走原生口型用引号写明原话且仍禁 BGM |
| **4. Sand.ai MAGI-2**（`magi-2` · 480B 参数） | 最多 **20 路参考**（10 图 + 5 视频 + 5 音频），LibTV `generate` / `reference`（`{{Node <id>}}`） | 原生 **1080p · 25fps · 4–30s**、支持 **15,000 字导演笔记**与 `0:00–0:05 / Cut to 0:05–0:15` 单次多切；无低分草稿档，新概念先跑 4–6s 试稿 | **Audio 行绝不留空**（否则自编 BGM），走后期混音必写 `no music, no speech`；**入 24fps 母带前必须先转制 25→24fps CFR！** |
| **5. Kling 可灵 4.5 / 4.0 / O3**（`kling-v4-5` / `kling-v3-omni`） | I2V 首帧 / 首尾双帧 / Omni 多图参考 / 动作迁移 | 拆分主体物理动词与明确运镜；I2V 只写**动态变化**；**必填独立 Negative Prompt** | 禁用自带音乐，仅保留物理拟音或静音入轨 |
| **6. Wan 万相 3.0 / 2.7 / 2.6**（`wanx3.0-prime` + RTX 5080 本地） | 首帧 I2V + 画风标签前置（本地走 ComfyUI NVFP4/FP8 Wan 2.2） | **短句直给**（长嵌套从句易令画面停滞）；画风标签置顶 + 必填 Negative Prompt | 无声或纯画面入轨，B 级铺量零积分极省预算 |

---

## 三、原片参考帧资产清单与干净度核验（`assets/`）

> **强制规则**：禁止将含烧录字幕或黑边的参考帧直接作为生图/视频的图像锚点（Image Anchor）！必须先查下表：

| 文件 | 对应画风 | 尺寸与画幅 | 烧录字幕检查 | 使用权限 |
| :--- | :---: | :---: | :---: | :--- |
| `assets/07-tallgrass.jpg` | 07 厚涂 2.5D | 1280×720（含上下黑边） | 无字幕 | 裁剪黑边后可用于美术色温参考 |
| `assets/08-house.jpg` | 08 黏土定格 | 1280×720（含黑边） | **含烧录字幕** | **禁止作生图/视频输入锚点**（仅限人工审片学习） |
| `assets/09-killteam.jpg` | 09 粗线美漫 | 1280×720（含黑边） | **含烧录字幕** | **禁止作生图/视频输入锚点**（同上） |
| `assets/10-swarm.jpg` | 10 生物荧光 | 1280×720（含黑边） | 无字幕 | 裁剪黑边后可用于体积雾与中间灰层参考 |
| `assets/11-mason.jpg` | 11 英式偶 PBR | 1280×720（含黑边） | 无字幕 | 裁剪黑边后可用于材质并置参考 |
| `assets/12-jibaro.jpg` | 12 极繁印象派 | 1280×720（含黑边） | 无字幕 | 裁剪黑边后可用于前景实/背景虚对比参考 |
| `assets/13-ice.jpg` | 13 霓虹剪影 | 1280×720（含黑边） | **含烧录字幕** | **禁止作生图/视频输入锚点**（同上） |
| `assets/14-acs.jpg` | 14 软胶潮玩 | 1280×720（含黑边） | 无字幕 | 裁剪黑边后可用于偏置构图与喜剧配色参考 |

---

## 四、新画风开拍前的最小多镜压测协议

任何画风进入长片批产前，必须在同一场景跑通 **故事板首帧锚定 + 3 镜连贯压测 + 1 次光源切换**：
1. **广角建立 → 反向近景 → 动作回接**：检查同一角色左右站位、屏幕朝向、材质反光与镜头衔接是否成立；
2. **场次光源切换测试**（以 **Style 06** 为例，必须明确 4 种允许光照状态，而不是全片写死 `bright warm sunlit natural lighting`）：
   - `State 1 · Open Daylight`：暖窗自然光 + 清晰暗部沉积物/道具反光；
   - `State 2 · Shuttered Practical`：门闸落下，日光变为细条缝光，画内实用光源（屏幕/灯管）接管面部；
   - `State 3 · Alarm Phase`：连续相位的交替警示红/玫红光（标明亮暗拍与墙面反射，保留高光余量）；
   - `State 4 · Memory / Low-Key`：暗场轮廓光 + 单一暖金/冰蓝投影光源，清晰区分“过去记忆”与“现在时”。
3. 记录模型版本、模式（`First-Frame Anchor` / `@Image` / `Ingredients` / `Start-End Frames`）、有效可用秒数、返工率与漂移原因。

---

## 五、全 14 种纯画风解耦 Prompt 模板（`{SUBJECT}` + `{LIGHTING_AND_CAMERA}` 双槽位）

> **v4.0 写法铁律**：
> - 生图（角色三视图 / 场景概念 / 16:9 故事板）直接填充 `{SUBJECT}` + `{LIGHTING_AND_CAMERA}`；
> - 进入 Top 5 视频引擎做 **首帧图生视频（I2V）** 时，保留画风 DNA 锁定句与防漂移约束，将 `{SUBJECT}` 改写为**分时动作增量**，避免复述首帧静态内容。

### 01 · 超写实电影级 3D CGI
- **EN**：`Ultra-photorealistic 3D CGI cinema film still in the rendering craft of Bad Travelling (Blur Studio). {SUBJECT}. Hyper-tactile subsurface scattering skin, damp fabric micro-fibers, condensation and weathered patina; 35mm anamorphic optics, natural shallow depth of field, subtle chromatic aberration and fine film grain. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`电影级超写实 3D CGI 渲染质感（《差劲旅行》Blur 工艺）。{主体与动作}。次表面散射皮肤、潮湿织物微纤维与做旧包浆；35mm 变形宽银幕光学浅景深、轻微色散与细腻胶片颗粒。{本场光源、影调与运镜}。无文字叠加，无水印。`

### 02 · 印象派手绘 2.5D
- **EN**：`Expressive hand-painted 2.5D stylized animation in the rendering craft of The Witness (Alberto Mielgo). {SUBJECT}. 3D architectural perspective wrapped in raw visible 2D oil and gouache brushstrokes with layered foreground-to-background brush density and bold graphic color planes. Strictly preserve visible hand-painted brushwork, do NOT turn smooth photorealistic 3D. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`印象派手绘 2.5D 渲染质感（《证人》Alberto Mielgo 工艺）。{主体与动作}。3D 透视结构叠加可见 2D 油画与水粉粗笔触、前后景笔触密度分层与块面色彩。严格保留手绘笔触，严禁退化为光滑写实 3D。{本场光源、影调与运镜}。无文字叠加，无水印。`

### 03 · 极简欧漫扁平几何 2D
- **EN**：`Minimalist European graphic-novel flat geometric 2D animation in the art craft of Zima Blue (Robert Valley). {SUBJECT}. Razor-sharp bold black ink outlines, elongated angular stylized proportions, serene flat-colored architectural planes with subtle matte paper grain and restrained palette punctuated by a single focal accent color. Strictly 2D flat graphic art, no 3D rendering. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`极简欧漫扁平几何 2D 工艺（《齐马蓝》Robert Valley 美学）。{主体与动作}。锐利粗黑硬墨线、修长棱角造型、细腻纸纹平涂块面与单一高饱和焦点色。严格保持纯 2D 平面欧漫，严禁 3D 渲染。{本场光源、构图与运镜}。无文字叠加，无水印。`

### 04 · 莫比乌斯 / 迷幻三渲二
- **EN**：`Classic European ligne-claire cel-shaded animation in the craft of The Very Pulse of the Machine. {SUBJECT}. Delicate clean fine black ink outlines with consistent line-weight hierarchy combined with atmospheric flat pastel gradients and graphic cel shading. Strictly graphic ink-and-cel illustration aesthetic, do NOT turn photorealistic CGI. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`莫比乌斯清线三渲二工艺（《机器的脉动》美学）。{主体与动作}。精致清晰的欧漫细黑清线与前后景线宽分层，搭配梦幻粉彩赛璐璐渐变。严格保持墨线赛璐璐美学，严禁写实 CGI。{本场光源、色盘与运镜}。无文字叠加，无水印。`

### 05 · 移轴微缩沙盘风
- **EN**：`Miniature tabletop diorama animation in the craft of Night of the Mini Dead (BUCK Studios). {SUBJECT}. Crisp physical HO-scale miniature proportions with ant-scale tiny figures, extreme shallow optical tilt-shift bokeh band blurring upper and lower edges, fine 35mm film grain and tactile toy-scale motion cadence. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`移轴微缩沙盘工艺（《迷你亡灵之夜》BUCK 美学）。{主体与动作}。物理 HO 比例微缩建筑与蚂蚁级微小人物、上下极浅光学移轴虚化焦带、细腻胶片颗粒与玩具化动作节拍。{本场机位、时间光效与运镜}。无文字叠加，无水印。`

### 06 · 风格化卡通讽刺 3D
- **EN**：`Stylized satirical PBR 3D feature animation in the craft of Three Robots (Blow Studio). {SUBJECT}. Charming quirky stylized proportions, crisp matte-painted metal, weathered tactile surfaces with subtle edge scuffs and rivets, expressive deadpan comedic body language, high-craft feature-animation PBR polish. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`风格化卡通讽刺 PBR 3D 工艺（《三个机器人》Blow Studio 美学）。{主体与动作}。讨喜怪趣的风格化比例、哑光烤漆金属与细微做旧擦痕、极具冷面喜剧感的肢体语言与院线级 PBR 质感。{本场光源状态、曝光与运镜}。无文字叠加，无水印。`

### 07 · 幽暗厚涂油画笔触 2.5D
- **EN**：`Painterly impasto 2.5D stylized 3D animation in the craft of The Tall Grass (Axis Studios). {SUBJECT}. Angular stylized 3D character and object forms wrapped in thick visible oil-painting and palette-knife brushstrokes with fine canvas texture. Strictly preserve visible oil brushwork and readable silhouette separation, do NOT turn clean photorealistic. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`厚涂油画笔触 2.5D 工艺（《高草丛》Axis 美学）。{主体与动作}。棱角风格化 3D 造型叠加厚重可见的油画刮刀笔触与画布肌理，保持清晰剪影与形体可读。严禁变为干净写实。{本场光源、雾气与运镜}。无文字叠加，无水印。`

### 08 · 暗黑手作黏土定格风
- **EN**：`Tactile claymation stop-motion animation in the craft of All Through the House (Blink Industries). {SUBJECT}. Handcrafted sculpted plasticine clay surfaces with subtle stable sculptor fingerprints, matte miniature wool felt fabrics, and wet silicone micro-textures, snappy 12fps stop-motion cadence, macro shallow depth of field. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`手作黏土定格动画工艺（《全屋寂静》Blink 美学）。{主体与动作}。手工油泥微指纹、哑光微缩毛毡与局部湿润硅胶表皮、12fps 停格顿挫感与微距浅景深。{本场冷暖双光与运镜}。无文字叠加，无水印。`

### 09 · 80s 硬核粗线美漫 2D
- **EN**：`Gritty 1980s adult American comic 2D animation in the craft of Kill Team Kill (Titmouse). {SUBJECT}. Heavy bold variable-weight black ink outlines, jagged angular cross-hatched black ink shadows, exaggerated rugged silhouettes, harsh flat cel-shaded colors and subtle vintage cel grain. Strictly flat 2D comic ink aesthetic, do NOT turn 3D photorealistic. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`80 年代硬核粗线美漫 2D 工艺（《杀戮小队》Titmouse 美学）。{主体与动作}。狂放变粗黑硬墨线、锯齿排线硬阴影、硬朗剪影与复古赛璐璐颗粒。严格保持纯 2D 平面墨线，严禁 3D 写实。{本场色温、光比与运镜}。无文字叠加，无水印。`

### 10 · 幽暗生物荧光写实 CGI
- **EN**：`Bioluminescent photorealistic 3D CGI in the craft of Swarm (Blur Studio). {SUBJECT}. Ultra-realistic subsurface scattering, subtly wet translucent organic shaders, layered volumetric atmospheric scattering preserving mid-tone depth and delicate luminous micro-particles, 35mm anamorphic shallow depth of field. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`生物荧光超写实 3D CGI 工艺（《虫群》Blur 美学）。{主体与动作}。次表面散射潮湿半透明有机肌理、保留中间灰层次的体积雾散射与微光微尘，35mm 变形宽银幕浅景深。{本场自发光主光与运镜}。无文字叠加，无水印。`

### 11 · 英式偶动画手作 PBR 3D
- **EN**：`Stylized British handcrafted puppet-inspired 3D animation in the craft of Mason's Rats (Axis Studios). {SUBJECT}. Caricatured lanky puppet-like proportions with elongated thin limbs and expressive sculpted facial features, ultra-tactile PBR shading distinctly differentiating rough woven wool tweed, weathered wood grain, and cold brushed steel. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`英式偶动画手作 PBR 3D 工艺（《梅森的老鼠》Axis 美学）。{主体与动作}。夸张瘦长偶动画比例与雕塑感五官，高触感 PBR 材质清晰区分粗毛呢、风化旧木与冷硬拉丝精钢。{本场光源、景深与运镜}。无文字叠加，无水印。`

### 12 · 极繁巴洛克印象派写实 3D
- **EN**：`Ornate baroque magic-realism 3D animation in the craft of Jibaro (Alberto Mielgo / Pinkman.tv). {SUBJECT}. Hyper-tactile micro-detailed foreground rendering (wet realistic skin, hammered antique metal filigree, jewel glints) dramatically contrasted against a loose raw impressionistic oil-brushstroke background dissolved into creamy painterly bokeh. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`极繁巴洛克印象派写实 3D 工艺（《吉巴罗》Alberto Mielgo 美学）。{主体与动作}。前景微距极致写实（湿润肌理、古金珠饰）强撞背景粗犷印象派油画虚化光斑。{本场日光反差、焦平面与手持运镜}。无文字叠加，无水印。`

### 13 · 强对比霓虹剪影欧漫 2D
- **EN**：`High-contrast neon graphic-novel 2D animation in the craft of Ice (Robert Valley). {SUBJECT}. Sharp elongated angular character geometry, bold solid-black negative-space silhouettes ensuring clean grayscale figure-ground separation, raw dry-brush gouache 2D brushwork slashed by explosive dual-tone neon color accents. Strictly 2D stylized graphic art. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`强对比霓虹剪影欧漫 2D 工艺（《冰》Robert Valley 美学）。{主体与动作}。修长锐利几何与大面积负形剪影（确保灰度下人物与背景可分离）、干笔水粉 2D 与双色霓虹撞色。严格保持纯 2D 风格化平面艺术。{本场构图、光色与运镜}。无文字叠加，无水印。`

### 14 · 夸张软胶潮玩讽刺 3D
- **EN**：`Exaggerated caricatured vinyl-toy stylized 3D animation in the craft of Automated Customer Service (Ataboy Studios). {SUBJECT}. Extreme satirical cartoon proportions with spindly thin limbs, elongated necks, oversized sculpted heads, heavy-lidded deadpan features, smooth satin-vinyl and matte-plastic 3D shaders with crisp simplified geometric props. {LIGHTING_AND_CAMERA}. No text overlays, no watermarks.`
- **ZH**：`夸张软胶潮玩讽刺 3D 工艺（《自动化客户服务》Ataboy 美学）。{主体与动作}。极度夸张卡通比例与厚眼睑麻木神态，光滑软胶与哑光潮玩 3D 着色，极简几何道具与偏置讽刺构图。{本场光色、喜剧停顿与运镜}。无文字叠加，无水印。`
