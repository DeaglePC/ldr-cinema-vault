# Top 5 主流 AI 视频模型提示词与多模型混编实战手册（v4.0）

> **核心理念：前期故事板与后期母带“模型无关”，视频生成层“按镜路由、按引擎翻译”。**
> 无论选择哪家视频模型，都复用同一套 `ldr-visual-styles`（01–14 纯画风 DNA）＋批准后的 **16:9 故事板首帧锚点** ＋ **24fps / 48kHz PCM 后期混音母带**。切模型时，只改本手册对应的**参考绑定语法、动作书写方式、音频锁死策略与负面约束**。

---

## 一、Top 5 主流视频模型全景定位与 S/A/B 镜级路由

| 排名 | 视频模型引擎 | 核心强项 | 推荐镜级路由 | 典型参考绑定语法 | 音频默认策略（防翻车核心） |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Google Veo 3.1 / Flow (`Omni 1.2 Flash`)** | 电影级布光、高遵循度、原生 `Characters` 角色库、12s 素材上限 + Flow Music 联动 | **A 级主叙事主力 / S 级建立镜** | Flow `/video` 或 `/animate` 故事板首帧锚定（返工率实测 `5.56%–6.90%`）；或 `Ingredients`（≤3 项） | 末尾锁死 `Pure diegetic room tone and subtle foley only; no speech, no voiceover, no background music.` |
| **2** | **ByteDance Seedance（2.5 / 2.6）** | 多模态 `@Image/@Video/@Audio` 强绑定、分时节拍推进、中文/英文导演指令均极强、支持原生口型与视频编辑 | **S 级英雄镜 / 口型特写 / 复杂多主体调度** | `@图1` / `@Image1` / `@Audio1`（LibTV 画布用 `{{Node <id>}}`），明确指定每张图分工，禁带入白底 | **必须二选一**：走后期配音时写死**严禁人声与 BGM**；走原生口型时写明语种+原话，且**仍严禁 BGM** |
| **3** | **Kling 可灵（2.5 / 3.0+）** | 强物理动力学、毛发/衣料/液体微动作、首尾双帧控制、Omni 多图参考、动作幅度可控 | **S 级动作物理镜 / 首尾精准衔接转场镜** | 首帧 + 尾帧双锁，或 Omni 多图主体绑定；I2V 只写**变化与运镜**，不复述静态画面 | 关闭/抑制自带背景音乐；若开原生音效仅要具体物理拟音，绝不让模型自由发挥配乐 |
| **4** | **Runway（Gen-4 / Gen-4.5）** | 极佳跨镜一致性、影视级精确运镜控制（Dolly / Pan / Tilt / Orbit / Handheld）、单一连续镜头结构稳 | **A 级连贯机位推进 / 人物情感中近景** | Reference Image 锁风格与人物 + 单镜头纯英文摄影机指令；支持 Act-One 表演迁移 | 保持纯环境/拟音或静音导出，所有对白、音乐、LRA 动态统一交由 48kHz PCM 后期混音 |
| **5** | **Wan 万相（2.2 / 2.6+，含 RTX 5080 本地开源）** | 高性价比 1080p 批量生成、2D 动画与风格化适配极强、支持本机 RTX 5080（16GB NVFP4/FP8）零积分铺量 | **B 级氛围插镜 / 过渡空镜 / 批量试稿** | 首帧图生视频（I2V）+ 短句直给画风与主动作；配合明确 Negative Prompt 防形变与停滞 | 无音频或仅作无声素材入轨，由后期 AMB + Foley + VoxCPM2 统一铺声 |

> **Bonus 扩展兼容（Top 6–7）**：
> - **Hailuo 海螺（MiniMax Video 2.3+）**：极擅长情绪微表情与戏剧化快节奏，使用方括号运镜指令 `[Push in]` `[Low angle]` `[Tracking shot]` `[Pan left]`，强推荐用于情绪特写与紧张推进。
> - **Sora 2**：擅长深度世界物理模拟与连续因果链，把物理因果显式写清（`A hits B -> cracks radiate -> collapses`），负面约束直接自然语言写进正文末尾而非单独负向框。

---

## 二、所有引擎通用的 4 条“防翻车铁律”

1. **I2V 增量描写铁律（Delta-Only Rule）**：使用批准后的 16:9 故事板作首帧锚定时，**严禁把图中已画死的服装、家具、构图重写 100 字**；正文只写 **“首帧继承声明 + 接下来发生的动作变化 + 运镜轨迹 + 声音规则”**，否则极易触发画面闪烁、重绘或人物瞬移。
2. **一镜一连续事件（Single Continuous Shot）**：单条生成只写一个连续机位与 1–3 个顺序动作节拍，禁止在一条 Prompt 里硬塞“先切特写再切全景最后转场到次日”。
3. **画风防退化锁（Anti-3D-Drift Lock）**：跑 2D / 2.5D / 黏土画风（如 `02 / 03 / 04 / 07 / 08 / 09 / 13`）时，必须在约束段明写**“严格保持首帧 2D 硬墨线/手绘笔触/黏土停格，严禁漂移为光滑写实 3D”**。
4. **音频洁癖与空白屏铁律**：
   - 只要进入我们的 **48kHz PCM 四层混音管线**，**所有模型一律严禁自带 BGM**（否则破坏 30%–45% 真实全零无乐留白与 STFT 避让）；
   - 决定剧情因果的动态数字、星级、倒计时、复杂 UI 仍拍干净/空白屏幕，由后期平面跟踪 + 2× 矢量重绘合成。

---

## 三、Top 5 模型专属 Prompt 模板（可直接复制套用）

### 1. Google Veo 3.1 / Flow（`Omni 1.2 Flash`）
- **最佳模式**：新建项目后在输入框打 `/` 切 `/video` 或 `/animate`，上传批准后的 **16:9 故事板面板作为首帧**（或挂载 `Characters` + `Ingredients ≤ 3`）。
- **Prompt 结构**：`[Style DNA Lock] + [Temporal Action Progression] + [Camera & Practical Lighting Evolution] + [Audio & Exclusion Clause]`
```text
{STYLE_DNA_EN_SHORT}. Preserve exact composition, character geometry, and color palette from the anchored first frame.
{ACTION_PROGRESSION_IN_ENGLISH: Beat 1 -> Beat 2 -> Beat 3 with concrete physical micro-reactions}.
{CAMERA_AND_LIGHTING: single motivated camera move, focal feel, practical light shift}.
[Audio: {SPECIFIC_ROOM_TONE_AND_FOLEY_ONLY}]. Strictly no speech, no voiceover, no background music, no text overlays, no watermarks.
```

---

### 2. ByteDance Seedance（2.5 / 2.6，即梦 / 火山 / LibTV）
- **核心优势**：支持多图/视频/音频 `@` 分工 + 秒级分时节拍 + 原生音画同出；中文与英文导演分镜稿理解都极强。
- **挂图规范**：`@图1` = 批准后的 16:9 故事板首帧；`@图2/@图3` = 角色三视图（必须声明**严禁带入白色影棚背景**）；LibTV 画布内将 `@图1` 替换为 `{{Node <nodeId>}}`。
- **Prompt 结构**：`【参考分工】→【分时动作 0–2s / 2–5s / 5–8s】→【镜头与光影】→【音频路线 A 或 B】→【防穿帮约束】`
```text
【参考分工】
以 @图1 为首帧与主画面，严格继承其构图、站位、色彩与画风质感（{STYLE_DNA_ZH_SHORT}）；
@图2 仅用于锁定主角面部、发型与服装一致性，严禁带入三视图的纯白背景。

【分时主体动作】
0–2秒：{角色从 @图1 初始姿态启动，写出具体视线与起始动作}；
2–5秒：{核心道具交互与清晰物理变化，配角/环境同步反应}；
5–8秒：{动作落定后的克制微表情与 1 秒冷面停顿}。

【镜头与光影】
{单一明确运镜，如：平视中景平稳慢推至近景；画内实用光源变化}。

【音频指令（二选一）】
- 路线 A（接 VoxCPM2 + 48kHz 后期混音，默认首选）：仅保留低沉环境底噪与清脆的{具体拟音}，严禁人声、对白、旁白和任何背景音乐。
- 路线 B（特写原生口型对话）：角色用{冷静/低沉}语调说英文：“{EXACT_LINE}”，口型自然贴合；仅有轻柔环境音与拟音，严禁任何背景音乐。

【防穿帮约束】
严格保持 @图1 的画风与材质（严禁退化为写实光滑 3D）；无多余人物、无变形手指、无画面文字叠加、无内置字幕、无水印。
```

---

### 3. Kling 可灵（2.5 / 3.0+）
- **核心优势**：物理交互、衣料/发丝/液滴微动态、首尾双帧衔接、Omni 多图参考。
- **写法要点**：明确拆分**主体动作动词**与**摄影机运动**；I2V 模式下不重复描写图里已有静物；**必须填写独立 Negative Prompt**。
- **Prompt 结构**：`[Shot Size & Camera Move] + [Primary Kinetic Action & Micro-Physics] + [Secondary Environment Motion] + [Style Lock]`
```text
# Positive Prompt
{SHOT_SIZE}, {EXPLICIT_CAMERA_MOVE: e.g. slow steady dolly-in / smooth 30-degree arc pan}.
From the starting frame, {SUBJECT} performs {CONCRETE_PHYSICAL_ACTION_WITH_CLEAR_VERBS}, with realistic subtle secondary motion ({CLOTH_HAIR_LIGHT_SHIFT}).
Maintain exact {STYLE_DNA_EN_SHORT} and character identity from the reference image without altering proportions or palette.
Subtle ambient room tone and crisp {SPECIFIC_FOLEY} only; no music, no dialogue.

# Negative Prompt（必填）
malformed hands, extra fingers, morphing face, identity drift, flickering lines, sudden camera jump, photorealistic 3D rendering (when 2D), text distortion, subtitles, watermark, background music
```

---

### 4. Runway（Gen-4 / Gen-4.5）
- **核心优势**：摄影机语言极度忠实、镜头间造型一致性强、适合连续叙事段落。
- **写法要点**：偏简洁英文电影摄影表风格，**动作描述保持克制、单线清晰**，避免塞入互相打架的多重运镜（如同时写“急推+环绕+手持摇晃”）。
```text
Continuous single shot. {SHOT_SIZE}, {ONE_PRECISE_CAMERA_MOVE: e.g. slow horizontal tracking right at eye level, locked horizon}.
Starting from the reference image, {SUBJECT} {SINGLE_CLEAR_ACTION_PROGRESSION}. {SUBTLE_REACTION_AND_FINAL_HOLD}.
Lighting remains {CONSISTENT_OR_MOTIVATED_SHIFT}. Strictly preserve {STYLE_DNA_EN_SHORT}, clean edges, stable line weight, zero morphing. No text overlays, no subtitles, no music.
```

---

### 5. Wan 万相（2.2 / 2.6+，云端 & RTX 5080 本地开源）
- **核心优势**：风格化与 2D 动画表现扎实、成本极低（本机 RTX 5080 16GB 可走 ComfyUI NVFP4/FP8 零积分批产 B 级空镜/插镜）。
- **写法要点**：**画风标签放最前**，句子短促有力（长难从句容易导致 Wan 2.6 画面“冻住”不动）；务必配合独立 Negative Prompt。
```text
# Positive Prompt
{STYLE_TAG_UPFRONT: e.g. Minimalist European 2D graphic-novel animation, bold black ink outlines, flat matte paper texture}.
{CAMERA_MOVE: Slow steady lateral pan right}.
{PUNCHY_SUBJECT_ACTION: Short concrete sentences describing clear movement from start to end}.
Stable framing, consistent character proportions and palette, clean flat shading.

# Negative Prompt（必填）
static frozen image, morphing limbs, extra fingers, blurry lines, 3D CGI glossy shading (when 2D), flickering text, watermark, subtitles, low quality
```

---

### Bonus · Top 6–7 快速适配卡

- **Hailuo 海螺（MiniMax Video 2.3+）**：用方括号把运镜直接嵌入正文，擅长情绪爆发与面部微反应：
  ```text
  [Medium close-up] [Slow push in]. {SUBJECT_EMOTIONAL_ACTION_AND_MICRO_EXPRESSION}. {LIGHTING_SHIFT}. Strictly preserve {STYLE_DNA_EN_SHORT} from reference image. No subtitles, no watermark.
  ```
- **Sora 2**：主打物理因果链模拟，把“因 → 物理传导 → 果”写透，负面约束融入正文末句：
  ```text
  {CAMERA_AND_FRAMING}. {CAUSE_ACTION}, causing {EXACT_PHYSICAL_CONSEQUENCE_AND_SECONDARY_REACTION}. {LIGHTING_AND_STYLE_DNA}. Keep the exact palette and art craft without shifting style, adding text overlays, subtitles, or background music.
  ```

---

## 四、同镜五模型横向对照实战（《静默握手》Style 03 · 美术馆品味外包）

> **统一视觉锚**：批准后的 16:9 故事板画板（极简欧漫 2D 硬墨线 + 暖灰纸纹 + AURELIA 暖米赤陶 `#D97757` 点缀；一对夫妻面对纯白空白画布低头看玻璃屏）。

1. **Google Veo 3.1 / Flow（`/video` 首帧锚定）**
   > `Minimalist European graphic-novel flat geometric 2D animation in the craft of Zima Blue (Robert Valley), razor-sharp bold black ink outlines and subtle matte paper grain. Preserve the exact gallery composition, blank white canvas, and terracotta (#D97757) accent palette from the first frame. First, the couple stares blankly at the empty white canvas, then lowers their gaze in unison to their glass tablets; a gentle warm terracotta starburst pulse ripples across the screens; both relax their shoulders and nod with identical polite smiles as gallery visitors behind them repeat the exact same gesture in a domino wave. Slow level lateral tracking shot gliding right across the quiet gallery under steady diffused skylight. [Audio: Quiet museum room tone, faint fabric rustle, soft single electronic chime]. Strictly no speech, no voiceover, no background music, no text overlays.`

2. **ByteDance Seedance 2.6（`@图1` 故事板首帧）**
   > `以 @图1 为首帧画面，严格继承极简欧漫 2D 粗黑硬墨线、修长棱角人物与暖灰纸纹平涂质感。0–2秒：画布前的夫妻呆滞凝视空白画框后，几乎同步低头看向手中的玻璃平板；2–5秒：平板表面闪过柔和的赤陶橙色（#D97757）星芒波纹，两人读完提示后肩膀同步放松、整齐点头并露出如出一辙的礼貌微笑；5–8秒：右侧排队的其他观众像多米诺骨牌一样依次低头看屏并同步点头赞叹，头顶巨幅纯白画布始终空无一物。镜头：平视中景极平稳缓慢向右横移，展厅柔光稳定不变。音频：仅保留安静美术馆大厅的微弱空间回响、衣料轻擦与极轻电子滴声，严禁背景音乐、人声对白与旁白。约束：严格保持纯 2D 硬墨线平涂质感，严禁变为光滑 3D，空白画布上不要画出任何图案或文字，无变形手部、无内置字幕、无水印。`

3. **Kling 可灵 3.0（I2V 首帧模式）**
   > **Positive**：`Eye-level medium shot, slow smooth horizontal tracking right. From the starting frame, the couple glances blankly at the empty white canvas, then looks down simultaneously at their handheld glass tablets. A subtle warm terracotta glow pulses on the glass; their shoulders relax and they nod in eerie unison with identical polite smiles while background visitors mirror the exact same nod down the hall. Strictly preserve the 2D flat graphic-novel ink outlines and matte paper texture from the image. Quiet museum ambience and one soft chime only; no music, no speech.`
   > **Negative**：`photorealistic 3D, glossy shading, painted artwork appearing on blank canvas, extra fingers, morphing faces, flickering ink lines, subtitles, watermark, background music`

4. **Runway Gen-4.5（Reference Image + 单镜摄影表）**
   > `Continuous single shot. Eye-level medium shot, slow steady lateral tracking right with locked horizon. Starting from the reference frame, the couple looks down together at their glass screens as a soft terracotta pulse glows across the glass, then both nod simultaneously with matching polite smiles while distant gallery patrons repeat the synchronized nod beneath empty white canvases. Diffused gallery skylight stays completely constant. Strictly preserve 2D bold black ink outlines and flat matte paper grain, zero 3D drift, no text overlays, no music.`

5. **Wan 万相 2.6（I2V 短句直给）**
   > **Positive**：`Minimalist European 2D graphic-novel animation, bold black ink lines, flat matte paper texture, warm grey and terracotta palette. Slow smooth pan right across a quiet art gallery. The couple lowers their heads to glowing glass tablets. Both nod together with identical polite smiles. Other visitors in the background look down and nod in unison. The large framed canvas stays completely blank white. Clean stable 2D animation.`
   > **Negative**：`static frozen frame, 3D CGI, glossy realistic shading, paintings appearing on white canvas, deformed hands, flickering outlines, text, subtitles, watermark`
