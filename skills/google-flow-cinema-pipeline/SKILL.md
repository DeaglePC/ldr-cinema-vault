---
name: google-flow-cinema-pipeline
description: End-to-end v2.0 8–10 minute AI animated/sci-fi featurette production pipeline using Antigravity/Codex character sheets, VoxCPM2 MLX 4-bit multi-character voice design & reference cloning (48kHz on Apple Silicon), Google Flow native Characters + Omni 1.2 Flash (anti-throttle + auto tab-recycling resumable batch), Google Flow Music 5-Act pure-instrumental scoring, Apple Silicon GPU Anime4K CNN 1080p neural super-resolution, auto-fit native 1920x1080 macOS Swift CoreGraphics bilingual cards/subtitles, and Python cosine auto-ducking -16 LUFS cinema mastering. Use whenever the user asks to produce a complete multi-minute AI short film (3–12 min) with cross-shot character consistency, multi-character voice acting, bespoke cinema soundtrack, bilingual subtitles, and 1080p super-resolution.
---

# Google Flow Cinema Pipeline v2.0（完整长短片端到端制片管线）

一套经过 **《RED HORIZON / 红土梦航》（9m18s · 44 镜 · 单人旁白）** 与 **《FIVE STARS / 五星好评》（8m26s · 40 镜 · 6 角色 VoxCPM2 英文配音 · 中英双语字幕 · 5 幕原声）** 双片全链路实跑验证的工业级 AI 电影制片技能。

---

## 0. 环境、存储与工具路由

| 组件 | 用途 | 关键约定与避坑铁律 |
| --- | --- | --- |
| **外置盘大文件路由** | 模型缓存、虚拟环境、1080p 中间缓存与母带 | 16 GB 内存 / 256 GB 内置盘 Mac 优先将项目与 `HF_HOME` / `MODELSCOPE_CACHE` 放到外置 SSD（如 `/Volumes/256`） |
| **生图与定妆（0 积分）** | 角色三视图、场景设定图 | 优先 Antigravity 内置 `image-generator`；遇偶发拒图或需备选时可用 Codex CLI，**不消耗 LibTV 积分** |
| **VoxCPM2 多角色配音** | 本地免费 48 kHz 英文/中英多角色配音 | **严禁在 16 GB Mac 上用原版 PyTorch MPS `float32`（会换页卡死）！**必须走 `mlx-audio` + ModelScope **`mlx-community/VoxCPM2-4bit`**（仅占 ~2.3 GB 内存，单句 4–9s） |
| **Google Flow（`ego-browser`）** | 原生角色锁定 + `Omni 1.2 Flash` 批产（720p · 12s） | 必须用 Ultra 账号 `/u/2/`（`https://flow.google.com/u/2/`）；强制 2 并发 + 10s 间距 + 18s 冷却 + **每 3 组自动回收标签页防 Chromium 假死** |
| **Google Flow Music（`ego-browser`）** | 5 幕定制纯器乐交响/爵士原声 | `https://www.flowmusic.app/` 开启 `Instrumental`；禁止提作曲家/电影名；同名双版用 `data-dl-target` 精准锁定首条下载 |
| **本机超分（2D / 风格化 3D）** | Apple Silicon GPU 实时 1080p 超分（~4s/镜） | `mpv --vf=gpu=w=1920:h=1080` + Anime4K v4.0.1 CNN GLSL + `h264_videotoolbox`（实测 2D 清线与风格化 PBR 3D 均极锐利） |
| **写实超分备选** | 超写实皮肤/微纹理扩散超分 | 路由至自有 RTX 5080（16GB）跑 `Real-ESRGAN x2plus` / `SeedVR2` |
| **字幕与卡片渲染** | 原生 `1920×1080` 自适应防溢出中英双语卡片与字幕 | 零 Python 依赖：本技能 `scripts/render_cards.swift`（自动缩字与折行，彻底杜绝长英文溢出画面） |
| **混音母带** | 5 幕原声跨幕淡变 + Python 余弦平滑避让 + `-16 LUFS` | 本技能 `scripts/build_master_1080p.py`（彻底解决 FFmpeg 嵌套 `if()` 超过 50 句报错 234 的坑） |

---

## 1. Phase 1 · 5 幕结构化分镜与多角色剧本清单（`shots_manifest.json`）

1. **体量规划**：8–10 分钟标准短片 = **40–44 条 12 秒镜头** + 片头卡（5s）+ 5 张幕间卡（3.2s×5）+ 片尾卡（6.5s）。
2. **画风与纯拟音铁律（最关键！）**：
   - 将 `ldr-visual-styles` 选定的纯画风 DNA 写入 `style_prefix`，注入每镜 Prompt；
   - **当使用 VoxCPM2 独立配音时**，每镜 Google Flow Prompt 末尾必须写死：
     `Audio: pure crisp ambient foley, mechanical servos, and environmental acoustics only; strictly zero spoken dialogue, zero narration, zero human voices, zero singing.`
   - 让 Google Flow 专注输出电影级 48 kHz 环境拟音，100% 干净的人声对白全部由 VoxCPM2 接管，彻底消除 AI 视频口型穿帮与语种乱语。
3. **v2.0 `shots_manifest.json` 标准结构**：
   ```json
   {
     "title_en": "FIVE STARS",
     "title_cn": "五星好评",
     "eyebrow": "AN ORIGINAL AI SHORT FILM",
     "tagline": "...",
     "style_prefix": "...",
     "audio_suffix": "Audio: pure crisp ambient foley ... strictly zero spoken dialogue ...",
     "acts": [
       { "id": "ACT_I", "num": "ACT I", "en": "ORDER #0404", "cn": "第一幕 · 0404 号订单", "sub": "...", "palette": "ochre", "shots": [1, 7] }
     ],
     "voices": {
       "K04": {
         "name": "K-04",
         "cn_name": "K-04",
         "design_prompt": "A refined middle-aged British male museum curator, dry scholarly tone...",
         "seed_line": "Fascinating. Notice how the carbon-based primates sealed their beverages.",
         "eq_filter": "highpass=f=240,lowpass=f=5600,acompressor=threshold=-16dB:ratio=3:attack=5:release=60,aecho=0.8:0.88:12:0.14"
       }
     },
     "shots": [
       {
         "id": "S01",
         "act": "ACT_I",
         "ingredients": ["K04", "B99", "BobaShop"],
         "prompt": "...",
         "lines": [
           { "speaker": "K04", "start": 1.2, "style": "calm scholarly wonder", "en": "...", "cn": "..." }
         ]
       }
     ]
   }
   ```

---

## 2. Phase 2 · 角色定妆与 Google Flow 原生角色/素材锁定

1. **三视图/双视图定妆（0 积分）**：用 Antigravity `image-generator`（或 Codex）并行生成 3–4 位核心角色正侧面定妆照 + 2–3 张核心主场景宽幅概念图，所有图用 `read_file` 亲眼核验画风统一。
2. **注册为 Google Flow 原生资产**：
   - 在 `ego-browser` 打开 `https://flow.google.com/u/2/` 新建项目，设好 **`视频 · 素材(Ingredients) · 16:9 · Omni 1.2 Flash · 720p · 12 秒 · x1`**；
   - 切到 **`角色`** 页用真实 `page.click` 触发 FileChooser 上传角色图并命名（如 `K04` / `B99` / `R07`）；
   - 切到 **`所有媒体`** 通过 `添加媒体菜单 → 上传` 上传场景图（如 `loc_bobashop.jpg`、`loc_street.jpg`）；
   - **每镜绑定素材严格 `≤ 3` 项**，符合 Google Flow Ingredients 上限。

---

## 3. Phase 3 · VoxCPM2 多角色本地英文/双语配音（Apple M4 MLX 4-bit）

使用本技能脚本 `scripts/generate_voices_voxcpm.py`（自动走 ModelScope 拉取 `mlx-community/VoxCPM2-4bit`，100% 断点续跑）：

```bash
# 首次建环境（放外置盘防占内置 SSD）
uv venv --python 3.12 /Volumes/256/voxcpm-env
uv pip install --python /Volumes/256/voxcpm-env/bin/python mlx-audio modelscope soundfile scipy numpy

# 一键铸造全角色音色 + 合成全片台词 + 分角色 EQ + 试听审计带
/Volumes/256/voxcpm-env/bin/python skills/google-flow-cinema-pipeline/scripts/generate_voices_voxcpm.py \
  --root "<PROJECT>" \
  --cache-dir "/Volumes/256/hf_cache"
```

### 两阶段不串音机制
1. **Stage 1 · Voice Design（声线铸造）**：为每位角色用 `instruct=design_prompt` 生成一条固定基准锚点 `voices/cast_<SPEAKER>.wav`（固定随机种子）。
2. **Stage 2 · Reference Cloning + Emotion Instruct**：合成全片每句台词时，传入 `ref_audio=cast_<SPEAKER>.wav` 锁死音色，同时传入每句专属 `instruct=line["style"]` 驱动喜怒哀乐起伏。
3. **Stage 3 · 分角色声学 EQ + 听检**：按 `eq_filter` 赋予机器人/广播/全息/真人不同声学空间，并自动拼接 `audit/voxcpm_cast_audit.mp3`，**必须用 `read_file` 亲耳听完验收**。

---

## 4. Phase 4 · 防风控 + 防卡死 Google Flow 批产与双闸门 QC

1. **Gate 2 先导试拍（强制先跑 2–3 镜）**：先跑 2 个跨幕英雄镜，抽 2×2 静态图与音频片段用 `read_file` 双检确认角色锁定、画风不飘、无乱语，再开全量批产。
2. **防风控 + 防 Chromium 假死铁律**：使用本技能 `scripts/flow_video_batch.mjs`：
   - **严格 2 并发**、组内间隔 **10 秒**、组间冷却 **18 秒**；
   - **每镜前点击 `button[aria-label="清除提示"]`** 彻底清空上一镜残留素材与文案；
   - **通过 `input[placeholder="搜索资源"]` 搜索素材名添加**，避免生成几十条视频后角色图被顶出可视区；
   - **每 3 组（6 镜）自动开新标签页并关闭旧标签页**，根治 Chromium SPA 渲染器内存累积假死；
   - **以新增 `img[alt="生成的视频缩略图"]` 数量 + 无 `%` 进度判完成**，打开详情页比对 Prompt 子串精准映射镜号，直接 `curl` 下载 `<video src>` 签名 CDN 原片（1 秒/条，100% 断点续跑）。
3. **强制全片双项 QC**：
   - 将全部 40–44 镜各抽 1 帧拼成 `audit/qc_grid_40.jpg`，用 `read_file` 逐镜核验；
   - 将原生拟音分组拼成 `audit/foley_G1.mp3`、`foley_G2.mp3`，用 `read_file` 亲耳确认零乱语、零爆音。

---

## 5. Phase 5 · Google Flow Music 5 幕纯器乐定制原声

使用本技能升级版 `scripts/flow_music_batch.mjs`：
- **防拦截 Prompt 铁律**：绝对禁止写作曲家名字或电影名；只用调性 + BPM + 配器 + 声场 + `pure instrumental, no vocals`；
- **同名双版本下载修复**：Flow Music 每次会生成 2 个 take，脚本通过给首个匹配 `button[aria-label="More options for <Title>"]` 注入唯一 `data-dl-target="1"` 属性精准点击，配合 `waitForEvent("download")` + `~/Downloads` 双重兜底；
- **强制听检**：拼出 5 幕高潮试听 `audit/scores_5acts_audit.mp3`，用 `read_file` 亲耳确认纯器乐、情绪转折契合各幕。

---

## 6. Phase 6 · 1080p 神经超分（Apple M4 GPU ~4 秒/镜）

```bash
python3 skills/google-flow-cinema-pipeline/scripts/upscale_anime4k_1080p.py \
  --clips-dir "<PROJECT>/clips" \
  --out-dir "<PROJECT>/build/upscaled_1080p" \
  --shader-dir "/Volumes/256/anime4k_shaders"
```
- 实测对 2D 动画与 Blow Studio 风格化 PBR 3D 均极锐利无伪影，40 条 12s 镜不到 3 分钟完成。

---

## 7. Phase 7–8 · 自适应双语字幕 + Python 余弦自动避让母带合成

```bash
# 方式 A：先合 1080p 画面 + VoxCPM2 对白 + 双语字幕（可与 Flow Music 并行）
python3 skills/google-flow-cinema-pipeline/scripts/build_master_1080p.py \
  --root "<PROJECT>" --picture-only

# 方式 B：配乐就绪后 30 秒极速混音出终版母带
python3 skills/google-flow-cinema-pipeline/scripts/build_master_1080p.py \
  --root "<PROJECT>" --mix-only --output "<PROJECT>/FINAL_1080p_Bilingual_Master.mp4"
```

### v2.0 混音与排版硬核升级
- **自适应双语字幕（`scripts/render_cards.swift`）**：单行超宽先智能微缩字号（中 35→27pt、英 24→19pt），仍超宽则居中折行，**确保全片最长的英文台词也绝不裁切溢出**；
- **逐句精准对时 + `atempo` 防截词**：每镜多句对话自动错峰排布；若单镜台词总长逼近 12s，自动施加 `≤1.18×` 保音高微加速，零切词；
- **Python 采样级余弦平滑自动避让**：直接对 5 幕交叉淡变后的 48kHz 立体声 WAV 施加余弦包络（对白窗口配乐平滑压至 28%），彻底绕开 FFmpeg 嵌套 `if()` 超过 50 层的深度限制；
- **广电母带封装**：`noise=alls=2` 轻电影颗粒 + `loudnorm=I=-16:TP=-1.5:LRA=11` + `AAC 256kbps 48kHz Stereo` + `H.264 High ~11.5 Mbps 24fps` + `-movflags +faststart`。

### 交付前 4 项强制终检（缺一不可）
1. `ffprobe` 校验 `1920×1080`、`24fps`、`48kHz Stereo`、时长与码率；
2. 抽取片头卡 + 3 处含双语字幕的关键 1080p 帧，用 `read_file` 目检零溢出、零错字；
3. 从终版成片抽取多幕对白＋配乐避让试听段，用 `read_file` 亲耳听检清晰度与混音平衡；
4. 归档成品路径与 5 幕原声清单。

---

## 配套脚本清单（全量 v2.0 通用化）
- [scripts/generate_voices_voxcpm.py](scripts/generate_voices_voxcpm.py) — VoxCPM2-4bit MLX 多角色声线铸造、可控克隆、分角色 EQ 与听检带
- [scripts/flow_video_batch.mjs](scripts/flow_video_batch.mjs) — Google Flow 防风控 + 自动回收标签页 + 断点续跑批量生视频与 CDN 下载
- [scripts/flow_music_batch.mjs](scripts/flow_music_batch.mjs) — Google Flow Music 5 幕纯器乐批产与同名双版精准下载
- [scripts/upscale_anime4k_1080p.py](scripts/upscale_anime4k_1080p.py) — Apple Silicon GPU `mpv` + Anime4K CNN 批量 1080p 超分
- [scripts/render_cards.swift](scripts/render_cards.swift) — 原生 `1920×1080` 自适应防溢出中英双语卡片与字幕渲染器
- [scripts/build_master_1080p.py](scripts/build_master_1080p.py) — 1080p 双语合成、VoxCPM2 逐句对白叠加、Python 余弦自动避让与 `-16 LUFS` 母带管线
