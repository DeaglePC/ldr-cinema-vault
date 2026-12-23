---
name: ldr-visual-styles
description: 《爱、死亡和机器人》全 14 大电影级画风完整库（01–06 核心六大阵营 + 07–14 NAS 原片实抽进阶八大画风）。所有模板均为纯粹可复用的美术画风公式（造型比例、渲染材质、笔触线条、色盘光影、镜头光学质感），彻底剥离具体剧集场景绑定；当用户要调用这 14 种画风生成任意题材的概念图、角色定妆、分镜首尾帧或 8 秒/短片视频时使用本技能。
---

# 《爱、死亡和机器人》14 大电影级画风全库（01–14 · 纯画风解耦版）

> **核心原则（画风与场景彻底解耦）**：本技能沉淀的是**纯粹的视觉画风语言**（造型比例、笔触/线条、材质着色器、色盘光影、镜头光学质感），**不绑定任何原剧集的具体场景或道具**。无论 `{SUBJECT}` 是现代都市、古代江湖、日常喜剧还是深空科幻，套用模板后都能只迁移画风、不串场景。
> 配套电影放映厅交互预览页见独立画风仓库：`/Users/patrickdu/ldr-cinema-vault/index.html`（内置全部 14 种画风 8 秒原声实拍样片 + 113 秒 Showreel）。

---

## 一、14 大画风全景矩阵与 AI 生产路由

| 编号 | 画风名称 | 参考出处 / 工作室 | 核心纯画风 DNA | 推荐生图（0 积分） | 视频防漂移策略（Flow / 5080 / LibTV） |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **01** | **超写实电影级 3D CGI** | 《差劲旅行》<br>Blur / David Fincher | 次表面散射皮肤/湿润微距织物 + 70% 以暗作画 + 单点实用光源 + 35mm 变形宽银幕 | Antigravity | Flow `Omni 1.2 Flash` 双锁 / LibTV `Seedance 2.5` |
| **02** | **印象派手绘 2.5D** | 《证人》<br>Alberto Mielgo | 3D 空间透视叠加粗犷 2D 油画/水粉笔触 + 高饱和赛博霓虹撞色 + 拟真手持呼吸感 | Antigravity | **强烈建议首尾帧双锁** + 加 `do NOT turn smooth 3D` |
| **03** | **极简欧漫扁平几何 2D** | 《齐马蓝》<br>Robert Valley | 锐利粗黑硬墨线 + 修长几何人物 + 大面积克制平涂留白 + 单一高饱和主题色 | Antigravity | 纯 2D 扁平锁风格极稳，首尾双锁防变 3D |
| **04** | **莫比乌斯 / 迷幻三渲二** | 《机器的脉动》<br>Moebius / Polygon | 欧漫清线（Ligne Claire）细黑轮廓 + 粉紫/硫磺黄/青蓝迷幻渐变色带 + 诗意缓移 | Antigravity | **建议首尾双锁**保住清线与粉彩渐变 |
| **05** | **移轴微缩沙盘风** | 《迷你亡灵之夜》<br>BUCK Studios | 135mm 长焦高位锁定俯拍 + 上下极浅移轴景深 + 蚂蚁级微缩比例 + 加速定格玩具节奏 | Antigravity | **必须锁定机位 + 首尾帧双锁 + 5–8s** |
| **06** | **风格化卡通讽刺 3D** | 《三个机器人》<br>Blow Studio | 明快干净风格化 PBR 3D + 复古做旧涂装与夸张角色比例 + 明亮自然日光 + 冷面停顿喜剧 | Antigravity | Flow `Omni 1.2 Flash` / 5080 `LTX-2.5` 单/双锁均极稳 |
| **07** | **幽暗厚涂油画笔触 2.5D** | S02E05《高草丛》<br>Axis Studios | 棱角风格化 3D 造型叠加厚重可见油画刮刀笔触 + 深墨绿低压影调 + 单点暖橙微光勾边 | Antigravity | **强烈建议首尾帧双锁**防止厚涂笔触漂成写实 |
| **08** | **暗黑手作黏土定格风** | S02E06《全屋寂静》<br>Blink Industries | 手工油泥微缩指纹、毛毡织物与湿润硅胶表皮 + 暖烛/钨丝光撞冷月蓝 + 微距极浅景深 | Antigravity | Flow / 5080 `Wan 2.2`；加 `snappy 12fps stop-motion cadence` |
| **09** | **80s 硬核粗线美漫 2D** | S03E05《杀戮小队》<br>Titmouse | 狂放变粗黑硬墨线 + 锯齿块面排线硬阴影 + 军绿/铁锈暖琥珀赛璐璐 + 80s 胶片颗粒 | Antigravity | **首尾双锁** + `strictly keep 2D flat comic ink` |
| **10** | **幽暗生物荧光写实 CGI** | S03E06《虫群》<br>Blur Studio | 超写实 SSS 潮湿半透明肌理 + 极低调体积雾暗部 + 纯青蓝生物自发光与微光微尘粒子 | Antigravity | Flow `Omni 1.2 Flash` / LibTV `Seedance 2.5` 极稳 |
| **11** | **英式偶动画手作 PBR 3D** | S03E07《梅森的老鼠》<br>Axis Studios | 偶动画瘦长夸张比例（细肢/大鼻雕塑五官）+ 粗毛呢/旧木与冷硬精钢并置 PBR + 阴天柔光 | Antigravity | 风格化 PBR 锁定极稳，单/双锁均可 |
| **12** | **极繁巴洛克印象派写实 3D** | S03E09《吉巴罗》<br>Alberto Mielgo | 前景微距极致写实（湿润皮肤/敲打黄金珠饰）强撞背景粗犷印象派油画笔触虚化 + 手持浅焦 | Antigravity | **首尾双锁**保住油画虚化背景；高难舞蹈可走 `Kling 3.0` |
| **13** | **强对比霓虹剪影欧漫 2D** | S02E02《冰》<br>Robert Valley | 修长锐利棱角几何 + 大面积纯黑剪影 + 墨青炭黑暗底炸裂电光青/猩红双色霓虹 + 干笔水粉 | Antigravity | 纯 2D 强色块双锁极稳 |
| **14** | **夸张软胶潮玩讽刺 3D** | S02E01《自动化客户服务》<br>Ataboy Studios | 极度夸张卡通讽刺比例（细长四肢、大头拉长脸、厚眼睑）+ 光滑软胶哑光 3D + 复古马卡龙日光 | Antigravity | Flow `Omni 1.2 Flash` / 5080 `LTX-2.5` 极稳 |

---

## 二、已实测验证的零漂移 SOP
1. **首尾帧双锁（0 LibTV 积分）**：用 Antigravity 生成高细节首帧（锁定焦段、曝光、比例、色盘），再垫首帧生成同机位推进 5–8 秒的尾帧。
2. **视频主力路由**：Google Flow Ultra（`https://flow.google.com/u/2/` · `Omni 1.2 Flash` · `720p` · `5–8 秒` · `16:9` · 首尾双锁，含 48kHz 原声）；重度铺量可切 RTX 5080 本地 `LTX-2.5` / `Wan 2.2`；极少数多人高难戏走 LibTV。
3. **质检闭环**：每条视频抽帧肉眼检查无画风漂移、无穿帮后再合片。

---

## 三、全 14 种纯画风中英文 Prompt 模板（替换 `{SUBJECT}` 即可）

### 01 · 超写实电影级 3D CGI
- **EN**：`Ultra-photorealistic dark 3D CGI cinema film still in the art style of Bad Travelling (Blur Studio / David Fincher). {SUBJECT}. Hyper-tactile subsurface scattering skin, damp fabric micro-fibers, condensation and weathered patina; extreme low-key "painting with darkness" lighting with 70% deep shadow and one motivated practical warm light carving crisp specular highlights. 35mm anamorphic cinema lens, ultra-shallow depth of field, subtle chromatic aberration and Kodak Vision3 500T film grain, no text, no watermark.`
- **ZH**：`电影级超写实暗黑 3D CGI 剧照（《差劲旅行》Blur/芬奇美学）。{主体与场景}。电影级次表面散射皮肤、潮湿织物微纤维与做旧包浆细节；极低调“以暗作画”布光，70% 画面沉入层次深影，仅靠单一画内实用暖光勾勒锐利高光。35mm 变形宽银幕浅景深、轻微色散与 Kodak 500T 胶片颗粒，无文字，无水印。`

### 02 · 印象派手绘 2.5D
- **EN**：`Expressive hand-painted 2.5D stylized animation film still in the art style of The Witness (Alberto Mielgo). {SUBJECT}. 3D architectural perspective aggressively wrapped in raw visible 2D oil and gouache brushstrokes, bold graphic color planes, explosive high-saturation cyberpunk magenta, electric cyan, and amber highlights across wet reflective surfaces. Dynamic handheld Dutch-angle energy, painted motion streaks, strictly preserve visible hand-painted brushwork, do NOT turn smooth photorealistic 3D, no text, no watermark.`
- **ZH**：`印象派手绘质感 2.5D 动画剧照（《证人》Alberto Mielgo 美学）。{主体与场景}。3D 空间透视结构上叠加粗犷清晰的 2D 油画与水粉手绘笔触，大胆块面色彩，湿润反光表面炸裂高饱和赛博品红、电光青与暖琥珀高光。动感手持荷兰角张力，严格保留可见手绘笔触，严禁变为光滑写实 3D，无文字，无水印。`

### 03 · 极简欧漫扁平几何 2D
- **EN**：`Minimalist European graphic-novel flat geometric 2D animation film still in the art style of Zima Blue (Robert Valley). {SUBJECT}. Razor-sharp bold black ink outlines, elongated angular stylized proportions, vast serene flat-colored architectural planes with subtle matte paper grain; restrained monochrome pale-grey and slate palette punctuated by ONE single high-saturation electric-blue focal accent. Perfectly symmetrical wide architectural framing, poetic existential stillness, strictly 2D flat graphic art, no 3D rendering, no text, no watermark.`
- **ZH**：`极简欧漫扁平几何 2D 动画剧照（《齐马蓝》Robert Valley 美学）。{主体与场景}。锐利粗黑硬墨线描边，修长棱角人物比例，大面积宁静平涂色块与细腻纸张肌理；克制的浅灰与冷岩灰单色基底上，仅以唯一一块高饱和“齐马蓝”作为视觉焦点。完美对称广角建筑构图与诗意留白，严格保持纯 2D 平面欧漫，无文字，无水印。`

### 04 · 莫比乌斯 / 迷幻三渲二
- **EN**：`Classic European Moebius ligne-claire psychedelic cel-shaded animation film still in the art style of The Very Pulse of the Machine. {SUBJECT}. Delicate clean fine black ink linework combined with flat atmospheric pastel gradients of sulfur-yellow, dusty lavender, coral pink, and deep cosmic indigo; surreal ethereal light bands and poetic sci-fi wonder. Strictly graphic ink-and-cel illustration aesthetic, do NOT turn photorealistic CGI, no text, no watermark.`
- **ZH**：`莫比乌斯清线迷幻三渲二动画剧照（《机器的脉动》美学）。{主体与场景}。精致利落的欧漫细黑清线轮廓叠加梦幻粉彩渐变色带（硫磺黄、薰衣草紫、珊瑚粉与深空靛蓝），超现实流动光带与诗意漫游气质。严格保持手绘墨线赛璐璐美学，严禁变为写实 CGI，无文字，无水印。`

### 05 · 移轴微缩沙盘风
- **EN**：`Locked high-angle 135mm telephoto tilt-shift miniature diorama film still in the style of Night of the Mini Dead (BUCK Studios). {SUBJECT}. Extreme shallow optical tilt-shift bokeh heavily blurring the top and bottom frame edges so real architecture and ant-scale tiny figures (2% frame height) look like an intricate physical HO-scale tabletop model. Subdued realistic cinema daylight or moody twilight shadows, fine 35mm film grain, absurd deadpan miniature scale, no text, no watermark.`
- **ZH**：`高位移轴微缩沙盘电影剧照（《迷你亡灵之夜》BUCK 美学）。{主体与场景}。135mm 长焦高位锁定俯拍，画面上下缘极浅移轴景深强烈虚化，将建筑与蚂蚁级微小人物（占画面高度 2%）化作精致物理 HO 比例微缩模型沙盘。克制电影级自然光或暗夜冷暖反差，细腻 35mm 胶片颗粒，无文字，无水印。`

### 06 · 风格化卡通讽刺 3D
- **EN**：`Clean bright stylized satirical PBR 3D animation film still in the art style of Three Robots (Blow Studio). {SUBJECT}. Charming quirky stylized proportions, crisp matte-painted metal and weathered tactile surfaces with subtle scuffs, bright warm sunlit natural lighting with airy cinematic depth of field, expressive deadpan comedic body language. High-craft feature-animation PBR polish, no text, no watermark.`
- **ZH**：`明快风格化卡通讽刺 3D 动画剧照（《三个机器人》Blow Studio 美学）。{主体与场景}。讨喜怪趣的风格化比例，干净哑光漆面与细微做旧擦痕的高质感 PBR 材质，温暖明亮的自然日光与通透电影景深，极具冷面喜剧感的肢体语言，无文字，无水印。`

### 07 · 幽暗厚涂油画笔触 2.5D
- **EN**：`Painterly 2.5D stylized 3D animation film still in the art style of The Tall Grass (Axis Studios). {SUBJECT}. Angular stylized 3D character and object forms heavily wrapped in visible thick oil-painting and palette-knife brushstrokes, moody low-key emerald-teal and pitch-black shadow palette, subtle atmospheric haze, a single small warm amber accent light carving crisp rim highlights out of deep darkness. 2.39:1 anamorphic framing, fine painterly canvas grain, strictly preserve visible oil brushwork, do NOT turn clean photorealistic, no text, no watermark.`
- **ZH**：`幽暗厚涂油画笔触 2.5D 动画剧照（《高草丛》Axis 美学）。{主体与场景}。瘦长棱角 3D 造型表面叠加厚重清晰的油画刮刀手绘笔触，极低调深墨绿与纯黑暗部影调，柔和暗夜雾气，仅靠单一微弱暖橙点光勾勒轮廓光。严格保留可见油画厚涂肌理，严禁变为干净写实，无文字，无水印。`

### 08 · 暗黑手作黏土定格风
- **EN**：`Dark tactile claymation stop-motion animation film still in the art style of All Through the House (Blink Industries). {SUBJECT}. Handcrafted sculpted plasticine clay surfaces with subtle tiny sculptor fingerprints, matte miniature wool felt fabrics, and glistening wet silicone micro-textures. High-contrast dual lighting clashing warm practical candlelight/tungsten glow against cold midnight-blue ambient shadows, macro cinema lens with ultra-shallow depth of field, uncanny tactile miniature stop-motion realism, no text, no watermark.`
- **ZH**：`暗黑手作黏土定格动画剧照（《全屋寂静》Blink 美学）。{主体与场景}。手工塑形油泥肌理与细微指纹、哑光微缩毛毡织物与局部湿润硅胶表皮并存；暖烛/钨丝点光与冷冽午夜蓝暗影形成强烈心理反差，微距镜头极浅景深，手作微缩定格质感，无文字，无水印。`

### 09 · 80s 硬核粗线美漫 2D
- **EN**：`Gritty 1980s R-rated American adult comic 2D animation film still in the art style of Kill Team Kill (Titmouse). {SUBJECT}. Heavy bold variable-weight black ink outlines, jagged angular cross-hatched black ink shadows, exaggerated rugged geometric character silhouettes, harsh flat cel-shaded colors in desaturated olive-drab, rust-orange, and warm amber highlights. Raw hand-drawn graphic energy, subtle vintage 1980s cel-animation grain, strictly maintain flat 2D comic ink aesthetic, do NOT turn 3D photorealistic, no text, no watermark.`
- **ZH**：`80 年代硬核粗线美漫 2D 动画剧照（《杀戮小队》Titmouse 美学）。{主体与场景}。狂放粗黑变线硬墨线勾边，锯齿状硬切黑色排线阴影，夸张硬朗几何体块，低饱和军绿、铁锈橙与暖琥珀高反差赛璐璐硬光与复古 80s 颗粒。严格保持纯 2D 平面墨线风格，严禁转 3D 写实，无文字，无水印。`

### 10 · 幽暗生物荧光写实 CGI
- **EN**：`Dark bioluminescent photorealistic 3D CGI film still in the art style of Swarm (Blur Studio). {SUBJECT}. Ultra-realistic subsurface scattering, subtly wet translucent organic surface shaders, deep low-key murky darkness filled with dense atmospheric volumetric haze. Illuminated primarily by eerie glowing cyan and deep-blue bioluminescent light sources with delicate luminous micro-particles drifting in the air, 35mm anamorphic lens shallow depth of field, cinematic dark sci-fi realism, no text, no watermark.`
- **ZH**：`幽暗生物荧光超写实 3D CGI 剧照（《虫群》Blur 美学）。{主体与场景}。电影级次表面散射与潮湿半透明有机肌理，沉浸在极低调深暗体积雾中；仅靠幽蓝与冰青生物自发光照亮，空气漂浮微光尘埃粒子，35mm 变形宽银幕浅景深，无文字，无水印。`

### 11 · 英式偶动画手作 PBR 3D
- **EN**：`Stylized British handcrafted puppet-inspired 3D animation film still in the art style of Mason's Rats (Axis Studios). {SUBJECT}. Caricatured lanky puppet-like proportions with elongated thin limbs and expressive sculpted facial features, ultra-tactile PBR surface shading juxtaposing rough woven wool tweed fabrics, weathered wood grain, and cold brushed-steel mechanical parts. Soft overcast diffused natural daylight, rich miniature-like depth of field, witty tactile handcrafted 3D cinematography, no text, no watermark.`
- **ZH**：`英式偶动画手作 PBR 3D 动画剧照（《梅森的老鼠》Axis 美学）。{主体与场景}。夸张瘦长偶动画比例（细长肢体与雕塑感五官），高触感 PBR 材质将粗砺手工毛呢、风化旧木与冷硬拉丝精钢巧妙并置，柔和阴天漫反射自然光与微缩电影景深，无文字，无水印。`

### 12 · 极繁巴洛克印象派写实 3D
- **EN**：`Ornate baroque magic-realism 3D animation film still in the art style of Jibaro (Alberto Mielgo / Pinkman.tv). {SUBJECT}. Hyper-tactile micro-detailed foreground rendering featuring glistening wet textures, intricate antique hammered metallic filigree, rich jewel specular glints, and raw realistic skin shading, violently contrasted against a completely loose, raw impressionistic oil-brushstroke background dissolved into creamy painterly bokeh. High-contrast dappled natural sunlight, restless handheld documentary lens energy, no text, no watermark.`
- **ZH**：`极繁巴洛克印象派写实 3D 动画剧照（《吉巴罗》Alberto Mielgo 美学）。{主体与场景}。前景主体微距极致写实（湿润皮肤、敲打古金与珠饰高光），与背景粗犷印象派油画笔触大光斑虚化激烈碰撞；高反差斑驳自然日光，纪录片式手持浅焦呼吸感，无文字，无水印。`

### 13 · 强对比霓虹剪影欧漫 2D
- **EN**：`High-contrast neon graphic-novel 2D animation film still in the art style of Ice (Robert Valley / Passion Animation Studios). {SUBJECT}. Sharp elongated angular character geometry, bold solid-black silhouette planes, deep abyssal ink-teal and charcoal shadow base slashed dramatically by explosive high-saturation electric cyan and blazing crimson neon color accents. Expressive raw dry-brush gouache 2D brushwork, flat-plane graphic lighting, bold low-horizon wide framing, strictly 2D stylized graphic art, no text, no watermark.`
- **ZH**：`强对比霓虹剪影欧漫 2D 动画剧照（《冰》Robert Valley 美学）。{主体与场景}。修长锐利棱角几何造型与大面积纯黑剪影色块，深墨青炭黑暗底上仅炸裂高饱和电光青与炽烈猩红双色霓虹撞色，干笔水粉 2D 粗笔触与低地平线宽幅构图，无文字，无水印。`

### 14 · 夸张软胶潮玩讽刺 3D
- **EN**：`Exaggerated caricatured vinyl-toy stylized 3D animation film still in the art style of Automated Customer Service (Ataboy Studios). {SUBJECT}. Extreme satirical cartoon character proportions with spindly thin limbs, elongated necks, oversized sculpted heads, and heavy-lidded deadpan expressive features; clean smooth satin-vinyl and matte-plastic stylized 3D surface shading paired with crisp simplified geometric props. Bright sunlit retro mid-century pastel color harmony (mint-teal, warm cream, burnt orange, walnut accents), crisp clean daylight, deadpan satirical comedy aesthetic, no text, no watermark.`
- **ZH**：`夸张软胶潮玩讽刺 3D 动画剧照（《自动化客户服务》Ataboy 美学）。{主体与场景}。极度夸张卡通讽刺比例（细长肢体、拉长脖颈、大头雕塑脸与厚眼睑麻木神态），干净光滑软胶与哑光潮玩 3D 着色，明快通透日光与复古马卡龙配色（薄荷青、奶油白、暖橘、胡桃木），冷面讽刺喜剧质感，无文字，无水印。`
