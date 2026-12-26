# LDR Cinema Vault

> **14 Archival *Love, Death & Robots* Pure Visual Style Skills (v4.0) + Top 6 Flagship Video Model Prompt Matrix + 8-Second Dual-Lock Screening Room + Multi-Model Featurette Pipeline**

一个开箱即用、可直接部署至 **GitHub Pages** 的电影级 AI 短片画风典藏库与 Agent Skill 仓库：
- **14 套完全解耦的纯美术画风公式（01–14 · v4.0）**：锁定造型比例、笔触线条、材质着色器与光学质感，解耦场景、分场光源与视频引擎；配套 **Top 6 主流旗舰视频模型提示词与混编手册**（Google Veo 3.1 / Flow `Omni 1.2 Flash` · ByteDance Seedance 2.6/2.5 · MiniMax H3 / H3 Max · Sand.ai MAGI-2 · Kling 可灵 4.5/4.0/O3 · Wan 万相 3.0/2.7/2.6 含 RTX 5080 本地开源路线，附 Runway Gen-4.5 / Sora 2 / Vidu Q4）。
- **14 条 8 秒双锁原声实拍样片 + 113 秒合集 Showreel**：所有视频均已做 `faststart` 封装优化，支持 GitHub Pages 毫秒级起播。
- **Criterion × A24 电影放映厅单页三馆体验**：顶部导航在同一页面内无缝切换 **`01 · Screening Room`（14 大纯画风放映厅）**、**`02 · Director Playbook`（导演制片方法论 v4.0）** 与 **`03 · Cinema Pipeline`（v4.0 多模型帧级同步制片管线 + 展映）**，内置 4 标签暗房阅读器（含 Top 5 视频模型手册直读下载）与影院快捷键（`← / →`、`Space`、`M`、`C`、`/`）。
- **完整 3 套可插拔 Agent Skills（全量 v4.0 · 12/12 自动化回归测试通过）**：
  - `ldr-visual-styles v4.0`（01–14 纯画风 + 品牌色盘锁定 + 故事板首帧锚定 + `references/top5-video-models.md`）
  - `ldr-director-playbook v4.0`（6 集原片实测基准 + 反派动机硬检 + 反过度极简护栏 + 0 点数有声 Animatic 闸门 + Top 5 多模型 S/A/B 路由）
  - `google-flow-cinema-pipeline v4.0`（0 点数有声 Animatic 先行 + 故事板首帧锚定返工率 `5.56%–6.90%` + Top 5 视频接入 + Flow `/video` 主画廊过滤 + `mpv` 掉帧自动回退 `lanczos` + 24fps/48kHz PCM 单次母带 + STFT 避让 + 四态含 `<50MB` 预览交付）

---

## 目录结构

```text
ldr-cinema-vault/
├── index.html                                          # Criterion × A24 电影放映厅主页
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

```bash
python3 -m http.server 8765
# 浏览器访问 http://localhost:8765
```
