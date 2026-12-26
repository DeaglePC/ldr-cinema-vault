---
name: google-flow-cinema-pipeline
description: End-to-end v4.0 multi-model AI featurette production pipeline (upgraded from 6 original LDR episodes + 8-minute The Quiet Handshake v5.0 full-dynamic production): mandatory 0-credit Voiced Animatic gate before spending video credits, storyboard first-frame anchoring (5.56%–6.90% retry rate), Top 6 flagship video model adapters (Google Flow/Veo, Seedance 2.6/2.5, MiniMax H3/H3 Max, Sand.ai MAGI-2 with 25->24fps conform, Kling 4.5/4.0/O3, Wan 3.0/2.7/2.6), updated Flow /video & main-grid download guards, auto-fallback zero-drop 1080p upscaling, unified 24fps/48kHz PCM single-encode mastering, STFT speech-clarity ducking + 30%–45% zero-sample no_score silence, 4-state delivery (including <=45MB preview MP4), and a 12-case automated regression suite.
---

# AI Cinema Production Pipeline v4.0（多模型首帧锚定 · 0 点数 Animatic 先行 · 帧级同步工业版）

在 v3.0（6 集 NAS 1080p《爱、死亡和机器人》原片法医级校准）的帧级同步底座之上，融合 8 分钟全动态原创动画短片《静默握手》v4.0 → v5.0 的全部实战突破升级而成：**先 0 积分有声预演锁剧情 → 再故事板首帧锚定低返工率出片 → 统一接入 Top 5 主流视频引擎 → 24fps / 48kHz PCM 零漂移四态交付**。

---

## 0. v4.0 核心架构铁律（较 v3.0 的 5 项决定性升级）

1. **0 点数有声动态分镜前置闸门（Voiced Animatic Gate，严禁跳过！）**：
   - 在消耗 **1 点付费视频额度** 之前，必须先用 0 积分出齐 **16–20 张 16:9 4K 故事板 + 全片 VoxCPM2 英文原速配音 + 干净双语字幕 + 48kHz 粗混预览（`<50MB`）**；
   - 经用户亲眼审看确认“剧情 100% 看懂、节奏与反转过关”后，才允许进入视频引擎批量拍摄。
2. **故事板直做首帧视觉锚（First-Frame Anchoring）**：
   - 将批准后的 16:9 故事板面板直接作为视频引擎首帧锚点，实战证明可将创意返工率从 `11.11%` 压降至 **`5.56%–6.90%`**，且构图、角色比例与品牌色盘几乎零漂移。
3. **Top 6 主流旗舰视频模型统一接入层（模型无关后期管线）**：
   - 无论视频素材由 **Google Flow / Veo 3.1（Omni 1.2 Flash）**、**ByteDance Seedance 2.6/2.5**、**MiniMax H3 / H3 Max（海螺 3）**、**Sand.ai MAGI-2（`magi-2`，原生 25fps 入管线前先转 CFR 24fps）**、**Kling 可灵 4.5/4.0/O3** 还是 **Wan 万相 3.0/2.7/2.6（云端或本机 RTX 5080 本地开源）** 产出，只要按 `ldr-visual-styles/references/top5-video-models.md` 抑制自带 BGM 并落盘至 `clips/<SHOT_ID>.mp4`，Phase 6–8 的升频、EDL 剪辑、STFT 混音、双语字幕与母带验收全流程 **100% 原样复用**！
4. **新版 Google Flow UI 铁律 + 升频掉帧自动回退**：
   - 新版 Flow 默认进入 Agent Chat，批产直出需输入 `/` 选 `/video` 或 `/animate`；下载必须点主画廊 **`视频` 筛选**（`button[aria-label="视频"]`）且只点击主区域大缩略图（`x > 320 && w >= 120`）进 `/edit/<id>` 拉取 `https://flow-content.google/video/...`，严禁点左侧聊天栏小图（防 `/chat/` `/asb/` 401）；
   - `upscale_anime4k_1080p.py v4.0` 默认开启 **`--fallback-lanczos`**：当 `mpv` `anime4k_full` / `anime4k_light` 偶发掉 1 帧（如 `264→263`）时，自动无缝回退至精确帧保留的 `lanczos` BT.709 升频并复核 `nb_read_frames == src_frames`（零掉帧）。
5. **统一时钟单次编码 + 四态完整交付**：
   - 沿用 v3.0 铁律：**24 fps 整数帧 + 48 kHz 浮点 PCM**、变长 `timeline.edl.json`（J/L-Cut + `30%–45%` 全零 `no_score` 窗）、空白屏平面跟踪合成、跨镜 SHA-256 防重片；
   - 交付标配升级为 **四态**：① `Clean Master`（无字幕 1080p）② `Bilingual Master`（无灰条细描边烧录 1080p）③ `NO_SCORE RoughMix`（无乐粗混 1080p）④ **`Preview_Under50MB.mp4`（720p24 高 SSIM `<= 45 MB` 快速审片预览）** + 3 套外挂 SRT + 6 条 48kHz 分轨。

---

## 1. 环境、生图双通道与多模型存储路由

| 组件 | v4.0 推荐配置与避坑铁律 |
| :--- | :--- |
| **外置盘缓存** | 16 GB / 256 GB Mac 务必将项目、`HF_HOME`、`MODELSCOPE_CACHE` 与 `voxcpm-env` 放在外置 SSD（如 `/Volumes/256`） |
| **0 积分生图双通道** | **默认首选** Antigravity 内置 `image-generator`（单并发，防 503）；若连续触发 HTTP 503，自动切换本地 **Codex CLI**（`baoyu-image-gen --provider codex-cli --ar 16:9`，多槽位独立 `BAOYU_CODEX_IMAGEGEN_CACHE_DIR=/tmp/codex-slotN` 并发）。绝不使用 LibTV 积分生常规概念图，绝不用含烧录字幕的参考帧作锚点 |
| **VoxCPM2 多角色配音** | Apple Silicon 必须用 `mlx-audio` + ModelScope `mlx-community/VoxCPM2-4bit`（~2.3 GB 内存，原速 `1.0000×`），严禁 16 GB 机器跑 PyTorch MPS `float32` |
| **Top 6 视频生成层** | 按 `ldr-visual-styles/references/top5-video-models.md` 选型与翻译 Prompt；Google Flow Ultra 走 `/u/2/`（2 并发 / 10s 间隔 / 18s 冷却 / `await task.newPage()` 避开 `p1` 限制）；Seedance 2.6 / MiniMax H3 / MAGI-2（`magi-2`，注意 25→24fps 转制） / Kling 4.5 / Wan 3.0 可经 LibTV MCP 或对应平台生成；Wan 2.2 / LTX-2.5 可走本机 RTX 5080 本地零积分铺量 |
| **Google Flow Music** | 独立 `--job` 与 TaskSpace；开启并回读验证 `Instrumental`；提示词严禁作曲家或片名；强制 `waitForEvent("download").saveAs(.part)` + `ffprobe` 原子落盘 |
| **1080p 超分路由（v4.0）** | `lanczos`（PBR 3D/黏土/写实）、`anime4k_light`（2.5D）、`anime4k_full`（2D 清线/墨线）——v4.0 默认开启掉帧自动回退 `lanczos`，强制 `nb_read_frames == src_frames` + 显式 BT.709 标签 |

---

## 2. 九阶段端到端标准工作流（v4.0）

### Phase 1 · 剧本动机审定、四张台账与角色三视图（0 积分）
- 配合 `ldr-director-playbook v4.0` 写出含反派核心动机、清晰对白基线（非纯感官片约 `55–80` 词/分）与 `visible_change / audible_change / decision / line_function` 的分镜清单 `shots_manifest.json`；
- 锁定角色品牌色盘（十六进制色值与专属特征）并生成全部角色白底三视图；
- 补齐场景平面图、角色锚点表、物件台账、剧情空白屏台账。

### Phase 1.5 · 0 点数有声动态分镜预演（Voiced Animatic · Gate 1 硬闸门）
- 用 0 积分生图双通道生成全片 **16–20 张 16:9 4K 关键故事板画板**（若为老片扩拍如 4m→8m，直接复用已有动态镜头，只为新增戏份画故事板构成 **Hybrid Animatic**）；
- 先跑 Phase 3 生成全部 VoxCPM2 原速英文配音，配上干净双语字幕与粗剪节奏，导出 **`*_Animatic_Preview_Under50MB.mp4`** 与全套画板拼图给用户审看；
- **未获用户明确批准“剧情完全看懂且过关”，严禁启动 Phase 4 付费视频生成！**

### Phase 2 · 故事板首帧锚定 3 镜 Look-Dev 压测（Gate 2）
- 选定目标视频引擎（Google Flow / Seedance 2.6 / MiniMax H3 / MAGI-2 / Kling 4.5 / Wan 3.0），将批准后的 3 张连续故事板直接作首帧锚点跑压测（含换光与人物交互），核验风格无 3D 退化、音频无自带 BGM、返工率可控后再批产。

### Phase 3 · VoxCPM2 内容寻址多角色配音
```bash
/Volumes/256/voxcpm-env/bin/python skills/google-flow-cinema-pipeline/scripts/generate_voices_voxcpm.py \
  --root "<PROJECT>" --cache-dir "/Volumes/256/hf_cache"
```
- 内容寻址缓存（改字必重算、改 EQ 复用干声）；干湿分离保留低语与呐喊动态反差；必须亲耳验收 `audit/voxcpm_cast_audit.mp3`。

### Phase 4 · Top 6 视频引擎批产、防风控与双项 QC（Gate 3）
- **路线 1 · Google Flow 批产（`/video` 首帧锚定或 `Ingredients`）**：
  ```bash
  # 先写入项目专属 /tmp/flow_video_<proj>.json（支持 mode: "first_frame" | "ingredients"），再执行：
  ego-browser nodejs skills/google-flow-cinema-pipeline/scripts/flow_video_batch.mjs --job /tmp/flow_video_<proj>.json
  ```
- **路线 2 · Seedance 2.6 / MiniMax H3 / MAGI-2 / Kling 4.5 / Wan 3.0（或混合路由）**：
  - 按 `ldr-visual-styles/references/top5-video-models.md` 将每镜故事板锚点与 Prompt 翻译为对应模型语法（如 LibTV MCP `generate_video` / 即梦 / MiniMax / Sand.ai MAGI-2 / Kling / ComfyUI 本地），下载并统一命名保存至 `<PROJECT>/clips/<SHOT_ID>.mp4`（MAGI-2 等 25fps 素材入轨前统一转制 CFR 24fps）；
  - 统一执行 `ffprobe` 解码完整性 + 跨镜 SHA-256 去重检查 + 全镜接触表目检 + 原生音轨听检（若模型自带残留 BGM 必须剥离或返工）。

### Phase 5 · Google Flow Music 5 幕纯器乐原声
```bash
ego-browser nodejs skills/google-flow-cinema-pipeline/scripts/flow_music_batch.mjs --job /tmp/flow_music_<proj>.json
```
- 提示词严禁出现作曲家或片名；开启并验证 `Instrumental`；亲耳听检 5 幕试听带。

### Phase 6 · 帧数无损 1080p 升频与自动回退（v4.0）
```bash
python3 skills/google-flow-cinema-pipeline/scripts/upscale_anime4k_1080p.py \
  --clips-dir "<PROJECT>/clips" \
  --out-dir "<PROJECT>/build/upscaled_1080p" \
  --profile anime4k_full   # 默认开启掉帧自动回退 lanczos，零掉帧 BT.709
```
- 自动验证 `1920×1080`、显式 BT.709 标签、且 `nb_read_frames == src_frames`；若 `mpv` 在单条镜头上偶发掉 1 帧，自动无缝回退 `lanczos` 重编并二次复核。

### Phase 7–8 · 帧级 PCM 混音、四态交付与预览封装（Gate 4）
```bash
python3 skills/google-flow-cinema-pipeline/scripts/build_master_1080p.py \
  --root "<PROJECT>" \
  --export-no-score \
  --burn-subs --sub-style clean
```
- **标配四态交付清单**：
  1. `MASTER_1080p_Clean.mp4`（无字幕干净 1080p24 母版）
  2. `MASTER_1080p_Burned.mp4`（无灰条细描边双语烧录 1080p24 母版，字幕 `min_gap >= 2 帧`）
  3. `NO_SCORE_RoughMix_1080p.mp4`（无配乐粗混 1080p24，先验空间与拟音连续）
  4. `Preview_Under50MB.mp4`（720p24 高 SSIM `<= 45 MB` 快速审片预览版，适配 Orca 事项 50 MB 附件上限）
  - 配套：`subtitles/{en,zh,bilingual}.srt`、`stems/{DX,AMB_Foley,MX,ME,MASTER_pre_loudnorm}.wav`、`timeline.edl.json`、`review.html`、`SHA256SUMS.txt`。
- **快速生成 `<50MB` 高 SSIM 预览版命令参考**：
  ```bash
  # 按目标码率（如 8 分钟片 ~600kbps 视频 + 128kbps 音频 ≈ 44 MB）两遍/CRF 封装 faststart
  ffmpeg -y -i MASTER_1080p_Burned.mp4 -vf "scale=1280:720:flags=lanczos" \
    -c:v libx264 -preset slow -b:v 620k -maxrate 900k -bufsize 1800k -pix_fmt yuv420p \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -c:a aac -b:a 128k -ar 48000 -movflags +faststart Preview_Under50MB.mp4
  ```

---

## 3. 自动化 12 项回归测试套件（改脚本必跑）

```bash
python3 skills/google-flow-cinema-pipeline/scripts/test_pipeline_v4.py
```
覆盖全部 12 类高危故障：进度正则（`24%` / `100%` / 全角 `％`）、跨镜 SHA-256 重片隔离、台词 `>1.08×` 硬溢出拦截、字幕帧级 `≥2 帧` 防重合、288 帧无损升频、48 kHz `prep_act_score` 防 192 kHz 漂移、STFT 清晰度避让与 `no_score` 全零校验、VoxCPM2 改字缓存失效、过期 `--mix-only` 拒绝、Swift 细描边渲染与 `>2 行` 溢出拦截、**v4.0 主画廊视频缩略图几何过滤（屏蔽左侧 `/chat/` 401 误点）**、以及 **v4.0 `mpv` 掉帧自动回退 `lanczos` 零掉帧验证**。

---

## 配套脚本清单（全量 v4.0）
- [scripts/generate_voices_voxcpm.py](scripts/generate_voices_voxcpm.py) — VoxCPM2-4bit MLX 内容寻址多角色配音、干湿分离与波形 QC
- [scripts/flow_video_batch.mjs](scripts/flow_video_batch.mjs) — Google Flow v4.0（`/video` 模式、主画廊 `视频` 过滤防 `/chat/` 401、全 Prompt 严格归属与 SHA-256 防重片）
- [scripts/flow_music_batch.mjs](scripts/flow_music_batch.mjs) — Google Flow Music 独立 TaskSpace 纯下载事件校验批产
- [scripts/upscale_anime4k_1080p.py](scripts/upscale_anime4k_1080p.py) — v4.0 多档位 1080p 升频（含 `mpv` 掉帧自动回退 `lanczos` 零掉帧守卫与 BT.709 标定）
- [scripts/render_cards.swift](scripts/render_cards.swift) — 干净电影描边 / 无障碍双模式 Swift 1080p 字幕与溢出拦截器
- [scripts/build_master_1080p.py](scripts/build_master_1080p.py) — 24fps 整数帧 + 48kHz PCM 单次母带、STFT 清晰度避让、分轨与交付引擎
- [scripts/test_pipeline_v4.py](scripts/test_pipeline_v4.py) — 12 项自动化回归测试套件
