# LDR Cinema Vault

> **14 Archival *Love, Death & Robots* Pure Visual Style Skills + 8-Second Dual-Lock Screening Room + 10-Dimension Director & Producer Playbook**

一个开箱即用、可直接部署至 **GitHub Pages** 的电影级 AI 短片画风典藏库与 Agent Skill 仓库：
- **14 套完全去场景化的纯美术画风公式（01–14）**：只锁定造型比例、笔触线条、材质着色器、光影物理与镜头光学质感，替换 `{SUBJECT}` 即可零串戏迁移到任意题材。
- **14 条 8 秒双锁原声实拍样片 + 113 秒合集 Showreel**：所有视频均已做 `faststart` 封装优化，支持 GitHub Pages 毫秒级起播。
- **Criterion × A24 电影放映厅单页三馆体验**：顶部导航在同一页面内无缝切换 **`01 · Screening Room`（14 大纯画风放映厅）**、**`02 · Director Playbook`（10 维导演制片方法论 v3.0）** 与 **`03 · Cinema Pipeline`（v3.0 帧级同步制片管线 + 8 分钟短片《FIVE STARS / 五星好评》展映与五幕原声试听）**，支持 URL 哈希直达（`#screening`、`#playbook`、`#pipeline`、`#reel-01`–`#reel-14`）、内置三 Skill 暗房阅读器与影院快捷键（`← / →`、`Space`、`M`、`C`、`/`）。
- **完整 3 套可插拔 Agent Skills（全量 v3.0 · 经 6 集原片定量审片重构 + 10/10 回归测试通过）**：`ldr-visual-styles`（01–14 纯画风与光源解耦）+ `ldr-director-playbook`（6 集原片实测基准 + 4 张连续性台账 + 空白屏合成铁律 + 可独听四层混音）+ `google-flow-cinema-pipeline v3.0`（24fps 整数帧/48kHz PCM 单次母带 + `timeline.edl.json` + STFT 清晰度避让 + SHA-256 防重片 + VoxCPM2 内容寻址缓存 + 干净描边字幕/SRT 三态交付）。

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
│   │   ├── SKILL.md                                    # 01–14 全 14 种纯画风 Agent Skill
│   │   └── assets/                                     # 无字幕原片参考帧（07–14）
│   └── ldr-director-playbook/
│       ├── SKILL.md                                    # 10 大部门电影导演 × 制片人方法论 Skill
│       └── ldr-director-methodology.html               # 10 维度交互手册与开拍 10 问清单
└── media/
    ├── LDR_14_Styles_8s_Showreel.mp4                   # 113 秒 14 画风连播 Showreel (52 MB)
    ├── videos/style_01.mp4 ~ style_14.mp4              # 14 条 8s 720p 48kHz 原声样片 (faststart)
    └── thumbs/style_01.jpg ~ style_14.jpg              # 14 张 4.5s 实拍剧照
```

---

## 部署到 GitHub Pages（GitHub Actions 自动发布）

所有单个文件均小于 GitHub 100 MB 硬上限（总仓库约 122 MB，无需 Git LFS，GitHub Pages 原生直接流式播放 MP4）。

1. **初始化并推送到你的 GitHub 仓库**：
   ```bash
   cd /Users/patrickdu/ldr-cinema-vault
   git init -b main
   git add .
   git commit -m "feat: initialize LDR Cinema Vault with 14 pure styles & GitHub Pages workflow"
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```
2. **在 GitHub 开启 Pages（仅需一次）**：
   - 进入仓库 **`Settings` → `Pages`**
   - **`Build and deployment` → `Source`** 选择 **`GitHub Actions`**
3. 之后每次推送到 `main`，`.github/workflows/deploy-pages.yml` 会自动校验全部 14 组视频/缩略图与 Skill 完整性，并一键发布至 `https://<你的用户名>.github.io/<你的仓库名>/`。

---

## 作为 Agent Skill 安装使用

将本仓库中的 `skills/ldr-visual-styles` 与 `skills/ldr-director-playbook` 复制或软链接到你的 AI Agent 技能目录即可：

```bash
# Claude Code / Codex / Antigravity / Orca 通用安装示例
cp -R skills/ldr-visual-styles ~/.claude/skills/
cp -R skills/ldr-director-playbook ~/.claude/skills/
```

---

## 本地调试预览

```bash
python3 -m http.server 8765
# 浏览器访问 http://localhost:8765
```
