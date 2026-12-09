# Chrome Web Store 发布手册

本目录只用于**发布准备**，不会被打进扩展 ZIP。扩展本体仍在 `extension/`。

## 1. 构建与打包

```bash
pnpm install
pnpm run build-prod
```

确认：

- `extension/content.js` 为生产压缩版本；
- 不存在 `extension/content.js.map`；
- `manifest.json` 的 version 与本次发布号一致（当前 `1.0.2`）；
- 图标 `icon16.png` / `icon32.png` / `icon48.png` / `icon128.png` 均为正方形。

打包（ZIP 根目录必须直接是 `manifest.json`）：

```powershell
Compress-Archive -Path "extension\*" -DestinationPath "store\fullscreen-time-<version>.zip" -Force
```

Git Bash / Linux / macOS 打包（不要用 `Compress-Archive`：它会写入反斜杠路径条目，且压缩率明显更差）：

```bash
cd extension && zip -r -X ../store/fullscreen-time-<version>.zip . -x "*.map" && cd ..
```

不要把 `store/`、`docs/`、`copyright/`、`testpage/`、`node_modules/` 或截图打进 ZIP。

### 1.1 GitHub Actions 自动打包与发布

`.github/workflows/release.yml` 会自动完成上面的构建与打包。触发方式二选一：

- 推送与 `manifest.json` 版本一致的 tag：`git tag v1.0.2 && git push origin v1.0.2`；
- 在 Actions 页面手动运行 **Release extension**（可选填写 `tag`；留空则用 `v<manifest version>`）。

workflow 先校验 `extension/manifest.json` 与 `package.json` 的版本一致，然后：

1. `pnpm install --frozen-lockfile` + `pnpm run build-prod`；
2. 生成 `fullscreen-time-<version>.zip`（ZIP 根目录直接是 `manifest.json`，不含 `.map`）；
3. 生成 `fullscreen-time-<version>.crx`（可选，见下）；
4. 生成 `SHA256SUMS.txt`，上传到 Actions artifacts，并创建 **draft** GitHub Release（release notes 自动生成）。

**workflow 只创建草稿，从不自动发布**：每次运行都会先删掉同 tag 的旧草稿，再生成新的草稿；确认附件、release note、`latest` / pre-release 标记无误后，在 Release 页面手动点 **Publish release** 才会创建/推送 `v<version>` tag 并对外发布。

release tag 必须是 `v<version>`（例如 `v1.0.2`）；版本不一致时 workflow 直接失败，避免发布版本号与包内不一致的产物。

自签名 CRX（可选）：

```bash
openssl genrsa -out crx-key.pem 2048
base64 -w0 crx-key.pem   # macOS: base64 -i crx-key.pem | tr -d '\n'
```

把 base64 文本保存为仓库 Secret `CRX_PRIVATE_KEY`（Settings → Secrets and variables → Actions）；PowerShell 可以直接：

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes('crx-key.pem')) | gh secret set CRX_PRIVATE_KEY
```

没有该 Secret 时 workflow 只发布 ZIP，并输出一条 notice。注意：自签名 CRX 的扩展 ID 与商店版本不同，主要用于开发者模式或企业策略侧载，Chrome Web Store / Edge Add-ons 仍上传 ZIP。请妥善保管 `crx-key.pem`，更换私钥会改变 CRX 的扩展 ID。

## 2. 注册开发者账号

1. 打开 https://chrome.google.com/webstore/devconsole
2. 使用 Google 账号登录并支付一次性开发者注册费（当前 $5，以页面为准）。
3. 验证邮箱并开启两步验证（2FA）。
4. 接受开发者协议。

## 3. 创建条目并上传

1. 点击 **New item**（新条目）或进入已有条目 → **Package**，上传 `store/fullscreen-time-<version>.zip`。
2. **名称不要在这里填**：manifest 使用 `__MSG_extName__`，商店显示 `extension/_locales/*/messages.json` 的 `extName`。改名要改 `extName` 并发布新版本，否则后台改了不起作用。当前值：`Fullscreen Time: Clock & Playback Overlay`（en） / `Fullscreen Time：全屏时间显示`（zh_CN）。
3. 摘要与详细描述可直接使用：
   - `store/listing-zh.md`
   - `store/listing-en.md`
4. 分类：Productivity。
5. 语言：中文（简体）、English。
6. 支持 URL：https://github.com/mrchipset/fullscreen-time/issues
7. 主页 URL：https://github.com/mrchipset/fullscreen-time

## 4. 商店素材

- 商店图标：`extension/icons/icon128.png`（128×128）。
- 截图：`store/screenshots/01-overlay-fix.png`（中文首图）、`02-popup.png`、`03-settings.png`、`04-clock.png`（左侧文字 + 右侧时钟浮层，1280×800）；英文同套在 `store/screenshots/en/`。
- 弹窗截图的「实拍」来源：`store/source/popup.png` / `popup-en.png`（2×，360×1034 CSS）。两张图需从实际弹窗重新截取，并包含「字号」滑块与「滚轮调整字号」开关；`store/screenshot-popup*.html` 内嵌这两张图，改完源图后按 1280×800 重新渲染 `02-popup.png`。
- **首图用 `*-overlay-fix.png`**，不要用旧的 `01-overlay.png`：旧图底部保留了被压暗的播放器进度条，且文案重复三层。
- 新首图由 `store/tools/render_covers.py` 生成（Pillow，底图 `store/source/overlay.png`，1280×800）。修改文案后重跑：`python store/tools/render_covers.py`（需要 Pillow，脚本内路径按本机绝对路径写，换机器时改 `REPO` 常量）。
- 宣传图：
  - `store/promo/small-440x280.png`（440×280）。
  - `store/promo/small-440x280-zh.png`（440×280，中文版）。
  - `store/promo/marquee-1400x560.png`（1400×560）。
  - `store/promo/marquee-1400x560-zh.png`（1400×560，中文版）。
- 宣传图源文件：`store/promo/small-440x280.html`、`store/promo/marquee-1400x560.html`，中文版为同名 `-zh.html`（按目标尺寸 1×（高 DPI 时 2×）渲染导出，便于复现）。
- `store/source/` 只用于生成截图，不随扩展上传。

## 5. 隐私政策 URL 与 Pages workflow

商店的 Privacy policy URL 必须是公开可访问的网页。仓库已准备：

- `site/privacy-policy.html` — 实际发布的静态页面
- `site/index.html` — 落地页（安装入口、Star 按钮）
- `site/features.html` — 功能与版本页面（按版本列出新增功能）
- `docs/privacy-policy.md` — 内容源稿（修改政策时请同步更新 HTML）
- `.github/workflows/pages.yml` — GitHub Actions 发布 workflow

启用步骤：

1. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 将 workflow 与 `site/` 合并到 `main`，或在 Actions 页面手动运行 `Deploy site to GitHub Pages`。
3. workflow 会部署 `site/` 目录，页面地址为：

```text
https://mrchipset.github.io/fullscreen-time/                  # 落地页
https://mrchipset.github.io/fullscreen-time/features.html     # 功能与版本
https://mrchipset.github.io/fullscreen-time/privacy-policy.html
```

workflow 只发布 `site/`，不会发布 `docs/` 下的内部测试/评审文档。

提交前请先在浏览器中打开该 URL，确认无需登录即可访问。若使用自定义域名，替换为实际地址，并同步更新两份 listing 文案。

## 6. Privacy practices 填写要点

- 单一用途：在视频或浏览器全屏时显示播放进度和系统时钟。
- 数据收集：不收集、不出售、不向开发者或第三方传输数据。
- 远程代码：不使用远程代码。
- 分析统计：无。
- 权限说明：
  - `storage`：保存设置与快捷键。
  - 所有网站内容脚本：检测视频与全屏状态；不上传页面内容。
  - `all_frames` / `match_about_blank` / `match_origin_as_fallback`：支持 iframe/嵌入播放器。
  - `_locales/*` WAR：本地语言包。
  - `file:///*`：本地视频文件；用户需手动允许文件网址访问。
- 如审核问询全站访问权限，说明扩展需要在任意站点识别 `<video>` 与 Fullscreen API 状态，且数据仅在本地使用。

## 7. `file:///*` 的处理

当前 manifest 保留 `file:///*`，用于本地视频文件全屏。它需要用户在扩展详情中手动开启“允许访问文件网址”。

如果审核要求收紧权限，且你不打算支持本地文件：

1. 从 `manifest.json` 的 `content_scripts.matches` 移除 `"file:///*"`；
2. 重新 `pnpm run build-prod`（若未改 src 可只改 manifest）；
3. 重新打 ZIP；
4. 同步更新 listing 与隐私政策中的 `file:///*` 说明。

## 8. 提交审核

1. 确认 Privacy practices、权限、截图、隐私政策 URL 全部填写。
2. 选择 Public / Unlisted / Private 与发布地区。
3. 点击 **Submit for review**。
4. 审核期间关注开发者邮箱；被拒时按政策条款修改后重新提交。

## 9. 更新发布

1. 修改 `manifest.json` 的 `version`（例如 `1.0.2`）。
2. `pnpm run build-prod`。
3. 重新打 ZIP 并上传；不能复用旧版本号。
4. 可使用 staged rollout。

## 10. 当前版本检查清单

**v1.0.2（待发布）**

- [x] 新增 `fontSize` 设置（10–60 px，默认 15）：弹窗滑块 + 视频/窗口浮层共用
- [x] 新增 `wheelZoom` 设置（默认关闭）：全屏时在时钟上滚动滚轮调字号，监听仅作用于浮层元素，页面其他区域滚轮行为不变
- [x] 版本号已同步：`package.json`、`package-lock.json`、`manifest.json`、两份 locale、`doc.html`、README（中英）
- [x] `extension/content.js` 为生产压缩版本（单行、无 `.map`）
- [x] ZIP 已生成：`store/fullscreen-time-1.0.2.zip`（根目录含 `manifest.json`，无反斜杠路径）
- [ ] 在干净 Chrome 配置中加载 `fullscreen-time-1.0.2.zip`，确认版本号显示 1.0.2
- [ ] 开发者后台 Package 上传 1.0.2；Edge Add-ons 同步提交
- [ ] Privacy practices 与权限说明无改动，可沿用原提交内容（未新增权限）

**v1.0.1（已上架）**

- [x] `extName` 已带副标题：en `Fullscreen Time: Clock & Playback Overlay`、zh_CN `Fullscreen Time：全屏时间显示`
- [x] 摘要按「结果导向」重写（见两份 listing）
- [x] 新首图 `store/screenshots/01-overlay-fix.png` 与 `store/screenshots/en/01-overlay-fix.png`
- [x] README 与 `site/index.html` 加入商店安装按钮
- [x] ZIP 已生成：`store/fullscreen-time-1.0.1.zip`（21 个条目，根目录含 `manifest.json`，无反斜杠路径）
- [ ] 在干净 Chrome 配置中加载 `fullscreen-time-1.0.1.zip`，确认 `chrome://extensions` 显示新名称
- [ ] 开发者后台 Package 上传 1.0.1，并把三张截图替换为 `*-overlay-fix.png`
- [ ] Privacy practices 与权限说明无改动，可沿用原提交内容

**v1.0.0（已上架）**

- [x] `minimum_chrome_version` = `114`
- [x] `homepage_url` = GitHub 仓库
- [x] 16/32/48/128 正方形图标
- [x] 隐私政策源稿（`docs/privacy-policy.md`）+ 发布页（`site/privacy-policy.html`）
- [x] GitHub Pages workflow（`.github/workflows/pages.yml`，发布 `site/`）
- [x] GitHub Pages 隐私政策 URL 可访问（2026-11-09 实测 200）

## 11. 1.0.2 更新说明（商店 What's new）

中文：

```text
新增“字号”设置：在弹窗中拖动滑块即可在 10–60 px 之间调整时钟大小，视频浮层与窗口浮层共用同一字号。
新增可选的“滚轮调整字号”：开启后，全屏时把鼠标移到时钟上滚动滚轮即可放大/缩小；默认关闭，页面其他区域的滚轮行为不受影响。
```

English:

```text
New "Font size" setting: drag the slider in the popup to set the clock size between 10 and 60 px. Both overlays share the same size.
New optional "Scroll wheel to resize": when enabled, scroll over the clock in fullscreen to zoom it. It is off by default, and the rest of the page keeps its normal wheel behavior.
```

