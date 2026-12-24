---
name: google-flow-cinema-pipeline
description: End-to-end v3.0 AI featurette production pipeline calibrated against 6 original Love, Death & Robots 1080p episodes: unified 24fps integer-frame + 48kHz PCM single-encode mastering (zero audio drift), variable-length timeline.edl.json with J/L-Cuts and explicit no_score silence windows, STFT 1.8–4.5 kHz speech-clarity ducking, content-addressed VoxCPM2 MLX 4-bit multi-character dubbing, cross-shot SHA-256 deduplicated Google Flow batching, multi-profile frame-preserving 1080p upscaling, clean-stroke Swift subtitles + external SRTs, and an automated 10-case regression suite.
---

# Google Flow Cinema Pipeline v3.0（原片实测校准 · 帧级同步工业版）

基于本机 NAS **6 集 1080p《爱、死亡和机器人》原片**与 8 分 26 秒实拍片《五星好评》的深度法医级审片重构而成，根治了 v2.0 时代的五大隐形工程事故（逐段 AAC 拼接 1.31 秒音画漂移、跨镜错片重片、288→287 掉帧、192 kHz 预处理采样率漂移、6 帧双字幕重合与全片音乐压死动态）。

---

## 0. v3.0 核心架构铁律（与 v2.0 的本质区别）

1. **统一时钟与单次编码（根治 1.31 秒音画漂移）**：
   - 全片锁定 **24 fps 整数帧** 与 **48 kHz 浮点 PCM**（`1 帧 = 2,000 采样` 精确对齐）；
   - **严禁逐段编码 AAC 再 `concat -c copy`！** 画面走纯视频帧裁切拼接（`-an`），音频全部在 48 kHz PCM 下混成独立分轨（`DX` / `AMB_Foley` / `MX` / `ME` / `Master`），末端只执行**一次两遍 EBU R128 `loudnorm` + 单次 AAC 编码**。
2. **12 秒是素材上限，不是成片镜长（`timeline.edl.json`）**：
   - 支持可变镜长裁切 `[src_in_f, src_out_f)`、全局时间轴对白（允许跨切口 J-Cut / L-Cut）、显式 `no_score_windows_f`（30%–45% 真实无乐留白，在 `stems/MX.wav` 可独听验真）。
   - 素材预算按“有效可用秒数 × 80% 验收率”估算，不再按“40×12=480 秒”硬拼凑。
3. **身份唯一归属 + 跨镜 SHA-256 防重片（根治 S04==S15 错片）**：
   - 废弃“只剩 1 条就猜”和 55 字前缀认领；必须全 Prompt 精确匹配 + 下载至 `.part` + `ffprobe` 完整解码 + 与现有 `clips/*.mp4` 逐一比对 SHA-256，任何碰撞或未匹配文件立即隔离至 `clips/_quarantine/` 并返回非零退出码。
4. **剧情屏幕/数字严禁依赖生成模型直出**：
   - 决定因果的订单号、时间、评分星级必须拍空白屏，在后期平面跟踪 + 2× 矢量重绘合成，终态保持 `24–36 帧` 清晰可读。
5. **三态干净交付（Clean + SRT + Optional Clean-Stroke Burned）**：
   - 默认交付**无字幕干净 1080p 母版**（`MASTER_1080p_Clean.mp4`）+ 同步外挂 `subtitles_en.srt` / `subtitles_cn.srt` / `subtitles_bilingual.srt`；按需烧录时默认使用**无大灰条细描边电影字幕**，并强制帧级互斥（`min_gap >= 2 帧`，零重合）。

---

## 1. 环境与存储路由

| 组件 | 推荐配置与避坑铁律 |
| :--- | :--- |
| **外置盘缓存** | 16 GB / 256 GB Mac 务必将项目、`HF_HOME`、`MODELSCOPE_CACHE` 与 `voxcpm-env` 放在外置 SSD（如 `/Volumes/256`） |
| **生图与定妆（0 积分）** | 优先 Antigravity 内置 `image-generator`，备选 Codex CLI；绝不把含烧录字幕的参考帧作图像锚点 |
| **VoxCPM2 多角色配音** | Apple Silicon 必须用 `mlx-audio` + ModelScope `mlx-community/VoxCPM2-4bit`（~2.3 GB 内存，单句 4–9s），严禁 16 GB 机器跑 PyTorch MPS `float32` |
| **Google Flow 批产** | Ultra `/u/2/`；每项目独立 `--job` 与独立 TaskSpace；严格 2 并发 / 10s 间距 / 18s 冷却 / 每 3 组回收自建标签页；修正版进度正则 `/(?:^|[^\d])(100|[1-9]?\d)\s*[%％](?!\d)/gu` |
| **Google Flow Music** | 独立 `--job` 与 TaskSpace；开启并回读验证 `Instrumental`；严禁从 `~/Downloads` 猜文件，强制 `waitForEvent("download").saveAs(.part)` + `ffprobe` 校验后原子落盘 |
| **1080p 超分路由** | 按材质选 `--profile`：`lanczos`（PBR 3D/黏土/写实，零振铃）、`anime4k_light`（轻度风格化 2.5D/3D）、`anime4k_full`（2D 墨线/清线）；强制验证 `nb_read_frames == src_frames`（零掉帧）与显式 BT.709 标签 |

---

## 2. 八阶段端到端标准工作流

### Phase 1 · 剧本清单、四张台账与静音 Animatic（Gate 1）
- 配合 `ldr-director-playbook` 写出含 `visible_change / audible_change / decision / line_function` 的 5 幕清单 `shots_manifest.json`（及可选自定义 `timeline.edl.json`）；
- 补齐平面图轴线表、角色锚点表、关键物件状态表、剧情屏幕状态表；
- 当使用 VoxCPM2 配音时，每条 Flow Prompt 末尾写死纯拟音声明（仍须在 QC 阶段亲耳复验音频）。

### Phase 2 · 定妆照与连续 3 镜 Look-Dev 压测（Gate 2）
- 生成角色与场景参考图并注册至 Google Flow 原生 `角色` 与上传媒体（每镜绑定素材 `≤ 3` 项；三人同场优先拆“双人+场景”主镜与同轴反打，防止主场景被踢出）；
- 先跑连续 3 镜（广角建立 → 反向近景 → 动作回接 + 换光）及 60 秒快节奏样板，实测有效可用秒数与节奏后再批产。

### Phase 3 · VoxCPM2 内容寻址多角色配音
```bash
/Volumes/256/voxcpm-env/bin/python skills/google-flow-cinema-pipeline/scripts/generate_voices_voxcpm.py \
  --root "<PROJECT>" --cache-dir "/Volumes/256/hf_cache"
```
- **内容寻址缓存**：任何台词改字、情绪或 EQ 调整都会触发精准重算，绝不复用旧 WAV；
- **保留表演动态**：分离 48 kHz 单声道干声（`voices/dry/`）与分角色 EQ（`voices/proc/`），废弃每句强行归一 −16 LUFS（让耳语与呐喊保持真实落差）；
- 每句强制校验非空、无 NaN、非静音（> −55 dBFS）、时长 ≥ 0.25s；生成全角色＋风险句试听带 `audit/voxcpm_cast_audit.mp3` 必须亲耳验收。

### Phase 4 · 防风控身份校验 Google Flow 批产与双项 QC（Gate 3）
```bash
# 先写入项目专属 /tmp/flow_video_<proj>.json，再执行：
ego-browser nodejs skills/google-flow-cinema-pipeline/scripts/flow_video_batch.mjs --job /tmp/flow_video_<proj>.json
```
- 全量完成后检查 `clips/batch_report.json` 确认 `quarantined == 0 && failed == 0`，再做全片帧总览目检与原生拟音听检。

### Phase 5 · Google Flow Music 5 幕纯器乐原声
```bash
ego-browser nodejs skills/google-flow-cinema-pipeline/scripts/flow_music_batch.mjs --job /tmp/flow_music_<proj>.json
```
- 提示词严禁出现作曲家或片名；检查 `scores/scores_verified.json` 并亲耳听检 5 幕试听带。

### Phase 6 · 帧数无损 1080p 升频与色彩标定
```bash
python3 skills/google-flow-cinema-pipeline/scripts/upscale_anime4k_1080p.py \
  --clips-dir "<PROJECT>/clips" \
  --out-dir "<PROJECT>/build/upscaled_1080p" \
  --profile lanczos   # 2D 清线/墨线改为 anime4k_full
```
- 自动验证每条输出分辨率 `1920×1080`、显式 BT.709 标签、且解码帧数与源片**逐帧相等（零掉帧）**。

### Phase 7–8 · 帧级 PCM 混音、分轨导出与三态交付（Gate 4）
```bash
python3 skills/google-flow-cinema-pipeline/scripts/build_master_1080p.py \
  --root "<PROJECT>" \
  --export-no-score \
  --burn-subs --sub-style clean
```
- **导出清单**：
  - `MASTER_1080p_Clean.mp4`（无字幕干净母版，单次两遍 `loudnorm` + 单次 AAC）
  - `NO_SCORE_RoughMix_1080p.mp4`（无配乐粗混，先验环境连续与拟音）
  - `MASTER_1080p_Burned.mp4`（无大灰条细描边双语烧录版，帧级互斥零重合）
  - `subtitles_en.srt` / `subtitles_cn.srt` / `subtitles_bilingual.srt`
  - `stems/DX.wav`、`AMB_Foley.wav`、`MX.wav`、`ME.wav`、`MASTER_pre_loudnorm.wav`（全 48 kHz 立体声 PCM）
- **硬闸门**：
  - 台词超长需要 `atempo > 1.08×` 时直接报错中止（绝不悄悄截断）；
  - 依赖指纹不匹配时 `--mix-only` 直接拒绝复用过期粗剪；
  - 缺失 `lines_meta.json` 必须显式传 `--no-voices` 才放行。

---

## 3. 自动化 10 项回归测试套件（改脚本必跑）

```bash
python3 skills/google-flow-cinema-pipeline/scripts/test_pipeline_v3.py
```
覆盖审片报告全部 10 类高危故障：进度正则（`24%` / `100%` / 全角 `％`）、跨镜 SHA-256 重片隔离、两条 8 秒台词挤入 12 秒硬溢出拦截、320ms 接话字幕帧级防重合、288 帧无损保留、48 kHz `prep_act_score` 采样率防 192 kHz 漂移、STFT 清晰度避让与 `no_score` 真实归零、VoxCPM2 改字缓存失效、过期 `--mix-only` 拒绝、以及 Swift 干净描边字幕渲染与超长 3 行溢出拦截。

---

## 配套脚本清单（全量 v3.0）
- [scripts/generate_voices_voxcpm.py](scripts/generate_voices_voxcpm.py) — VoxCPM2-4bit MLX 内容寻址多角色配音、干湿分离与波形 QC
- [scripts/flow_video_batch.mjs](scripts/flow_video_batch.mjs) — Google Flow 防风控、全 Prompt 严格归属与 SHA-256 防重片批产
- [scripts/flow_music_batch.mjs](scripts/flow_music_batch.mjs) — Google Flow Music 独立 TaskSpace 纯下载事件校验批产
- [scripts/upscale_anime4k_1080p.py](scripts/upscale_anime4k_1080p.py) — 多档位（`lanczos` / `anime4k_light` / `anime4k_full`）零掉帧 BT.709 1080p 升频
- [scripts/render_cards.swift](scripts/render_cards.swift) — 干净电影描边 / 无障碍双模式 Swift 1080p 字幕与溢出拦截器
- [scripts/build_master_1080p.py](scripts/build_master_1080p.py) — 24fps 整数帧 + 48kHz PCM 单次母带、STFT 清晰度避让、分轨与三态交付引擎
- [scripts/test_pipeline_v3.py](scripts/test_pipeline_v3.py) — 10 项自动化回归测试套件
