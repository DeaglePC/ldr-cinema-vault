# LDR Cinema Vault

[潮汐放映厅 · The Tide Theatre](https://deaglepc.github.io/ldr-cinema-vault/)

这个仓库包含一个支持 22 种语言的静态制片官网和三套 Agent Skill。
- **14 套完全解耦的纯美术画风公式（01–14 · v4.0）**：锁定造型比例、笔触线条、材质着色器与光学质感，解耦场景、分场光源与视频引擎；配套 **Top 6 主流旗舰视频模型提示词与混编手册**（Google Veo 3.1 / Flow `Omni 1.2 Flash` · ByteDance Seedance 2.6/2.5 · MiniMax H3 / H3 Max · Sand.ai MAGI-2 · Kling 可灵 4.5/4.0/O3 · Wan 万相 3.0/2.7/2.6 含 RTX 5080 本地开源路线，附 Runway Gen-4.5 / Sora 2 / Vidu Q4）。
- **作品放映厅** 提供 14 条八秒画风样片、10 条运镜与灯光演示、6 条剪辑转场、6 条绘制过程和 6 个《五星好评》预告片教学片段。14 种画风合辑、预告和有声预演单独播放。每条作品可以复制英文镜头示例，画风详情还保留原词和双槽模板。
- **3D 制片厂** 按前期、片场、声音和后期分为四区十六间。设备实验、技能原文、导演手册和制片管线可以交叉查看。缺少 WebGL 2 时使用静态图，保留互动控件。
- **完整 3 套可插拔 Agent Skills（全量 v4.0 · 12/12 自动化回归测试通过）**：
  - `ldr-visual-styles v4.0`（01–14 纯画风 + 品牌色盘锁定 + 故事板首帧锚定 + `references/top5-video-models.md`）
  - `ldr-director-playbook v4.0`（6 集原片实测基准 + 反派动机硬检 + 反过度极简护栏 + 0 点数有声 Animatic 闸门 + Top 5 多模型 S/A/B 路由）
  - `google-flow-cinema-pipeline v4.0`（0 点数有声 Animatic 先行 + 故事板首帧锚定返工率 `5.56%–6.90%` + Top 5 视频接入 + Flow `/video` 主画廊过滤 + `mpv` 掉帧自动回退 `lanczos` + 24fps/48kHz PCM 单次母带 + STFT 避让 + 四态含 `<50MB` 预览交付）

---

## 目录结构

```text
ldr-cinema-vault/
├── index.html                                          # 放映厅和制片厂的统一入口
├── assets/                                             # 网页模块、字体、专用海报、场景、音轨与本地 Three.js
├── locales/                                            # 各语言的 JSON 源文件与脚本副本
├── tools/                                              # 本地预览、资源同步和产物校验
├── .nojekyll                                           # 禁用 Jekyll，原样发布静态与 Skill 文件
├── .github/
│   └── workflows/
│       └── deploy-pages.yml                            # GitHub Actions 自动校验并部署 Pages
├── skills/
│   ├── ldr-visual-styles/
│   │   ├── SKILL.md                                    # 01–14 全 14 种纯画风 Agent Skill v4.0
│   │   ├── references/
│   │   │   └── top5-video-models.md                    # Top 6 旗舰视频模型提示词与同镜对照手册（含 MAGI-2 / MiniMax H3）
│   │   └── assets/                                     # 原片参考帧（07–14）
│   ├── ldr-director-playbook/
│   │   ├── SKILL.md                                    # 电影导演 × 制片人方法论 Skill v4.0
│   │   └── ldr-director-methodology.html               # 10 维度交互手册与开拍 10 问清单
│   └── google-flow-cinema-pipeline/
│       ├── SKILL.md                                    # 多模型端到端制片管线 Skill v4.0
│       └── scripts/                                    # 7 套工业脚本 + 12/12 回归测试套件
└── media/
    ├── demos/                                          # 运镜、转场、绘制、预演与可调剪点音轨
    ├── fivestars/                                      # 案例预告、原声片段和图板
    ├── LDR_14_Styles_8s_Showreel.mp4                   # 113 秒 14 画风连播 Showreel (52 MB)
    ├── videos/style_01.mp4 ~ style_14.mp4              # 14 条 8s 720p 48kHz 原声样片 (faststart)
    └── thumbs/style_01.jpg ~ style_14.jpg              # 14 张 4.5s 实拍剧照
```

---

## 作为 Agent Skill 安装使用

将本仓库中的三套 Skill 复制或软链接到你的 AI Agent 技能目录即可：

```bash
# Claude Code / Codex / Antigravity / Orca 通用安装示例
cp -R skills/ldr-visual-styles ~/.claude/skills/
cp -R skills/ldr-director-playbook ~/.claude/skills/
cp -R skills/google-flow-cinema-pipeline ~/.claude/skills/
```

---

## 本地调试预览

使用 Node.js 22.7 或更高版本。站点运行时无需安装依赖。请使用 HTTP 预览，以便加载模块和技能原文。

```bash
node tools/preview.mjs 8791
```

打开 [本地官网](http://127.0.0.1:8791/ldr-cinema-vault/?lang=zh-CN)。可在地址后加 `#reel-01`、`#camera-09`、`#room-14`、`#playbook-s3` 或 `#pipeline`。放映时用左右方向键切换，空格播放或暂停，`M` 控制声音，`C` 复制当前选择，`Esc` 返回。片库按 `/` 搜索。

修改语言时编辑 `locales/*.json`，随后运行 `node tools/sync-locales.mjs`。更新演示索引后运行 `node tools/sync-demos.mjs`，更新试听分轨后运行 `node tools/sound-peaks.mjs`。影音同步及深度验证需要本地 FFmpeg 和 ffprobe。

```bash
node tools/check-site.mjs
node tools/check-i18n.mjs
node tools/check-site.mjs --media
```

Pages 工作流仅打包入口文件、说明与许可、`assets/`、`locales/`、`media/` 和 `skills/`。发布前会对打包目录执行站点与语言校验。
