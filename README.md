# 谢瑞洪的个人学术网站

此目录是当前学术网站的 GitHub Pages 迁移版。目标公开地址保持不变：

https://xieruihong.github.io/my-academic-site/

## 本地预览与维护

首次使用请运行 `pnpm install --frozen-lockfile` 安装依赖。修改源文件后，使用 `pnpm build` 生成并检查静态网站，再运行 `pnpm preview`，打开终端显示的本地地址。日常编辑也可以运行 `pnpm dev` 实时查看。

- 四篇代表作按 `featuredOrder` 排序。请在 `content/site-content.json` 里的 `story.summary` 更新首页问题、发现、数字、适用条件和简短图注。详情页保留完整图注。`story.contribution` 依据期刊 CRediT 声明填写。
- `year` 为卷期引文年份，`onlineYear` 用于标明更早的在线年份。详见 [Applied Mathematical Modelling 第 149 卷论文](https://www.sciencedirect.com/science/article/pii/S0307904X25003816) 与 [Engineering Structures 第 373 卷综述](https://www.sciencedirect.com/science/article/pii/S0141029626021486)。
- 两版简历共用资料，入口为 `cv.html` 和 `short-cv.html`。增加内容后请在 Chrome 的 A4 打印预览中检查分页。所有附 DOI 的期刊论文会生成独立介绍页及分享图。
- 合作者机构信息只录入带高校主页来源的记录，维护位置为 `src/collaborators.ts`。学术成果和作者关系仍来自资料文件。
- 当前研究涵盖大跨度桥梁、架空输电线路、浮式海上风机等风敏结构。首屏和两版 CV 共用 `profile.statement`，更新时请同步核对 `profile.currentResearch`、博士后经历、研究方向和网页摘要。论文介绍遵循各篇论文的实际研究范围。

## 以往更新

### 2026-12-13 联系方式、代表作原图与合作者网络

主邮箱 `profile.email` 为 `ruihoxie@cityu.edu.hk`，备用邮箱 `profile.emailSecondary` 为 `ruihongxie33@gmail.com`。首页和 CV 共用两个地址，复制邮箱和搜索引擎个人资料使用主邮箱。

四篇代表作在 `content/site-content.json` 的 `story.figure` 中记录正式论文的 PII、图号和英文说明。网站从 Elsevier 加载原图，点击可看高清图。若访客网络阻止图片，请从图下的 ScienceDirect 链接查看原文。更换论文时请核对图号和 PII。网站没有打包本机文献或论文全文。

合作者网络会根据 `publications` 的英文作者列表重新生成。每条记录按 ID 计一次，去掉通讯作者星号并按全名匹配。默认包含期刊、会议与专利，在审稿件独立筛选。若同一作者存在不同拼法，请先核对并统一原始署名。

### 2026-12-04 综述出版信息与代表作图示

综述已从“Accepted”更新为正式期刊论文，DOI 为 `10.1016/j.engstruct.2026.124234`，并保存本人提供的 ScienceDirect 正式页面链接。Crossref 记录的正式卷期引文为 *Engineering Structures* **373 (2027), 124234**（记录于 2026 年 12 月 3 日建立，卷期日期为 2027 年 2 月）；网站采用正式引文年份 2027。它加入代表作，位于原三篇之前，并加上 `SELECTED` 标签；四篇均生成独立介绍页。图示在 `src/ResearchFigure.tsx`：两篇有数值结果的论文使用出版社摘要中的数据（实时混合试验“最高 99%”和抗抖振/颤振的三个指标）；理论论文与综述使用明确标注为网站原创的定性示意图，没有冒充论文原图或实验曲线。若以后提供论文原图或数据，需核对转载权限与图注后再替换。

此版本已由网站所有者在本地预览后确认发布。

### 2026-11-30 研究展示与维护升级

代表作由 `content/site-content.json` 中的 `featured`、`featuredOrder` 和 `story` 控制。目前顺序为综述（ID 21）、理论框架与应用（ID 6）、实时混合试验（ID 2）、抗抖振和颤振（ID 1）。每篇在构建时生成 `/papers/<id>.html` 独立页面；页面的研究问题、方法和范围是网站简述，不冒充出版社的完整摘要。仅为有 DOI 的已发表期刊论文生成此类页面，在审稿件仍保留在完整论文库。

主页 About 与研究方向文字、分享标题和简介现在也从该 JSON 文件读取。更新 `profile`、`metadata`、论文或动态后运行 `pnpm build`：构建会先检查字段、状态、DOI 和代表作顺序；生成首页、CV、代表作页面及 `sitemap.xml`。分享预览图目前使用本人已公开的证件照。`index.html` 中的 `__SITE_*__` 是开发与构建时自动替换的占位符，不要直接编辑其值。

研究动态分别标识 ORCID 成果读取与 OpenAlex 引用数可用情况；引用数不等同 Google Scholar。访问统计现明确标为页面浏览量，保留既有 Busuanzi 历史累计和主机范围，不引入新的统计服务。

此轮改进与综述出版信息一并经网站所有者确认发布。

### 2026-11-09 履历、研究定位与联系邮箱

主页和 CV 已加入香港城市大学的博士后研究经历：2026 年 12 月起，与 Prof. Qiusheng Li 合作，方向为海上浮式风机控制。按本人要求，仅展示职位名称和起始时间，不添加“即将”或“计划”等任职状态限定语；主页、履历、动态、CV 和网页摘要保持一致。

个人研究定位扩展为风敏结构，保留所有既有桥梁论文、项目及历史教育经历。当时的联系方式已由 12 月 13 日的版本更新。风工程研究生论坛获奖日期修正为 2025 年 7 月 31 日；动态与荣誉列表/CV 同步。`awards[].date` 为可选的完整显示日期，未填写时仍显示年份。

`profile.updated` 控制主页和 CV 的资料更新月份。首页搜索与分享摘要现在由 `metadata` 字段控制。

### 2026-09-21 主页与 CV 证件照

主页 About 区和英文 CV 页首共用 `public/ruihong-xie-portrait.jpg`，照片来源为本人提供的 `IMG_6992.jpg`。仅移除了 EXIF 等附带信息，原始 JPEG 图像数据和 1165 × 1345 比例均未改变，未裁切、美化或修改原文件。

图片路径、替代文字和尺寸集中在 `src/profilePhoto.ts`；更换照片时同步更新实际尺寸。CV 使用页面内的图片元素（不是背景图），打印时按 36 mm 宽、原比例显示。`Print / Save as PDF` 会等待照片解码完成；照片加载失败则提示刷新，不会静默导出缺失照片的 CV。手机和打印布局分别设置。

此项更新已由网站所有者在本地预览后确认发布。之后更换照片时，仍可先在本地检查主页与 CV，再提交发布。

### 2026-09-16 学术展示与交互优化

此版本已由网站所有者在本地预览后确认发布。日后修改时，仍可先启动 `pnpm dev --port 4173 --strictPort` 查看本地版本，地址为 `http://127.0.0.1:4173/my-academic-site/`。本地保存不会自动影响公开网站；推送到 `master` 后才会触发发布。

新增代表作区、研究主题及年份筛选、单篇锚点分享、BibTeX 下载、可展开完整列表、主题记忆、导航当前位置、复制失败回退和英文 CV 打印页。排版补充在 `src/refinements.css`，论文交互在 `src/PublicationLibrary.tsx`，筛选/导出规则在 `src/research.ts`。

`cv.html` 从本站已公开资料生成（`src/Cv.tsx`），点击 `Print / Save as PDF` 使用浏览器打印功能；不是对原始私人 CV PDF 的直接公开。没有新增未经确认的照片、实验图、全文 PDF 或任职信息。

研究主题根据已有标题与关键词匹配；新增研究方向或修改主题分类时，需同步维护 `src/research.ts`。引用导出保留原始资料，会议及专利使用通用 BibTeX 条目，不猜测未提供的页码或会议出版类型。

个人资料、网站摘要、论文、会议、专利、教育经历、项目、荣誉和动态集中在 `content/site-content.json`。
同一年份的论文通常按编号排序；若有需要置顶的较新成果，可为该条目设置 `sortOrder`（数值越小越靠前），无需填写未经确认的录用日期。

发布完成后，可在 GitHub 的 `master` 分支打开该文件，点击铅笔按钮修改，再点击 **Commit changes** 保存。网站会自动重新发布；Actions 中的发布任务成功后，刷新公开页面即可看到修改。

页面结构与非个人化的界面文字在 `src/Home.tsx`；颜色和排版在 `src/globals.css` 与 `src/refinements.css`。

## 本地查看

使用 Node.js 24 和 pnpm 11.9.0。在此文件夹执行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址（末尾为 `/my-academic-site/`）。保存文件后本地页面会更新。本地修改不会自动公开，提交并推送到 GitHub 的 `master` 分支后才会发布。

## 自动更新范围

访客打开网页后，“最新成果与引用动态”向 ORCID 请求最新公开成果，并向 OpenAlex 查询引用数据；每 10 分钟刷新一次，也可手动刷新。第三方服务不可用时会显示本地备份。

此功能不是 Google Scholar 实时抓取，也不会自动改变履历、审稿状态或完整论文清单。这些内容由本人在资料文件中更新并发布。

## 访问次数统计

页脚的 `Total views` 和 `Views today` 使用 [Busuanzi](https://www.busuanzi.cc/) 的共享统计数据，不是当前浏览器的本地计数。用户已同意接入第三方统计服务。仅公开主站首页会提交访问；本地预览、其他路径和测试不会计入。打开或刷新页面算一次页面浏览（PV），不是独立访客人数（UV）；筛选论文、切换主题和 React 重新挂载不会重复上报。

数据在每次页面加载时更新快照，不定时发送写入请求。今日数据按服务商的每日零点重置，本项目不假定其具体时区。累计从接入时开始，不能补回此前未记录的历史访问；上线验证产生的实际访问也会计入。该服务的 `site_pv` / `today_pv` 按 `xieruihong.github.io` 主机汇总；如果以后同一主机下的其他项目也接入同一服务，其访问会合并。

只发送固定首页 URL，不发送查询参数、页面锚点、来源网址或 Cookie；服务商仍会接收到 IP 等网络请求信息。遵循浏览器的 Do Not Track 和 Global Privacy Control。网络或拦截器导致统计不可用时显示 `—`，不会伪造零值，也不会自动重试可能已经计数的请求。

实现：`src/VisitorStats.tsx`、`src/visitStats.ts`。`pnpm test` 使用模拟网络检查计数和隐私逻辑，不写入真实统计；`pnpm build` 也会先运行这些测试。

## 首次替换与恢复

当前目录已适配 `/my-academic-site/` 路径，原有子页面会转向新版相应章节。完整首页会在构建时生成，无须服务器运行，也不依赖实时数据请求才能阅读。

首次迁移应将这些文件提交到原仓库的 `master` 分支，保留原有 Git 历史，不强制推送。先在 GitHub Settings → Pages 将发布来源切换为 **GitHub Actions**。现有 `gh-pages` 分支不要删除，作为旧网站的恢复点。另将被替换的源分支保存为备份分支。

后续由 `.github/workflows/deploy.yml` 在每次提交后执行构建和发布。无需购买域名或设置 DNS。

官方发布说明：[Vite GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)、[GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
