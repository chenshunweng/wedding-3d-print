## 2026-12-29 — 结束 3D 自测时保留统计退出选择
- QA 复现旧逻辑通过 selftest=0 删除用户退出设置。wedding-analytics.js 改为只读四个共享退出键，自测单独使用 cw-wedding-selftest。index.html 和两份德语指南更新脚本版本。新自测仅覆盖 3D 三页，其他站点不读取此标记。旧自测与真实退出无法区分，保留原退出状态。
- tools/check-attribution.mjs 新用例在修复前复现失败。修复后按下方两条命令运行模拟及同一哈希官方脚本，各 93 次 VM 访问通过，覆盖四键预存退出、直接清除自测及测试期间退出。未做线上统计或真实询价。

## 2026-12-29 — 保留 3D 外部来源并更正 GoatCounter 判空说明
- index.html、stl-drucken-berlin-wedding.html、kunststoff-ersatzteil-nach-foto-berlin-wedding.html 使用同一个 wedding-analytics.js，采用站内绝对路径以兼容无尾斜杠入口。发布时需包含新脚本。原指南与首页分别使用 cw-utm-source 和 cw-wedding-source，现仅使用后者。
- 修正首版只识别 Google、Bing 而丢失其他外部来源的问题。白名单 UTM 优先，Google、Bing、Kleinanzeigen、Instagram、Facebook、nebenan.de、LinkedIn、Reddit 的已知域名及子域映射为固定标签。只在同源 3D 首页和两指南之间延续白名单键。其他外部 HTTP(S) 域名仅本页使用 URL.origin，不存入会话。排除 IP 字面量、单标签及常见私网和保留后缀，不做 DNS 查询。来源缺失留空，历史未知无法回补。
- 更正 e2b0d76 的判断。https://gc.zgo.at/count.js（SHA256 792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0）的 is_empty 只匹配 null、undefined 和函数，空字符串不会回填。未发现原有空字符串导致的泄露。保留清空 q，显式覆盖 r 作为防御性措施。
- tools/check-attribution.mjs 通过 `node tools/check-attribution.mjs` 与 `curl -fsSL https://gc.zgo.at/count.js | node tools/check-attribution.mjs /dev/stdin` 分别模拟未来回填行为和运行哈希校验后的官方脚本，各 73 次 VM 访问。直接断言包装前空字符串与 null 行为，检查拦截的页面与事件参数、来源隔离、无尾斜杠、私网、退出和自测。`node tools/check-i18n.mjs` 通过。未验证真实浏览器、线上统计、客户提交或收件。

## 2026-12-29 — Re-render inquiry status summary on language switch
- After the validation fix, the summary line under the send button still stayed in the previous language when switching in place.
- Status, carry and skipped file notes now keep a render function and re-render from the three language dictionary on switch. Prices and submission behaviour unchanged.
- Rollback: revert this PR.

## 2026-12-29 — Re-render validation messages and privacy link on language switch
- Switching language in place left already visible validation messages in the previous language, and the privacy link stayed German in Chinese and English.
- Re-run the description, contact and date checks after a language switch and refresh visible consent and link errors from the dictionary. The privacy link text now comes from the three language dictionary in the form and the footer.
- Prices, form fields and submission behaviour unchanged.
- Rollback: revert this PR.

## 2026-12-29 — Correct sitemap last-modified dates after substantive updates
- All five public entries had December 16/17 dates despite the actual December 29 estimator/source-data, inquiry-entry and guide metadata updates. Correct only the five verified page dates, retain the exact existing URL/language alternates and exclude legal/address pages as before. XML parsed, same five unique URLs and all five production HTTPS GET 200. No bulk crawl request, no claim of indexing or ranking.
- Google's official explanation of accurate significant-change lastmod: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Rollback: revert or restore sitemap.xml and changelog from backup/bibi-overnight-bd435ef.

## 2026-12-29 — Bound local 3MF archive decoding and recover stalled preview
- The 25 MB file-picker limit only constrained compressed bytes. Three archive-reader paths independently expanded entries without validating their reported or actual expanded length; a worker timeout also repeated parsing on the UI thread while the original worker remained. Reproduced acceptance of a modest harmless oversized metadata fixture and incorrect declared sizes in actual isolated Chromium, not an actual customer incident.
- Use one shared decoder on worker and main paths. Validate archive directory/header bounds, duplicate names, supported structure and actual streamed length; enforce conservative per-entry and cumulative expanded-read limits before allocation. Terminate a timed-out worker, clear pending requests, and keep oversized/invalid/timeout files available for manual inquiry instead of restarting expensive work on the UI thread. Valid ordinary files still use the existing automatic source metadata and fallback when a worker is unavailable. This limits local resource consumption; it is not a guarantee of immunity from arbitrary malformed models.
- Actual isolated browser: stored, DEFLATE, data-descriptor archives and malformed/oversize controls through all three readers; 66 authentic Bambu 3MF inputs exact original time, weight and nozzle; 34 existing real/sliced/invalid/worker-unavailable tests, 13 source-nozzle, 13 general, 6 form, 3 large-count, 6 unconfirmed and 76 STEP tests passed. A simulated nonresponding worker was actually terminated after the existing 30-second limit; a subsequent valid file recovered. No real uploads, customer files, or prices changed. Rollback: revert this PR or restore from backup/bibi-overnight-49b270a.

## 2026-12-29 — Extend the tested X2D reference estimate to eligible STEP files
- Independently generated 22 single-solid CAD designs with paired STEP and fine STL exports. Actual Chromium using the existing pinned OCCT 0.0.23 JS/WASM measured the STEP geometry against CAD exact values: maximum axis error 0.043 mm, volume difference 0.19%, area difference 0.08%. Bambu Studio 02.09.02.65 CLI does not ingest STEP directly; actually sliced the matching fine STL models in each of the three already calibrated profiles (66 software predictions, 22 shared geometries). Existing coefficients locked, no fitting on these labels. No physical print measurement.
- Raw mean absolute percentage differences vs software prediction, old STEP formula → existing reference curve: PETG 0.6/0.30 weight 7.89% → 5.16%, time 18.26% → 4.48% (max 13.15%); PLA 0.4/0.20 weight 27.36% → 2.61%, time 129.59% → 4.52% (max 14.27%); PETG 0.4/0.20 weight 31.32% → 2.58%, time 105.81% → 4.35% (max 11.88%). Existing broad ±25% range with short-time minimum covered each 22/22 sample; mean interval widths were about 51–52% of slicer result, not a narrow guarantee.
- Reference eligibility for STEP/STP additionally checks a single connected coherently wound closed tessellated shell, conservatively welded at 1e-5 mm with 100k triangle cap, and existing profile/bounds. This is not a CAD repair, printability guarantee, support/orientation calculation, or real slice of the selected file. Multi-solid, open/large/unmatched shapes retain existing fallback. Localized label clearly identifies STEP reference estimate; price, coefficients, quote increments, STL/3MF behavior unchanged.
- Actual isolated Chromium 76 passed: 66 STEP profile checks across DE/EN/ZH with 320/390/850 widths, unit conversion (independently re-imported INCH file), .stp, offset, compound, open shell, out-of-range, malformed, missing kernel, layer mismatch/manual values and matching STL. Existing latest-candidate 13 general, 6 form, 21 sliced-nozzle checks passed. No actual file uploads/inquiries. Rollback: revert this PR or restore from backup/bibi-overnight-5bba365.

## 2026-12-29 — Browser-side HTTPS fallback for inherited project domain
- Actual live GET/HEAD: photography root and contact HTTP redirect to HTTPS, but Wedding 3D index, both guides and legal pages served HTML with HTTP 200 on the inherited custom domain. The proper fix is GitHub Pages server-side Enforce HTTPS (admin access not available here); a browser-side redirect is not equivalent to transport security and cannot protect manipulated HTTP responses, clients without JS, or search crawlers.
- Add an early production-host-only upgrade to the canonical HTTPS origin on all five project HTML pages, preserving path, query and fragment. Add a matching early submission guard before upload or inquiry operations. HTTPS and unrelated local/preview origins unchanged. No hosting/DNS, legal content, tracking, prices, or form changes otherwise.
- Isolated real Chromium: all 12 HTTP host/path variants upgraded correctly (all 12 previously remained HTTP); HTTPS and unrelated preview control unchanged, 13 general, 6 form and 21 profile/nozzle regressions pass. This mitigates normal JS-enabled browser use; server-level HTTP redirect must still be configured and independently verified.

## 2026-12-29 — Optional analytics must not change inquiry success or expose raw URL queries
- Actual isolated Chromium baseline: when the optional count.js script arrived after the visitor completed the form, all existing early conversion events were lost in all 3 languages. A synthetic counter exception after a confirmed form response falsely displayed "submission unconfirmed" even though the form had accepted exactly one POST.
- Keep fixed existing conversion event names and allowlisted source in a bounded in-memory queue while optional analytics loads; preserve privacy gates and do not send form values. Counter failures are isolated from the inquiry result. Verified current official count.js (SHA256 792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0) serializes full location.search as q even with a clean path; remove q during count data generation, preserve source label, fail closed for an incompatible script. No new event types, cookies, or service, no estimation or price changes.
- Verification: 12 real Chromium UI tests (3 languages, delayed/throwing counter, 5 privacy gates, blocker); real downloaded vendor script with all sendBeacon calls captured locally confirmed 6 event/page paths, no query or sentinel and correct source. 22 source, 13 general, 8 deep, 6 form retry, 9 flyer CTA, 21 nozzle/profile regression checks passed. No external inquiry, upload, or actual analytics request; historical missed counts/revenue unknown.

## 2026年12月29日 已切片文件默认喷嘴与原数据一致
- 实际官方 Bambu 0.4 mm 的 PLA/PETG 标准切片文件原始喷嘴正确读取，但报价喷嘴仍错误保持0.6mm。此前两个真实文件复现，现仅当来源明确为一种受支持喷嘴且用户未显式选择覆盖时，将报价喷嘴带入来源值。
- 按文件保存显式选择与来源默认；多文件各自独立，移除自动来源文件恢复之前默认，手动选择与草稿保留。已切片文件喷嘴或材料与手动报价参数不同时明确提醒需重新切片；混合/不支持喷嘴需人工核对，不自动当作单一喷嘴。原切片数值和设置字段不变；费率、最低收费与价格档位不变。
- 13项专项通过：三语言真实0.4 PLA/PETG导入、移除恢复、手动0.8和材质冲突、草稿重载、多文件0.4/0.6及异常来源；34项真切片、36项通用、21项参考配置浏览器回归通过。各实际提交和打印均隔离。无客户数据发送。

## 2026年12月29日 扩展 PLA / PETG 0.4 mm 的真实切片参考
- 在原 PETG 0.6 校准之后，使用官方 Bambu Studio 02.09.02.65 对 X2D Generic PLA 和 Generic PETG / 0.4 mm / 0.20 mm / 2 墙 / 15% 填充、无支撑、Textured PEI 分别真实离线计算 78 个原创参考几何（每种56件开发、22件额外独立材料配置切片标签；同一批几何，不是44种独立几何），验证项目设置及元数据与 CLI 结果吻合。
- PLA 0.4：未取整重量 MAPE 23.67%→3.84%，时长107.62%→5.42%，最大时间误差14.76%。PETG 0.4：重量27.35%→3.92%，时长93.08%→7.49%，最大时间误差31.68%。两个配置预设参考范围重量/时间各22/22覆盖。非物理实测，不外推其他工艺。
- 仅在已验证单件 STL 共同尺寸域及默认/0.20 mm 层高下扩展公式；用具体材料、喷嘴和层高标签。保留 PETG 0.6/0.30 校准、其他参数/格式/域外粗估、原切片文件读取、手动值和原费率、最低收费、报价档位。
- 132真实导入（2材料×22样本×3语言，含强制备用路径）+3语言切换/手动参数 =135项通过；前一0.6校准69项、原切片34项、通用36项、域外3项回归通过。所有真实询价、计数、打印均未发送。

## 2026年12月29日 PETG / 0.6 mm STL 粗估的真实切片校准
- 官方 Bambu Studio 02.09.02.65，X2D / Generic PETG / 0.6 mm / 0.30 mm / 2 墙 / 15% 填充、无支撑、Textured PEI，真实离线计算 78 个原创闭合几何（56 个开发样本，22 个额外独立验证）。首个候选在此前独立样本出现 47.6% / 45.1% 时长误差，未上线。第二版限幅层数项后用全新几何一次验收。
- 22 个独立样本均满足预定适用域：旧→新未经报价档位取整的重量 MAPE 7.71%→5.24%，时长 MAPE 27.60%→7.04%，最大重量/时间误差 15.18%/26.21%；预定范围分别覆盖 22/22。不是物理打印实测，不声称适合其他参数或任意网格。
- 仅单件 STL、PETG/0.6mm、默认或0.30mm层高，X/Y≤180mm、Z5–130mm、体积0.5–270cm³及有效参考材料体积范围启用。显示原始粗估中值、参考区间及适用配置，与计价滑块档位区分；其他材料、喷嘴、层高、格式或域外保留旧公式。实际切片 3MF 的源值路径不变。层高选择新增0.30mm，手动参数保留。费率、最低收费和报价档位不变。
- 浏览器真实导入 22×3语言（ZH 强制 DOM 备用路径）+3语言手动/层高/材料/喷嘴测试+3个域外守卫，72项通过，实际切片导入34项及原有36项回归通过。所有网络提交均隔离。实际客户仍需审图与切片后书面报价。

## 2026年12月29日 标准 Bambu 切片文件读取真实计时、耗材及工艺数据
- 问题：普通 Bambu .gcode.3mf 同时包含模型和 G-code。此前仅工具路径文件分支读取切片数据；普通文件重新猜测几何用量。即使读到切片值，也会把 5 g/0.5 h 档位显示为切片结果。
- 修复：对已确认切片盘的文件单独读取每盘唯一、完整且正的重量/时长，从原文件显示合计、原零件数量、平均值及实际可用喷嘴、层高、墙线、填充、支撑设置；单文件询价原始数据独立字段，多文件按文件附原始值，明确报价档位与原切片数据不同。不自行修改定价费率、最低收费、手动值或自动切片，不将未知/混合材料自动作为单一材料报价。
- 实测：官方 Bambu Studio 02.09.02.65，X2D / PETG / 0.6 mm / 0.30 mm / 2 墙 / 15% / 无支撑、Textured PEI，真实离线计算 7 个原始 STL、4 实例及 3 盘 9 实例。基线 7/7 标准切片文件均未读取原切片量；修复 27/27（三语，含强制 DOM 备用路径）精确读取，7 项异常/多文件复核及 36 项原有浏览器回归通过。0.79 g / 8m48s 示例现显示原值，报价下限仍原样。未实际打印或上传询价；切片预测不等于物理测量，非切片 STL 公式未改。

## 2026年12月29日 传单扫描后的照片询价入口
- 现有传单 PDF 与 JPG 二维码解码均指向本网站既有 QR 来源链接，公开地址 HTTP 200。首页原有照片询价文字不直接可操作；增加三语首屏按钮，直接复用现有无文件询价路径、保留草稿和表单校验。
- 三语言 × 320/390/1440px 隔离真实 Chromium 基线 9/9 无首屏按钮，候选 9/9 通过（点击区域至少 44px、焦点、草稿、来源事件、无横向溢出）；6 项表单、8 项深度与 22 项来源逻辑回归通过。网络均隔离，未实际发送询价或产生真实统计。不调整价格或上传接口，不宣称新增转化。

## 2026年12月29日 询价错误与对应输入关联
- 链接无效时补 aria-invalid；联系信息、日期、零件描述、文件链接及同意选项用 aria-describedby 指向既有本地化错误；照片询价模式动态设定描述必填、同意使用原生 required。清理链接错误时同步移除无效状态。不改字段业务校验、上传、报价或发信。
- 依据 WCAG 3.3.1/3.3.2 与 4.1.2，隔离真实 Chromium 三语提交含五个无效字段：基线 3/3 无关联或无效状态；候选 3/3 关联本地化错误、必填语义、聚焦、清理状态均通过。模拟网络六项与常规十三项回归通过。未实际发送、未真实读屏器听测，不声称 WCAG 全站合规。

## 2026年12月29日 两个询价指南补齐分享预览
- STL 指南与照片询价指南使用站内已有 CAD 数字示意图补齐 Open Graph/Twitter 图片、尺寸、替代文字和标题描述；不把数字渲染声称为实拍或客户成品。不改正文、报价、询价或隐私。
- 实测两个指南的社交元数据、图片尺寸和手机页面水平溢出通过；图片公开 URL HTTP 200。现行 DE/EN/ZH 首页经过真实隔离 Chromium 验证 canonical/og:url 一致；初始源 HTML 使用德语并由脚本更新，不将其误报为线上三语故障。没有实际发布社媒或保证搜索排名。

## 2026年12月28日 未知切片重量与时长分别确认

- 问题：无可用重量和时长的 3MF 元数据文件，修改重量后即清除待确认提示，实际仍使用默认 0.5 小时时长；多个文件也可能被误当作已确认。
- 修改：单件重量和时长分别记录用户输入，按独立文件保存/恢复；两者均编辑才清除缺数据提示。正常已有自动几何估算不受影响，缺失参数的预估仍明确仅供参考。原计价规则不变。
- 验证：隔离真实 Chromium 三语使用只有数量的合成 3MF，基线三项失败、修复后三项通过；三个多文件切换独立确认检查通过。未真实提交询价、上传、计数；未验证切片精度。

## 2026年12月28日 超出 50 件的切片文件不再显示截断后的数字报价

- 问题：识别到 51 件时，询价真实数量为 51，而估价器使用数量滑块上限 50 计算并显示金额。数字容易被当作 51 件的报价。
- 修改：只在自动识别数量超过 50 件时，三语金额显示为批量报价需询价；保留实际数量、材料和现有数量说明。用户明确手动修改到支持范围后恢复原计价公式。不调整任何价格或数量上限。
- 验证：隔离真实 Chromium 使用只有切片元数据的合成 3MF（并非实际机床切片文件），DE/EN/ZH 基线 3/3 显示错误数字；候选 3/3 通过，手动改为 10 件恢复价格。13 项跨语言/视口与 8 项深度回归通过，包括 STL 多文件、4 件切片元数据、手机全景滚动。无真实上传/询价/统计。现有切片时长、重量准确性仍需真实切片对照。

## 2026年12月28日 摄影站到打印站的来源识别

- 改了什么：`index.html` 的 GoatCounter 来源白名单增加 `photo`（Photography portfolio），对应摄影站现有链接 `utm_source=photo`。
- 为什么：同域摄影站跳转此前未识别，并可能继承之前的 nebenan 来源，影响渠道判断。这只是内部跳转来源，不是新增独立访客。
- 怎么做：仅新增一项来源映射；保留原有来源、自测排除、DNT/GPC、自动化浏览器和预览域名排除机制。没有改变价格、询价、上传、计数端点或历史数据。
- 验证：基线 3 个相关模拟断言失败，修复后 21/21；隔离 Chromium 拦截统计脚本复核来源、前一来源覆盖与自测排除；中德英 320/390/1440px 共9组默认数量、CAD说明和水平溢出检查通过。没有实际提交询价或发送统计事件，真实流量及到站转化仍须独立核实。

## 2026年12月28日 估算器 CAD 说明与指南页间距修复

改了什么。index.html 估算器勾选 CAD 时，底部说明同步写明含 30 欧元建模起步价与 60 欧元每小时起，每件价标注含一次性 CAD 起步价摊分，三语同步。stl-drucken-berlin-wedding.html 示例区块加 2.4rem 上边距与分隔线。不改任何价格，常规最低 12.90 欧元托底不变。
为什么改。12月28日巡检发现勾 CAD 后总价已含起步价，说明却只写审图材料后处理，每件价把一次性费用摊进去未标注。指南页示例标题与上方双栏区视觉重叠。巡检所见 4 至 13.50 欧元在现行代码复现不出，区间下限已由最低价托底，本次不动价。
怎么改。新增 rFineCad 与 perPieceCad 三语键，calc 按勾选状态切换说明与每件标注。指南页只加 example 类与两行样式。
如何验证。脚本语法检查，最低价托底与 CAD 总价模拟，手机宽度标注对照图。待BIBI验收。短板对照图非真机截图，真实上传与收件未验证。

## 2026-12-20 调整本地小单价格

index.html 共用单件和多文件计价函数，减少长机时及多零件的重复费用。每单准备费 €4.90、每件 €1、标准机时 €2.90/h、常规最低 €12.90。PLA/PETG/ASA 分别 €0.07/0.08/0.12 每克。保留喷嘴系数、分段折扣、首件 €9.90、加急 40% 与 CAD 附加费。同步三语示例、价格卡、FAQ 与结构化数据，最低金额不按半欧取整。未新增依赖。备份 backup/pre-pricing-f351cff。

验证脚本语法、七种材料及数量阶梯、三种喷嘴和加急/CAD。四件 PLA 100 g 与 ASA 50 g 合计 8 小时基准 €45.10。正式页 1280 与 390 像素检查，三语默认估价和询价摘要一致。未实测不同系统主题、真实上传或收件。定价不保证利润。

## 2026-12-20 多文件总价说明

index.html 在德英中价格卡标明所有文件的预估总价及文件数，多文件时隐藏单件示例与首件优惠控件，避免误解为另付费用。未更改计价公式或依赖。备份 backup/pre-total-2f8e51b。三语模拟 1、3、4 文件显示逻辑，检查脚本语法、主分支回读及线上德语新版标题元素与多选入口。未用真实文件复测手机、主题及提交。

## 2026-12-20 多文件询价

index.html 修复追加文件覆盖前一件的问题。选择或拖放多件，逐项预览、移除，保留材料、数量、喷嘴和层高要求，不设颜色。单项显示单独下单参考区间，合计只算一次准备费、最低价及 CAD 附加费。层高仅供审图，不自动换算机时。沿用现有上传服务 /upload 和 Formspree，无新增依赖，每份 ≤25 MB，链接有效期沿用 7 天。逐个上传，全部成功才合并提交，当前页重试可在 30 分钟内复用成功链接。

备份 backup/pre-multifile-2da4057。德英中模拟四份 STL 分次追加、ASA/PLA 切换、0.10 mm、移除及第三项失败重试，得到一份四链接表单。正式站已检查中德多选入口。未实测真实附件传输、邮箱收件、手机及深浅主题的完整交互。

## 2026-12-20 德语购买指南

stl-drucken-berlin-wedding.html 补充 STL 单位提示和桌面支架询价示例，减少尺寸误解。沿用已有样式，无新增依赖。已核对页面结构和新增内容，未改价格或交易流程。未完成多视口渲染测试，线上表现和转化待核实。

## 2026-12-20 柏林搜索摘要

stl-drucken-berlin-wedding.html 更新德语搜索与分享摘要，说明单件、格式、估价与预约自提，帮助访客判断页面是否符合需求。无新增依赖。已比对分支源码，正文、链接和脚本保持原样。上线响应、搜索摘要采用情况及排名仍需另查。

## 2026年12月19日 三站入口互链

改了什么。页脚快速入口下加回链摄影站与 SparKüche，中德英三语同步，链接带 wedding3d 来源标记。
为什么改。三站互相导流，三维访客能发现摄影作品与超市优惠。
怎么改。复用页脚现有链接行与 data-t 词典机制，不改价格与询价流程。
如何验证。本地手机视口核对三语页脚，合并后线上复查链接。

## 2026-12-17 — Link the right printing guide from the FAQ

- Add standard links below the supported-format and photo-only answers, so visitors can find the next step from the question they came to answer. Use the existing DE/ZH/EN text table, and label the guides as German in English and Chinese. Existing prices, inquiry flow, sitemap and canonical tags are unchanged. Verified eight browser cases, including keyboard navigation and German with scripts disabled.

## 2026-12-17 -- German guide for small plastic spares without a model

Explain photo-only inquiries and what details to send. Link the guide from the homepage and the STL guide; preserve saved drafts, existing pricing and the current submission route.

## 2026-12-17 — STL printing guide for Berlin-Wedding

- Add a dedicated German search landing page linked from the site's footer and sitemap. Reuse the current estimator, first-item offer and inquiry flow without changing pricing.

## 2026-12-17 Crawlable language navigation

Use standard links for the existing DE/EN/ZH language entry points. Keep automatic language and in-page switching, including form drafts; leave the canonical, offer and inquiry logic unchanged. Verify URLs, keyboard operation and three viewport widths. Raw HTML is still shared, not three static translations.

## 2026-12-17 First part offer in the price grid

**Why:** The price examples are where visitors compare against other Berlin print services, but the grid only showed regular prices from 15 €. The 9,90 € first part offer for new customers was only visible in the hero and the inquiry form, so a visitor who scrolled straight to prices never saw the lowest entry price.

**What and how:** Added the first part offer as the first card of the price grid in German, Chinese and English, reusing the existing offer price string and conditions (up to 50 g, simple PLA or PETG part, print-ready file, pickup in Wedding, confirmed after file review). No price, condition or inquiry logic changed.

**Verification:** Rebuilt on current main 854c97f; the diff is one card plus two locale keys per language. Checked all three locale entries exist exactly once and the card reuses the existing offerPrice key. Live and phone checks still to run after merge.

## 2026-12-17 Search Console indexing audit

Set the canonical link to the matching language URL immediately in the document head when the lang parameter is en or zh, instead of only after the main script renders. The hreflang alternates already declare those language URLs, and a canonical pointing at the German root made search engines report the language pages as alternate pages with a proper canonical. German root canonical is unchanged.

Verification: audited all 825 sitemap URLs across the three sites on 2026-12-17; the two language URLs were the only canonical mismatches. Checked the edited head markup parses and the script only rewrites the canonical for en and zh.

# Changelog

## 2026-12-16 Mobile hierarchy, inquiry paths and planetary assembly

**Why:** Photo-only and batch requests could follow the wrong estimate path. The hero repeated reassurance copy while the estimator needed it; the animation did unnecessary work when it could not be seen.

**What and how:** Kept the €9.90 first-piece offer and normal prices unchanged. Clarified when quotes need a drawing or description, protected the customer's form data across attachment retries, and moved reassurance near the relevant decision. Refined the 4:1 planetary assembly sequence and framing, retained continuous replay in view, preserved a static fallback and keyboard-operable pause, and stopped active rendering offscreen or with reduced motion. Corrected localized canonical/alternate tags and made anonymous inquiry attribution recognize the separate neighborhood and flyer sources. Upload providers, send endpoints and legal-page indexing rules are unchanged.

**Verification:** Chromium at 320, 390 and 1440 px with German, English and Chinese; 144 mocked form assertions; 5,430 model camera samples plus WebGL rendering, pause/resume and fallback checks. No real inquiry, file transfer or payment was made.

## 2026年12月16日 三疑虑答案前置到询价区

改了什么：询价区顶部新增三格安心条，三语同步。第一格写询价不是下单，先审图给书面报价，确认并付款后才打印，不确认就不打印。第二格写参数或机器问题免费重打，文件配合风险报价前说明，需要时先做试装件。第三格写自提或寄送前发实物照片，超尺寸或需异材先评估分件或转介，文件只用于审图报价与打印且可要求删除。流程区四步下方补一句确认门，确认前不打印。
为什么改：按付费前三疑虑原则审计发现，退出答案只在法务页，失败与文件与转介答案只在下方常见问题，访客填表前看不到，容易把询价误当下单。
怎么改：基于 main 9671bfd，只改 index.html 与本文件。复用现有卡片与语义色令牌，新增少量布局样式，版本串 bump 到 20261216a 防混版。不改价格数值，不改发送逻辑，不新增退款与取消时限等未经拍板承诺。旧的开放 PR 46 基于旧版，未触碰。
如何验证：三语校验脚本全绿，planetary 检查通过。未发送真实询价。未做真机截图，对照图为标注示意图，合并前请用户手机确认三格显示与深浅模式。
用户同日批准合并并批准七项承诺全部按推荐口径补上：询价与审图报价不收费且建模另行报价先报工时上限，付款后开工前取消全额退款且开工后按已发生材料与机时结算余款退回，报价 14 天有效，延期至少提前一个工作日告知并可选等待或取消，同一问题免费重打一次且寄送费用我方承担仍失败则退款或协商，照片明显偏离报价规格免费重打且审美差异先协商改版报价，文件删除要求收到后 7 天内删除留档并回复确认且法定保存义务除外。承诺摘要进询价区安心条与下方一行说明，长口径进常见问题，新增取消与退款、照片确认不满意两条，德语结构化数据同步。取消退款表述用中性口径并写明法定权利不受影响，不写排除消费者撤回权的表述。版本串 bump 到 20261216b，合并后线上核对发现德语结构化数据文件删除句重复，另开小修复批去重并 bump 到 20261216c。三语校验脚本全绿，警告只剩原有三条数字措辞差异。

## 2026年12月16日 无文件询价入口

改了什么：第二张入口卡改为三语明确文案，中文为没有文件发照片询价，德语和英语同步。点击后直达询价区，自动预选只有照片没有模型，显示设备和关键尺寸和数量三项清单，并聚焦零件描述。询价摘要和手机底部栏不再给无文件需求套用默认重量和时长算出的估算价，统一写照片审图后报价。无文件询价也不再带入虚构的单件重量和打印时长和喷嘴字段。
为什么改：原来入口只写零件坏了买不到，点击后先进入估算器。没有文件的访客要猜重量和时长，摘要还会出现看似精确的价格，容易误解也降低询价意愿。
怎么改：基于 main 323313a，只改 index.html 入口文案和询价引导和摘要口径。沿用现有语义色令牌，深浅模式正文对比均达标。不改任何价格和优惠条件和发送逻辑。首件优惠仍限可直接打印文件，照片询价会自动取消首件勾选，避免混淆。
如何验证：页面脚本语法检查通过，结构化数据解析通过，三语新文案齐全，价格文字计数改前改后一致。未做真机截图，合并前请看对照图，合并后用手机刷新确认入口和清单显示。

## 2026-12-15 自测流量排除加固

改了什么：自动化浏览器不再计数，预览域名不再计数，标记参数用后自动从地址栏清除。
为什么改：未标记的代理检查仍会进入报表，标记链接若被转发还会误伤真实访客。
怎么改：首页内联统计逻辑同步加固，不改价格与询价逻辑。
如何验证：脚本语法检查与排除逻辑模拟；合并后线上抓取复核，真机标记仍需每个浏览器各做一次。

## 2026-12-15 — 配色系统落地：两层 Token + 删死层（SOP v2.1 §4.1）

- 改了什么：`index.html`、`impressum.html`、`datenschutz.html` 建立两层 Token——基础层橙 50–900（500=`#d35400`、600/700=`#b94709`、300 暗底字 `#ff9e59`，OKLCH 生成、每级定用途）、中性 13 级（浅端暖纸、深端工业冷灰，正文近黑不用纯黑）、功能绿/红/黄/蓝各 4 级（浅底/暗底/标准/深色，色相与橙错开、图标+文字双通道）；语义层 `--text-primary`、`--btn-primary-bg` 等，页面只调语义。无辅助色（单主色+中性，橙只做 CTA/图标/边框）。近橙硬编码（`#e85d04/#f48c06/#ffb37a/#ffaf75` 等）全部收敛，站内唯一 hex 只剩基础层 38 个登记值（favicon/下拉箭头 data URI 不能用 var()，用登记值）。顺修 D1：浅色模式询价区首件勾选标题 1.05:1 → 标题 14.21:1、说明 5.19:1（`.toggle` 自带浅卡文字色）；D3：深色模式主按钮/语言选中钮不再白字压浅橙 2.04:1，两模式统一深橙 `#b94709` 白字 5.29:1（hover 700、active 800 白字 7.42:1；500 白字仅 4.17:1，故带字按钮比色阶用途深一级，500 留作大面积品牌填充）。暗区内嵌元素（summary 错误提示、必填星号、移除文件、直达链接、picker）文字/边框随暗底翻转；次级触控（语言钮、菜单、range、动画开关、链接摘要、示例钮）补齐 SOP §5 的 44px；成功提示改绿（原橙色勾），状态改信息蓝，成型检查 ✓/△/✗ 用绿/黄/红。
- 为什么：owner 2026-12-15 提供配色系统笔记并入 SOP §4.1，要求三站按四大色系+两层 Token 改造、禁止现编色值；3D 站此前 100 种 hex、四层 CSS 靠覆盖定胜负。
- 怎么改：基于 main `e52a697`（PR #47 合并后；旧 PR #46 冲突不合并、未触碰）。先删死层再改色：三处 `:root`（基础/Workshop/v2）与 motion `:root` 合并为一处，删除被覆盖的按钮/徽章/卡片/焦点蓝等死声明，CSS 规则 603→551 条、同选择器重复 203→161 处、`!important` 7→1 处（仅 reduced-motion），新增选择器仅暗区翻转 3 处。不改价格（€9.90/€15 逻辑与文案计数不变）、不改三语文案、不改布局尺寸；`planetary.js?v=` bump 到 `20261215j` 防混版（JS 文件本身未改）。
- 如何验证：静态核查——hex 清单（100 种→38 种且全在基础层）、var 引用无未定义、括号平衡、价格/三语键计数改前改后一致；对比度公式复算（正文/辅助/按钮/D1/D3/功能色均 ≥4.5:1，焦点环 ≥3:1）。未验证：真机渲染与深浅模式切换观感（本地不运行仓库代码，对比图为示意渲染、非真机截图），合并后 owner 手机刷新确认。

## 2026-12-15 — 首屏橙按钮一行 + 深橙白字对比

- 改了什么：英文首件按钮文案缩短为 “Request first part”（原 “Request first-part offer” 在手机两列布局折两行）；首屏双按钮强制一行不换行，≤400px 字号 13px；主按钮改深橙 #b94709 白字（原深色模式浅橙 #ff9e59 白字对比 2.04:1，新对比 5.29:1）。
- 为什么：owner 真机截图指出橙按钮不好看且分成两行；浅橙白字对比不足。
- 怎么改：基于 main 3817a35；只动 index.html 现有规则与英文词典一词，不改价格、优惠条件、询价逻辑、三语文案口径；内联样式无 JS 改动故不 bump 版本串。冲突的旧 PR #46 不合并。
- 如何验证：三语文案长度与 320/360/390px 两列宽度推算一行；对比度公式复算 5.29:1；改前/改后对照图交付。未验证：owner 真机刷新观感（合并后确认）。

## 2026-12-15 — 统一德语欧元展示

- 改了什么：`index.html` 的德语首件优惠、常规估算、价格卡、阶梯表及询价摘要统一为金额在前、欧元符号在后，示例 9,90 €、15–17,50 €。中文与英文延续 € 在金额前。
- 为什么：首件优惠与常规估价原来采用两种排版，容易让人以为口径不同。
- 怎么改：静态价格和动态估算共用金额格式，德语小数用逗号，金额与符号之间不换行。不改金额、取整规则、优惠、表单或支付。
- 如何验证：以 main d8b45bb 为基线；i18n 与 planetary 检查，以及 Chromium 360/1280 px 三语布局和询价摘要回归。未发送实际询价。

## 2026-12-15 — 上线 €9.90 首件优惠，取代首单八折

- 改了什么：`index.html` 首屏突出每位新客户第一件 50 g 及以下的简单 PLA/PETG 件 €9.90（有可打印文件，Wedding 自提）；删除原首单八折及示例折后价。保留常规 €15 下限、普通估算和批量阶梯。
- 为什么：让新邻居一眼看见明确入口，且不把图纸重建、加急、邮寄或不适用的估算误写成优惠价。
- 怎么改：中／德／英独立首件卡，询价按钮只勾选优惠意向并跳到估算／文件入口，不提交也不自动折价；询价摘要转交优惠意向，审图后书面确认。无新运行依赖，不改文件上传、付款或其他优惠。
- 如何验证：以 main 05cec53 为基线并保留备份分支；i18n 与 planetary 检查通过，Chromium 360/1280 px 三语六组验证首屏、按钮、报价和询价意向。测试不提交客户询价，真实成交留待业务验证。

## 2026-12-15 — 分享图 og:image 补全 alt/type

- 改了什么：index.html 现行 og:image（assets/planetary.webp）补 og:image:type 与 og:image:alt、twitter:image:alt。
- 为什么：IG bio 链接列表要显示缩略图；本页已有 og:image/twitter:image，缺类型与替代文本，补全后抓取更稳。
- 怎么改：基于 main 3ee3cc9、无在开 PR；只动 index.html head 与本文件，不改可见文案/价格/布局，无 JS/CSS 改动故不 bump 版本串。
- 如何验证：og:image/twitter:image/type/alt 各一份；合并后线上抓取 head 复核，IG 缩略图由平台缓存刷新后显示（owner 手机确认）。

## 2026-12-15 — 估算器结果区加示例锚点（转化）
- 改了什么：估算结果区首单行下方加一行三语示例「PETG 支架约 45 g / 3 h → 约 €25–32，首单约 €20–26。没有文件？照片 + 尺寸即可审图。」（de/en 同步 rExample 词典）。planetary.js ?v=20261215i。
- 为什么：竞品（2026-12-15 检索 3ddruckberlin.org / 3dbaeckerei.de）上传即出价并列示例价（如 45 g PETG 支架 €18.15 含税）；我方默认滑杆最低时结果区无具体量级，访客不知 €15–35 锚点对应什么件。示例把溢价（工程师审图+首单 −20%）讲清，不改价。
- 怎么改：基于最新 main 0061500（PR #43 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价公式/布局/法务。
- 如何验证：示例数值按现行公式复算（PETG 45 g/3 h/1 件：材料 €2.03+机时 €17.75+setup €8=€27.78，区间 €25.00–31.94，首单 €20.00–25.55，与文案一致）；rExample 三语齐（4 处含 HTML 默认文案）；内联脚本 node --check。未验证：owner 真机 390px 观感（合并后刷新确认）。

## 2026-12-15 — 估算器默认数值保持最低
- 改了什么：重量/时长/数量滑杆初始值改最低（5 g / 0.5 h / 1 件，原 45 g / 3 h / 1 件）；移除文件无手动快照时回退最低；草稿恢复不再带回旧滑杆值（联系方式等草稿仍恢复），刷新打开始终最低。上传文件自动估算填值、手动调整、恢复手动快照不变。重量/时长提示三语改「上传文件自动估算」口径。planetary.js ?v=20261215h。
- 为什么：owner 2026-12-15 截图无文件时显示 65 g / 2.5 h / 2 件（草稿恢复旧值），要求默认数值保持最低。
- 怎么改：基于最新 main 6629e67（PR #42 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价公式/布局/法务。
- 如何验证：三滑杆 value=min、initControls 与无快照回退均为最低、草稿恢复无 fWeight/fHours/fQty 读取；内联脚本 node --check 通过。未验证：owner 真机刷新观感（合并后刷新确认最低）。

## 2026-12-15 — 拖拽上传：全页拖入 + 高亮，复用解析
- 改了什么：文件可直接拖到页面任意位置（不只上传框）：拖入时全屏遮罩「松开鼠标，文件即被接收」+ 上传框橙色高亮，松手即接收并复用既有 chooseFile 解析/校验/估算/预览（格式、25 MB、空文件校验不变，多文件取第一个）；window 级 preventDefault 阻止浏览器把拖入文件当页面打开。上传框文案三语改为「拖拽文件到这里或点击选择…」，遮罩文案三语。发送中（busy）拖入不换文件。planetary.js ?v=20261215g。
- 为什么：owner 2026-12-15 问「没有办法使用拖拽吗，我直接把文件拖进去，必须要上传吗」——此前只有上传框 drag-over 高亮样式、没有 drop 接收逻辑，拖到框外浏览器会直接打开文件。
- 怎么改：基于最新 main dbbf08b（PR #41 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价/布局/法务。
- 如何验证：内联脚本 node --check 通过；dropHint 三语齐、chooseFile 复用同一入口。未验证：owner 真机拖拽手感（合并后刷新拖一次确认）。

## 2026-12-15 — 上传即查 X2D 成型范围（换轴/斜放/超限分件）
- 改了什么：STL/3MF/STEP 解析后按单件包围盒（3MF 按顶层 item、STEP 按实体、多件摆盘总尺寸不误报；STL 无单件拆分按整盘包围盒）与 X2D 成型范围比对，预览下方三语显示结果：✓ 在主喷嘴范围 256 × 256 × 260 mm 内（双喷嘴 235.5 × 256 × 256 mm 放不下时另注单色可打）；△ 只能斜放/对角放（矩形旋转扫描判定，含竖直倾斜）并提示报价前确认方向与支撑；✗ 超限报单件尺寸、约超多少 mm、斜放也不够，并建议分约 N 件拼接（接缝/强度报价前评估，与 FAQ 分件口径一致）。切片文件（.gcode.3mf）按工具路径绝对坐标 lo/hi 直接比对（不只比跨度），超限提示按 X2D 重新切片或发文件评估。检查结果同步写入询价摘要与 build_volume_fit 字段。估算 outside 判定改用同一检查（斜放可打不再误报超范围、多件摆盘不再误判）。planetary.js ?v=20261215f。
- 为什么：owner 2026-12-15 要求上传检查是否超 X2D 打印体积，含旋转摆放、超限提示超多少与能否分件斜放，正常显示在范围内。
- 官方体积来源：Bambu Lab 官方规格页 https://bambulab.com/en/x2d/specs ，2026-12-15 09:01 CET 核验（页面抓取 2026-12-15 08:01 UTC，页面未标注更新日期）：Main Nozzle 256×256×260 mm、Auxiliary/Dual Nozzle 235.5×256×256 mm。FAQ 既有 256 × 256 × 260 mm 口径与官方一致。
- 怎么改：基于最新 main fc08369（PR #40 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价/布局/法务。
- 如何验证：判定函数用例——100×50×20 axis、260×250×250 换轴 axis 且双喷嘴放不下、300×20×20 斜放 diag、743×304×50 over 超 483 mm 三维分段约 6 件、400×10×10 长杆空间对角 diag、500³ over 分约 8 件、256×256×260 边界 axis、18 件小件摆盘 axis 不误报；内联脚本 node --check 通过；pvFit 为块级 overflow-wrap:anywhere、13.5px，360px 长德语词可断行（无本地浏览器截图，真机观感合并后刷新确认）。两个独立子代理双查见 PR 说明。


## 2026-12-15 — STEP 自动预估：体积×密度×（壁厚+15% 填充）
- 改了什么：STEP/STP 此前只预览不估算（显示「无法自动估算」手动填）。现 STEP 网格解析同步累计全网格体积与表面积（减包围盒原点防浮点消减、逐实体取绝对值防镜像绕序抵消），与 STL/3MF 统一走壁厚+填充模型：壳体=表面积×壁厚（1.2 mm，0.8 喷嘴 1.6 mm，封顶实体体积）+ 内部 15% 填充，重量=材料体积×材料密度（7 种材料密度表），时长=材料体积÷喷嘴流量（0.4/0.6/0.8 = 12/22/34 cm³/h，按切片实测标定，替代旧统一 /18 与 35% 实心规则；无面积时回退 35%）。STL（worker+主线程）与 3MF（worker+主线程）同步新增表面积累计；3MF/STEP 多件按件数均分单件值、数量同步。材料或喷嘴切换时已应用的估算自动重算回填（手动改过滑杆则不覆盖；解析期间手动改值也不再被自动估算覆盖）；切换后超范围（>400 g/>24 h）自动恢复手动值并标待确认；加载中显示解析中而非「无法自动估算」。estSub/tb1/onlyStl/rough 三语更新为 STL/3MF/STEP 自动估算口径。planetary.js ?v=20261215e。
- 为什么：owner 2026-12-15 实测 STEP 文件无预估，明确「可以通过体积、不同材料密度、填充率默认 15% 来算」。
- 怎么改：基于最新 main 0d7e66d（PR #39 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价/布局/法务。
- 如何验证：60×40×16 mm 盒 PETG 模型值 13.92 cm³/17.7 g（切片实测 16.1 g，+10% 粗估内），时长 0.63 h 取整填 0.5 h（切片 21 min）；薄板壳体封顶近实心；内联脚本语法通过；两个独立子代理双查（首轮指出手动覆盖竞态、STEP 原点/绕序、outside 残留、时长标定、loading 文案矛盾，均已修复终查）。未验证：owner 真实 STEP 文件真机观感（合并后刷新用原文件试）。

## 2026-12-15 — 大模型预览不碎：全量渲染 + 顶点聚类简化 + 双面光照
- 改了什么：①渲染上限 PV_MAX_TRIS 60,000→300,000，解析保留上限 PV_PARSE_TRIS=1,500,000（worker 与主线程回退的 STL/3MF/STEP 同步）；owner 的 198,244 三角 3MF 此前每 4 个三角只画 1 个（stride 抽面），表面全是洞、内部背面透出来成碎块，现全量绘制。②超过 300,000 三角不再抽面，改顶点聚类（网格量化合并邻近顶点、丢退化面、法线重算），表面保持闭合的实体感；pvGeom 改预分配 Float32Array。③双面光照：片元着色器用 gl_FrontFacing 翻转背面法线，开口壳/镜像件/内部面不再近黑碎片；故意不做背面剔除（开口/反向绕序壳体旋转时会消失），深度测试 LEQUAL。④深度范围收紧：near/far 由 0.1/100 改为随距离 pvDist-2.1/pvDist+2.6（模型半径≈1.73），消除共面 z-fighting 碎闪。planetary.js ?v=20261215d。
- 为什么：owner 2026-12-15 实测大 3MF（18 对象、198,244 Dreiecke）预览「还是会碎」。
- 怎么改：基于最新 main 4ad7516（PR #38 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价/文案/布局。
- 如何验证：合成 18 盒 194,400 三角全量输出 583,200 顶点、down=false（约 70 ms）；653,400 三角聚类输出 157,680 三角 ≤300,000 上限、down=true（约 370 ms）；球面 420,000 三角聚类输出 251,370、体积 4.189 完整不截断（复查指出旧 5 轮收敛会在 350k–700k 均匀网格按文件顺序截断缺块，已改：初始格距按抽样平均边长、最多 20 轮且每轮至少放大 1.4×、绝不取前 N 截断）；立方体回归 12 三角不变；内联脚本语法解析通过。未验证：owner 真实文件真机观感与低端手机帧率（合并后刷新用原文件试）。

## 2026-12-15 — gcode.3mf 显示模型样子（内嵌 plate 缩略图），不显示路径
- 改了什么：切片文件（.gcode.3mf）信息卡上方新增模型图：解析器（worker+主线程回退）按盘提取文件内嵌的 Bambu/Orca 渲染缩略图（优先 Metadata/plate_N.png，依次 plate_N_no_light/plate_no_light_N/top_plate_N/top_N/plate_N_small，回退 Auxiliaries/.thumbnails/*.png），校验 PNG 签名与 ≤8 MB，Blob URL 本地显示、多盘并排；无头切片的空白缩略图经像素均匀度检测自动隐藏、只留信息卡。重量/时长自动填与材料同步不变，普通 STL/3MF/STEP 网格预览与全自由旋转不变。同批：材料卡内边距加大（22px/移动 20px）、徽章 flex 收缩+任意断行防德语长词贴边溢出；全站三语喷嘴术语统一 Wolframkarbid-Düse / 碳化钨喷嘴 / tungsten carbide nozzle（Hartmetall 清零）。planetary.js ?v=20261215c。
- 为什么：owner 2026-12-15 明确「需要显示这个文件的样子，但是不需要显示路径，模型必须要显示出来」；外轮廓重建需画路径且糊，内嵌缩略图是切片软件渲染的模型原图，可靠且零路径。
- 怎么改：基于最新 main 7acbcc8（PR #37 合并后，无在开 PR）；只动 index.html + CHANGELOG.md。
- 如何验证：合成 gcode.3mf（空 model、2 对象、plate_1.png、40 g/4800 s PETG）worker 返回 slicedOnly、thumbs 1 张 PNG 签名正确、size/objects/sliced 不变；内联脚本 node --check 通过。未验证：owner 真实文件真机模型图观感（合并后刷新用原文件试）。

## 2026-12-15 — gcode.3mf 不画打印路径，只显示信息卡
- 改了什么：切片文件（.gcode.3mf）不再 WebGL 画挤出路径（此前 166,293 条路径降采样 9 万段不透明橙线全层+填充叠画，糊成碎块）；改为信息卡：标题「Geschnittene Datei / 切片文件信息 / Sliced file」、尺寸、零件数、单件重量/时长、材料三语，隐藏 canvas 与旋转提示。解析器（worker+主线程回退）只累计路径包围盒算尺寸、不再存/传线段数组；slice_info 重量时长自动填估算与材料同步不变；询价摘要仍记 toolpath_count。普通 STL/3MF/STEP 网格预览与全自由旋转不变。planetary.js ?v=20261215b。
- 为什么：owner 2026-12-15 实测路径预览显示碎/糊，明确「不需要显示路径，只显示尺寸重量时间信息卡」。
- 怎么改：基于最新 main 768e13b（PR #36 合并后）；只动 index.html + CHANGELOG.md。
- 如何验证：合成 gcode.3mf（空 model、2 对象、40 g/4800 s PETG）worker 返回 slicedOnly、size 100×50×29.6、objects=2、无 lines 数组；内联脚本 node --check 通过。未验证：owner 真实文件真机信息卡观感（合并后刷新试）。

## 2026-12-15 — 3D 预览全自由旋转（四元数 trackball）
- 改了什么：预览拖动由 yaw/pitch 欧拉角（pitch 钳制 ±1.4 rad≈±80°，看不到正上/正下、不能翻面）改为四元数 trackball：任意方向拖动可完整翻转看底面，翻过 90° 后拖动方向不反转；初始视角与旧版逐像素等价（yaw .7/pitch .5），双击复位、自动旋转、捏合/滚轮缩放不变。STL/3MF/gcode 线框预览共用同一逻辑。
- 为什么：owner 2026-12-15 问旋转角度是否有限制并要求改全自由旋转。
- 怎么改：基于最新 main 2d52853（PR #35 合并后，无在开 PR）；只动 index.html + CHANGELOG.md。
- 如何验证：四元数初始矩阵与旧欧拉矩阵最大差 1e-16；模拟上下拖 180° 可翻面、再拖 180° 回正；10000 次拖动后四元数范数仍为 1（每步归一化）；内联脚本 node --check 通过。未验证：owner 真机拖动手感（合并后刷新试）。

## 2026-12-15 — gcode.3mf 切片文件预览/估算修复 + 询价类型文案改清楚
- 改了什么：①Bambu/Orca 切片文件（.gcode.3mf）此前识别零件数但预览黑屏、重量时长要手动填：根因是切片文件 3D/3dmodel.model 为空（无网格），只有 Metadata/plate_N.gcode + slice_info.config + plate_N.json。worker 与主线程回退解析在网格为空时改走切片路径：解析 plate gcode 挤出路径（M82/M83、G90/G91、按 plate json bbox 过滤 prime/擦拭线，降采样至 9 万段）以 WebGL 线框可旋转预览；slice_info.config 的 prediction/weight 按零件数均分自动填单件重量/时长滑杆并自动应用估算（可一键恢复手动值），材料类型与站内材料匹配时同步选中；新增 mfSliced/pvInfoLines 三语提示。普通项目 3MF 网格路径不变。②询价类型文案改清楚：德语「Nur Foto, kein Modell – ich konstruiere es neu」、中文「只有照片、没有模型——我重新建模」、英文「Photo only, no model — I remodel it for you」（估算器与询价单两处下拉同步）；有文件选项补 3MF。planetary.js 版本串 bump 至 ?v=20261215a。
- 为什么：owner 2026-12-15 实测上传「4x V2 lang PETG.gcode.3mf」显示 4 Objekte erkannt 但 Vorschau 黑屏报错；且指出「Ersatzteil-Rettung (ohne Datei, CAD nötig)」自相矛盾看不懂。
- 怎么改：基于最新 main efb8751（PR #34 合并后，无在开 PR）；只动 index.html + CHANGELOG.md；不改价/布局/法务。
- 如何验证：合成 gcode.3mf（空 model、4 对象 bbox、slice_info 40 g/4800 s、PETG）复现旧版 empty3mf 黑屏，新版 worker 返回 80 段路径、objects=4、size 140×10×4、sliced weight=40/seconds=4800/material=PETG（单件 10 g/0.33 h，滑杆取整 10 g/0.5 h）；普通网格 3MF 立方体回归 cc=1、objects=1 不变；内联脚本语法检查通过；新文案三语 grep 核对、旧矛盾文案 0 处。未验证：owner 真实文件真机预览观感（合并后刷新用原文件试一次）、多盘切片文件。

## 2026-12-14 — 服务区文案只写 Wedding，去掉 Moabit（owner 偏好）
- 改了什么：全站三语文案自提/服务区由「Wedding / Moabit」统一改为只写「Wedding」：index.html 的 meta description、og:description、三语 labels 与静态 hero/流程/页脚、metaDesc 词典、JSON-LD ProfessionalService areaServed 移除 Berlin-Moabit（保留 Berlin-Wedding 与 Berlin）；impressum.html、datenschutz.html 三语 foot1 与 impressum 业务描述同步；tools/check-i18n.mjs 专名白名单移除 Moabit；planetary.js 版本串 bump 至 ?v=20261214d 防缓存混版。摄影站同批核查无 Moabit，未改。nebenan 商家资料包同步去掉 Moabit（不在本仓）。
- 为什么：owner 2026-12-14 21:40 明确「不要一直加 Moabit，就是 Wedding」，记为长期文案偏好：对外只写 Wedding。
- 怎么改：基于最新 main 65c4952（PR #33 合并后，无在开 PR）；定点替换三语字符串，未改价格/布局/表单/法务实质内容。
- 如何验证：本地 grep -i moabit 现行页面与工具 0 处（仅本文件历史条目保留当时记录）；JSON-LD 解析通过；check-i18n 与改动前对比。未验证：合并后线上页面与真机视觉（待 owner 合并后刷新）。

## 2026-12-14 — 法务页运营者地址更新（待撤回确认后合并）
- 改了什么：`impressum.html` 与 `datenschutz.html` 的运营者/数据责任方地址由原转交地址服务改为运营者本人确认的私人地址（地址本身只写入两法务页，本记录不重复）；两页三语「更新日期/Stand/Last updated」同步至 2026-12-14；`index.html` 中 planetary.js 版本串 bump 至 ?v=20261214c 防缓存混版（法务页脚本与样式为内联，无外部版本串）。全仓文本复查：旧地址在现行页面已清零，仅本文件历史条目保留当时记录。
- 为什么：运营者决定法务页改用私人地址、撤回原转交地址服务；本 PR 先备好，待撤回确认后再合并上线，避免法务页地址与实际收信安排脱节。
- 怎么改：基于最新 main d7f7a63（PR #32 合并后，无在开 PR）；定点替换两法务页地址块与三语日期、index 版本串，未改价格/文案/布局/表单。
- 如何验证：本地 grep 旧地址关键词，现行页面 0 处、仅 CHANGELOG 历史条目有记录；新地址在两法务页各 1 处、其他文件 0 处；三语日期逐项核对；内联脚本语法检查通过；check-i18n 结果与改动前一致（既有 1 项 document.title 绑定失败，非本次引入）。未验证：合并后线上页面（待撤回确认合并后复查）。

## 2026-12-14 — Spree3D 审计派单执行：3MF 自动估算/hero 信任条/FAQ 三条（owner 指令）
- 改了什么：①3MF 浏览器解析自动填估算区间：worker 与主线程回退的 3MF 预览解析在遍历网格时同步累计带符号体积（组件变换后、按网格实例取绝对值），返回总体积 cc；pvShow 对 3MF 按零件数均分单件体积写入 shape 并自动 applyEstimate（重量/时长滑杆自动填、区间立即显示，可一键恢复手动值）；整盘包围盒不触发成型尺寸拦截（plate 标记）；estPending 改为仅 STEP 手动确认；estSub/onlyStl 文案改 STL+3MF，新增 mfEst 三语提示。②hero 信任条：hero-note 下新增四枚胶囊（STL/3MF 本地估算区间、文件不转交第三方、审图后书面报价、我的问题免费重打）三语，移动端两列换行。③FAQ 新增三条三语：超成型尺寸分件拼接（256×256×260）、户外材料（ASA 首选/PETG 次选/PLA 不建议）、文件留存与删除（本地解析不上传、下载链接 7 天失效、留档可随时要求删除）；JSON-LD FAQPage 同步至 13 条（德语逐字一致）。planetary.js 版本串 bump 至 ?v=20261214b。
- 为什么：Spree3D 全站审计（2026-12-14 21:17 CET 实测）对方胜在即时绑定价、首屏信任条、FAQ 深；我方此前 3MF 只能数零件、重量时长手动填，hero 信任信号埋在长句里，FAQ 缺超尺寸/户外/文件删除。不改价、不公开家庭地址、不抄竞品文案；区间非绑定、审图后书面报价口径不变。
- 怎么改：基于最新 main 5b57f9b（PR #31 合并后），无在开 PR；GitHub API 文本编辑 index.html + CHANGELOG.md，攒批一次推送开一个 PR，不擅自合并。
- 如何验证：合成 3MF（60×40×16 mm 盒，deflate）经 worker 解析 cc=38.4 精确、objects=1、size 正确；PETG 估算重量 17.1 g 对竞品同文件真实切片 16.1 g 偏差 6%（±20% 内）；时长沿用 STL 粗估模型（实体体积 35%/18 cm³·h），简单盒估 0.75 h 对切片 0.35 h 偏保守，未校准；JSON-LD 解析通过、FAQPage 13 条与德语词典逐字一致；新 data-t 键（tb1–tb4/d11–d13）三语 labels 齐全；内联脚本 node --check 通过。未验证：真机视觉与真实 Bambu 3MF 多盘文件（合并后 owner 刷新、用真实文件试一次确认）、Search Console 富结果。

## 2026-12-14 — 学竞品优化：关键词标题/FAQ 深化/结构化数据/信任微文案（owner 指令，先分析后执行）
- 改了什么：title/meta description/og 关键词前置（德语静态值「3D-Druck Berlin-Wedding: Ersatzteile & Kleinserien, Preis schätzen | Wedding 3D Print」，中/英经 labels 词典 title/metaDesc 随语言同步 document.title 与 meta/og）；FAQ 新增两条三语：文件隐私（仅用于审图/报价/打印、未经同意不转交、预览本地解析、留档复购可要求删除，不承诺自动删除）与区间/最低 €15 说明（支撑/方向/后处理审图后定准；€15 覆盖审图/上机准备/后处理）；JSON-LD 改 @graph：ProfessionalService areaServed 细化 Berlin-Wedding/Berlin-Moabit/Berlin + FAQPage 10 条（德语，与页面 FAQ 逐字一致）；估算器结果框加信任微文案（24h 回复/审图后书面报价/出货前照片，hero 已有 24h 不重复加）；估算器副标题明示现有能力：STL 浏览器估算重量/时长并自动填入、区间立即显示（3MF/STEP 仍手动确认，未做半成品）；planetary.js 版本串 bump 至 ?v=20261214a。
- 为什么：竞品 spree3d.de 实测（2026-12-14 21:02 CET）标题关键词前置+利益点、首屏信任条、价格逻辑透明、FAQ 深（文件隐私/价格绑定等）；我方优势（工程师审图/CF 材料/STEP/三语/价格锚点）此前未在标题与 FAQ 充分呈现。不改价、不公开家庭地址、不抄竞品文案；区间非绑定、审图确认口径不变。
- 怎么改：基于最新 main 901cda3；推送前复查发现并行 PR #29（标题后缀 Wedding 3D Print），本 PR 已对齐其站名信号（后缀 Wedding 3D Print、og:site_name/twitter:title/application-name、JSON-LD name/alternateName + WebSite 节点），为其超集，合并时二选一或先合 #29 再 rebase，避免覆盖；GitHub API 文本编辑 index.html + CHANGELOG.md，攒批一次推送开一个 PR，不擅自合并。
- 如何验证：JSON-LD 解析通过且 FAQPage 10 条与德语词典逐字比对一致；新 data-t 键（d9/d10/trustNote）三语 labels 齐全；内联脚本 node --check 通过；无家庭地址字符串。未验证：真机视觉（合并后 owner 刷新确认）、Search Console 富结果（上线后观察）。
- 后续派单（未并入本 PR）：3MF/STEP 自动估重量/时长——3MF 需 worker 内解析网格体积（含组件变换）并用切片样本校准时长模型，STEP 需确认现有内核能否导出体积；验收为样本文件与 Bambu Studio 重量/时长偏差 ±20% 内、失败回退手动；成本约一个 agent 会话（含测试），无基础设施费用。服务端真实切片绑定价需后端上传/算力/运维与隐私方案，现阶段不建议。

## 2026-12-14 — 标题后缀修复：Wedding 3D Print（owner 发现 Google 收录标题带 Photography）
- 改了什么：index.html 静态 title 改为「3D-Druck in Berlin-Wedding | Wedding 3D Print」；og:title 同步，新增 og:site_name、twitter:title、application-name（均为 Wedding 3D Print）；JSON-LD ProfessionalService name 改 Wedding 3D Print（alternateName Wedding 3D）并新增 WebSite 结构化数据（name Wedding 3D Print）；JS 三语 document.title 改为「<三语标题> | Wedding 3D Print」（de 3D-Druck in Berlin-Wedding / zh 柏林工程件打印 / en 3D printing in Berlin-Wedding）。
- 为什么：Google 收录标题显示「3D printing in Berlin-Wedding - Chenshun Weng Photography」。核实仓库内无 Photography 字样，原 title 为「Wedding 3D · …」且无 og:site_name，Google 以主域摄影站站名作后缀重写标题。补齐站名信号后后缀应为 Wedding 3D Print。
- 怎么改：基于最新 main 901cda3，无在开 PR；只动 index.html 与 CHANGELOG.md，纯元数据，不改文案/价格/布局；内联脚本随 index 更新，无版本串。
- 如何验证：本地断言新 title/og:site_name/twitter:title/WebSite JSON-LD 存在且无 Photography；合并后线上抓取核对。Google 标题需重新抓取后才更新，非即时。

## 2026-12-14 — 德语长词/贴边整页审计修复（owner 截图）
- 改了什么：喷嘴指标标签列 52px→80px 且标签 nowrap（Festigkeit 不再断成 Festigkei/t）；材料徽章允许换行居中、max-width 100%、mat-top 加 gap 与 flex-wrap（Standard · Empfehlung 等不再贴边）；整页正文/标题/卡片/表格启用 hyphens:auto（html lang 随语言）+ overflow-wrap:break-word 兜底，覆盖 body 的 overflow-wrap:anywhere 任意断字；卡片/step/entry 内边距统一 24px（移动 18px），流程区长词（Nachbestellungen 等）不再顶边。
- 为什么：owner 桌面截图三处：Festigkeit 断字、材料徽章贴边、流程卡正文贴边。根因 body overflow-wrap:anywhere + 无连字符断词 + 标签列过窄 + 徽章 nowrap。
- 怎么改：基于最新 main 1048f76（PR #27 后），无在开 PR；index.html 末尾追加覆盖 CSS，纯排版，不改文案/价格；语言 URL 化与 selftest 排除未动；内联 CSS 随 index 更新，无版本串。
- 如何验证：几何计算（标签列 80px > Festigkeit 约 66px；徽章可换行且卡内边距 24px）；三语标签/徽章文本逐项核对；合并后线上抓取核对新 CSS。未验证：真机截图（owner 刷新确认）。

## 2026-12-14 — UI 分析师第一批：语言 URL 化（owner 批准）
- 改了什么：三语言落到 URL（建议 2.1 参数方案）：启动优先读 ?lang=（其次 localStorage、浏览器语言、默认 de）；切换语言同步地址栏（de 为默认无参数，zh/en 带 ?lang=，保留 selftest/utm 等其他参数）；html lang 与 canonical 随语言更新；head 加 hreflang de/zh-Hans/en/x-default 四条；sitemap.xml 加三语 URL 与 xhtml alternate。gc-opt-out 自测排除逻辑未动。
- 为什么：此前语言只存 localStorage，中文/英文链接无法分享、Google 只收录一种语言。
- 怎么改：基于最新 main f0710fd，无在开 PR；GitHub API 文本编辑。无文案/价格变更。
- 如何验证：语言选择逻辑 stub 4 例全过；sitemap XML 解析通过；合并后线上抓取核对 hreflang 与 ?lang= 代码。未验证：Search Console 抓取（上线后观察）。

## 2026-12-14 — GoatCounter 自测排除（owner 批准）
- 改了什么：index.html 内联统计块补统一 opt-out 入口：?selftest=1 或 utm_source=selftest 写入 localStorage 标记（gc-opt-out 及三站旧键，同域共享），当次与此后页面/事件（track/询价事件经 window.goatcounter，未加载即零发送）均不发送；?selftest=0 清除。DNT/GPC 逻辑保留。
- 为什么：自测流量污染三站统计，3D 站原只有无入口的 gc-optout 检查。
- 怎么改：基于最新 main fddf48d，无在开 PR；GitHub API 文本编辑。内联脚本随 index.html 更新，无版本串问题。
- 如何验证：本地 stub 三态断言；合并后线上抓取 index.html 核对 optKeys。无可见 UI/文案变更。

## 2026-12-13 — 首单区间带入询价摘要与收件字段

- 改了什么：calc() 把首单区间存入全局 lastFirstRange；询价摘要在普通估算行后加首单行（三语 firstOrder 文案）；收件字段新增 first_order_estimate_eur（首单区间+三语资格待核后缀），原 estimate_eur 不变；planetary.js 版本串 bump 至 ?v=20261213d。
- 为什么：客户看到首单价来询价，报价人此前只收到普通区间，首单资格无从核对、易生价差争议（BIBI 17:30 建议，巡查规格核实）。
- 怎么改：基于最新 main 0debf3b 定点修改 index.html，不改价格公式、不承诺首单资格，文案一律带资格在报价时确认。
- 如何验证：数值用例 PETG 50g/3h 普通 €25–32、首单 €20–26 复算通过；€15 最低价边界首单单值 €15；内联脚本 node --check 通过；合并后线上抓取核对。

## 2026-12-13 — hero 优势行词典同名键覆盖修复

- 改了什么：第二套数组词典 heroNote 改为优势行与照片评估句合并版（三语），T 词典 heroNote 同步同一文案；planetary.js 版本串 bump 至 ?v=20261213c。
- 为什么：PR #23 只改了 T 词典，第二套数组词典同名键应用在后覆盖优势行，线上 hero 仍显示旧句。
- 怎么改：基于最新 main ae6f070 定点修改 index.html 两处 heroNote，不丢 24h 回复与照片评估信息。
- 如何验证：grep 两处三语一致；内联脚本 node --check；合并后线上抓取 hero 三语核对。

## 2026-12-13 — 估算器机时系数 −25% 对齐市场 + 优势文案强化

- 改了什么：估算器机时系数 €7/h 降至 €5.25/h（−25%），对齐柏林同类单件 €10.59–35 市场区间；首单 −20% 保留并与新价叠加，€15 最低收费兜底不变。hero 优势行三语强化：工程师审图、工程材料齐全、Wedding/Moabit 预约自提、24 小时内回复。planetary.js 版本串 bump 至 ?v=20261213b 防混版。
- 为什么：市场调研显示原估算比同类贵约 40%，高锚点吓跑询价、首单优惠救不回第一印象；优势在审图与材料而非廉价代打，文案须在首屏讲清。
- 怎么改：基于最新 main e7619ef 定点修改 index.html 机时系数与 heroNote 三语词条；材料费、开机费、批量折扣、急件/CAD 口径不变。
- 如何验证：公式核算示例（PETG 50g/3h/1件）区间约 €25.20–32.20、首单约 €20.16–25.76；grep 核对新系数与三语优势行；合并后线上抓取核对。真机手感待 owner 确认。

## 2026-12-13 — 估算器删分项明细 + 首单 −20% 钩子

- 改了什么：报价估算器删除材料/机时/审图开机费等分项明细行（三语词条、渲染代码与 breakdown 样式一并删除），只保留总价区间；说明改为总价含审图、材料与后处理，材料建议随审图报价一并说明。新增首单钩子：估算器显示「首单 −20%」价格区间（三语，新客户首单、审图报价时确认），首单价不低于 €15 最低收费，定位不破价。planetary.js 版本串 bump 至 ?v=20261213。
- 为什么：owner 指出材料 €1.50 与总价 €31 并列观感差、易被误读为暴利；分项成本不对外展示，总价口径更符合工程师审图定位。首单优惠降低首次询价门槛。
- 怎么改：基于最新 main c6d9c6e 定点修改 index.html 与本记录；估算公式与总价区间不变，首单价 = 区间 × 0.8 并以 €15 兜底。
- 如何验证：grep 确认 bMat/rBreak/breakdown 零残留；内联脚本 node --check 通过；合并后线上抓取核对首单文案与无分项。真机手感待 owner 确认。

## 2026-12-13 — 询价转化修复批（尼尔森审计）

- 改了什么：hero 首屏加「工作日 24 小时内回复」承诺（三语）；询价区加直达邮箱 mailto 入口（三语）；移动吸底条扩展到示例/材料/价格/流程区常驻；补 og:image/twitter:image 与 favicon。
- 为什么：尼尔森①状态可见/⑩帮助——24h 承诺原埋在询价区深处，首屏访客看不到；无直达联系方式，表单犹豫者无退路；吸底条只在估算/询价区出现，逛价格区时转化入口消失；分享无图降低 nebenan/社媒点击。
- 怎么改：labels.heroNote 三语追加、orEmail 新键、IntersectionObserver 观察区扩展、head meta。未改价格/公式/表单字段/校验。
- 如何验证：node --check 全站脚本通过；合并后线上抓取核对 og:image 与新文案。真机吸底条手感待 owner 确认。
# Wedding 3D 变更记录

## 2026-12-12 · 协作规则

更新 AGENTS.md，明确项目约束、发布检查和验证记录，减少重复工作。对照原维护要求检查文档，未修改业务代码，未做线上功能测试。

## 2026-12-12 · 法务链接尾巴清理

- 改了什么：`impressum.html` 页脚 Impressum 链接改指本站（模板复制时漏改）；`datenschutz.html` 正文跨站引用更新为指向本站 Impressum，删除「与摄影站共用」旧说法。
- 为什么改：三站法务链接全复查发现遗留。
- 怎么改：基于最新 main `197f113` 定点修改。
- 如何验证：本地 grep 无跨站 impressum 链接；合并后线上复查。

## 2026-12-12 · 本站 Impressum 页（不再跳摄影站）

- 改了什么：新增 `impressum.html`，与 Datenschutz 同款深色站风格（页眉 logo/导航/语言胶囊、深色页脚），中/德/英三语切换、语言与首页共享；内容含 § 5 DDG 运营者信息（c/o Adressgeber #2457）、联系邮箱、业务说明、§ 18 Abs. 2 MStV 内容责任、Kleinunternehmer § 19 UStG、价格估算口径、§ 36 VSBG、责任与版权。首页与 Datenschutz 页脚 Impressum 链接改指本站页面，Datenschutz 互链文案同步。
- 为什么改：用户指出 3D 站 Impressum 仍跳转摄影站共用页，法务页应对应本站风格。
- 怎么改：基于最新 main `0749cb9`，复用 Datenschutz 模板生成，未动首页其他内容；推送前核对远端 main 与未合并 PR。
- 如何验证：`tools/check-i18n.mjs` 全绿。未验证：合并后线上三语切换（合并后复查）。

## 2026-12-12 · Datenschutz 套站风格 + 三语切换

- 改了什么：`datenschutz.html` 重做为与首页一致的深色风格——深炭黑粘性页眉（立方体 logo、导航、中文/DE/EN 语言胶囊）、深色页脚（快速入口 + Impressum/Datenschutz 链接）、Archivo 字体与橙色强调；正文由德中双语同页混排改为三语切换，新增英文版，语言选择与首页共享 `w3d-lang`；德语版为准的声明保留。法务内容本身未改（责任方、托管、Formspree、文件上传 7 天、本地预览/CDN、GoatCounter、权利各节）。
- 为什么改：用户复查指出法务页应对应网站风格与语言；旧版是无页眉页脚、无语言切换的朴素文档页，与首页脱节。
- 怎么改：在最新 main `4f76123`（含行星齿轮整合批，已保留法务内容）上只改 `datenschutz.html` 与本记录，未动 `index.html`；推送前按 AGENTS.md 协作检查核对远端 main 与未合并 PR。
- 如何验证：`tools/check-i18n.mjs` 全绿；本地 HTTP 200。未验证：合并后线上三语切换与移动端页眉（合并后复查）。
## 2026-12-12 · 4∶1 行星减速器

- 原法兰螺栓与压盖同步移动，无法展示完整拆装。改为原生 WebGL 模型，六颗内六角螺栓分别旋出后拆下压盖、垫圈、行星架、底座、轴承和输入组件。三颗行星轮保留在齿圈中，按 18/18/54 齿数联动。为运动示意，齿形和配合未经生产验证。
- 18 秒循环，支持暂停、拖动和方向键。小屏限制分辨率和帧率，离屏停止绘制，减少动态效果时静止，WebGL 不可用时展示同模型 Blender 渲染图。
- node check-planetary.cjs 检查 1801 个时点、速比、螺栓退让和首尾连续性。着色器已在 GLES 链接。备份 backup/pre-planetary-af77d1c。未修改估价、询价逻辑。
 
- 整合 #14、#16 前已检查 #15，基于 828093e 备份至 backup/pre-gear-828093e。保留 #15 的法务页、页脚、询价同意链接与三语税务文案，合并三份日志。为避免并行发布覆盖其他人的工作，将发布前检查、备份、整合、复核与上线验证写入 AGENTS.md。
- 合并版通过周期测试及三语静态扫描，未安装 jsdom，未做真实收件测试。

## 2026-12-12 · 法务页上线（Datenschutz + Impressum 链接 + Kleinunternehmer 口径）

- 改了什么：新增 `datenschutz.html`（德文为准、中文辅助，noindex）：数据责任方 Chenshun Weng, c/o Adressgeber #2457, An der Alten Ziegelei 38, 48157 Münster，邮箱 chenshunweng.1999@gmail.com；托管（GitHub Pages）、询价表单（Formspree）、文件上传（R2 链接 7 天）、本地预览与 STEP CDN、GoatCounter 统计、权利与无自动化决策各节齐全，互链摄影站 privacy 与共用 Impressum。首页页脚新增 Impressum（主域名共用页）· Datenschutz 链接；询价同意勾选旁加 Datenschutz 链接。价格说明三语统一加入「不另计增值税（小企业豁免，§ 19 UStG）」（估算器副标题、价格锚点副标题含 labels 覆盖、页脚价格说明），保留「估算、最终以审图后书面报价为准」口径。
- 为什么改：Adressgeber 编号 #2457 已于 2026-12-12 释放可用，摄影站共用 Impressum 已先行上线，本站补齐 Datenschutz 与法务链接，避免页脚死链；增值税口径为运营者选定的 Kleinunternehmer（§ 19 UStG）。
- 怎么改：在最新 main `af77d1c` 上重做法务增量（法务包 v7 基线 `d68e10d` 已落后，未推旧包）；现行文案已无「含税」表述，故只叠加不另计增值税句与法务链接，保留 PR #13 装配动画与渲染案例等新功能。
- 如何验证：`node tools/check-i18n.mjs` 全绿（仅既有警告）；datenschutz 无待填占位；本地 HTTP 检查 index/datenschutz 200。未验证：合并后线上真机三语切换（合并后复查）。
 
## 2026-12-12 · 首页装配动画与案例渲染

- 原有平面图难以表现孔深、装配顺序和材质。首页改用同一正交相机下的 PA6-CF 底座、TPU 垫圈与压盖，六孔对齐，分步循环，保留暂停及减少动态效果设置。
- 六张案例改为 Blender Cycles 示意渲染，统一灯光与背景。保留渲染标识，非实拍或经工程验证的生产图。报价与询价逻辑未改。
- 在空目录运行 blender -b -P /path/to/tools/studio.py 输出案例，设置 HERO=1 再运行输出首页图层。用 ImageMagick convert 输入.png -quality 87 输出.webp 转换到 assets/。
- 备份分支 backup/20261212-before-studio-renders。检查了展开与闭合画面。

## 2026-12-11（本地化防回归：i18n 校验脚本）

基于 main 9418a40（动手前复核）。文案内容与价格未改，仅补 3 个 aria-label 的三语键与校验机制。

### 新增 tools/check-i18n.mjs 校验脚本（原则 4、8）
- 改了什么：仓库新增 `tools/check-i18n.mjs`（零依赖可跑，装有 jsdom 时做真实渲染扫描）。校验六项：①三语词典键集完全一致（T 字面量与 labels 运行时注入合并后，含嵌套键 typeName.*；labels 每条须为 [de, zh, en] 三元非空）；②页面引用全覆盖（data-t / data-t-html / data-ph / data-aria 属性键、JS 中 T[lang].x 与别名引用、modelState 与 typeName 动态键、MATERIALS / SAMPLES 内联三语对象）；③死键只报告不失败；④渲染残留扫描（de/en 不得含中文字符、zh 不得含德/英整句，白名单显式列明：语言按钮「中文」及材料/品牌/单位词）；⑤属性文案覆盖（placeholder / aria-label / title / alt 须有键或 JS 绑定，document.title 须绑定词典键）；⑥防漂移（同键三语 {占位符} 与欧元金额必须一致、其他数字不一致仅警告、全文件不得含 U+FFFD）。任一失败退出码非零。
- 为什么改：今晚三个站都出现同类本地化事故（缺译静默混排、词典键漂移、属性文案漏译），靠人工补测发现，改一处文案要靠记忆对齐三处。把对齐规则固化成脚本，缺译在推送前就被拦下，而不是上线后靠真机截图发现。
- 怎么改：脚本解析 index.html 中的 T / labels / MATERIALS / SAMPLES 数据并合并运行时注入语义，静态核查键集、引用与属性；渲染扫描用 jsdom 真实切换三语后扫描可见文本与属性，无 jsdom 时退化为词典语料扫描并警告。**以后改任何文案（词典、labels、材料、样品、属性）先跑 `node tools/check-i18n.mjs`，全绿才推送。**
- 如何验证：脚本对现状全绿（268 个顶层键 / 270 个叶子路径）；负向测试 4 项均正确拦截（删 de 键、en 值混入中文、占位符改名、去掉 data-aria 覆盖），其中删 de 键时渲染扫描同时抓到静态中文回退；jsdom 三语抽查 36/36（材料卡/对比表/估算器/样品卡/价格/FAQ 口径/aria 随语言切换）；JS 语法通过；功能标记（Formspree 端点、fileService、download_7_days、occt-import-js、customer_name、3d- 漏斗事件）不减少。

### 补 3 个 aria-label 的三语键（原则 4）
- 改了什么：菜单按钮、语言切换组、3D 预览画布的 aria-label 原为写死英文（Menu / Language / 3D preview），现新增 menuAria / langAria / previewAria 三语键，元素加 data-aria 属性，renderStatic 新增 data-aria 绑定循环随语言切换更新。无 JS 时仍保留英文静态值兜底。
- 为什么改：校验脚本属性覆盖项报出这 3 处无键覆盖；读屏用户在中/德界面会听到英文标签。
- 怎么改：T 三语各加 3 键、renderStatic 加 1 行绑定、3 个元素加 data-aria 属性；其余文案与价格未动。
- 如何验证：脚本属性项全绿；jsdom 抽查三语下 3 处 aria-label 分别为 菜单/语言/3D 预览、Menü/Sprache/3D-Vorschau、Menu/Language/3D preview。

### 已知报告项（不失败，供后续清理）
- 死键 4 个（plain / required / sQty / uploading）：词典有、页面未引用，未删除以免扩大改动面，后续清理文案时可一并移除。
- labels 覆盖 T 字面量同名键 14 个（运行时以 labels 为准）：属历史注入方式，脚本以警告提示；后续可考虑把 labels 并回 T 字面量消除双来源。
- 数字不一致警告 4 处经人工确认均为措辞差异（Sieben/Seven 拼写、ab 10 Stück、8 折 = 20%、先打 1 件），非价格漂移；欧元金额三语一致由脚本强制校验。

## 2026-12-11（批量锚点只用标准材料 PETG）

用户拍板：批量锚点只写标准材料 PETG，不在批量卡与批量图表中提 ASA；ASA 仍保留在材料菜单、对比表与估算器选项中，ASA 批量走审图报价。基于 main abc89f7（动手前复核）。价格数值未变（PETG × 50 仍 €6–10/件），估算器费率未变（ASA 0.055 / PETG 0.045 €/g）。

### 批量卡与图表去掉 ASA 提及（原则 2、4）
- 改了什么：批量价格卡说明行由「标准材料小批量，ASA 同价位；阶梯价已含。」改为「标准材料小批量，阶梯价已含。」；批量图表注释由「批量单价取 PETG × 50 的站内锚点，ASA 同价位。」改为「批量单价取 PETG × 50 的站内锚点。」（德/英同步）。图表批量行本就只标「批量 50 件（PETG）€6–10」，横条 17%/11%（按 €35 缩放：6/35、4/35）不变。单件卡「PETG / ASA 支架、外壳类」为单件适用材料描述、非批量锚点，保留。
- 为什么改：用户决定批量锚点只用标准材料 PETG 表述，避免 ASA 批量被默认按 PETG 锚点价理解；ASA 材料费约贵两成且翘边风险更高，批量报价应在审图时单独确认。
- 怎么改：仅三语词典 p2p/tierSub 与卡面默认文案同步替换，HTML 结构、图表数据与估算逻辑未动。
- 如何验证：「同价位 / Preislage / same range」残留扫描为 0；三语 p2p/tierSub 命中新文案；JS 语法通过；功能标记（Formspree 端点、fileService、download_7_days、occt-import-js、customer_name、3d- 漏斗事件）不减少。

### 定价口径：最终价格审图核定、对外不按克计价（原则 2、4）
- 改了什么：FAQ「价格怎么定？」改述为「最终报价按打印时长、材料用量、后处理与审图综合核定，审图后书面确认」（三语）；估算器结果区口径句改为「估算仅供粗略参考，最终价格以审图后的书面报价为准。」（三语，替换原「初步估算，仅供参考」句，不重复堆叠）；估算器副标题去掉「按重量估算」表述；估算明细材料行标注由「材料」改为「材料（估）」（Material (geschätzt) / Material (est.)）。
- 为什么改：用户明确最终价格由其本人审图核定、内部不按克数计价；对外文案不应让客户误以为是「克重 × 费率」的公式价。估算器内部计算不变，每克费率仅存在于脚本数据、页面无可见费率表（核查确认无需移除展示）。
- 怎么改：三语词典 d7p/rFine/estSub/bMat 与 HTML 默认文案同步替换，估算公式与费率未动。
- 如何验证：三语新口径句命中；旧句「估算由材料、机时与后处理、审图与开机费构成」「初步估算，仅供参考」残留为 0；页面可见文本无 €/g 类费率展示；JS 语法通过；功能标记不减少。

## 2026-12-11（材料菜单与价格锚点调整）

用户拍板：不使用 PAHT 做批量，材料清单定为 PLA / PETG / PA6-CF / PET-CF / ASA / ABS / TPU，PETG 为标准材料；小商家月包原价 €59–99 太低，改为 €199 起。基于 main 33da768（动手前复核）。单件 €15–35、CAD €60/h、简单改尺寸 €30 起不变。

### 材料菜单统一为 7 种（原则 2、4）
- 改了什么：材料卡、材料对比表、估算器材料选项统一为 PETG（标准材料 · 默认推荐，排序第一）、PLA（快速原型/展示件）、PA6-CF（高强度）、PET-CF（耐热刚性）、ASA（户外耐候）、ABS（外壳/耐热）、TPU（柔性）；PAHT-CF、PC、PVA 全部移除。样品卡同步：PAHT-CF 支架→PA6-CF 机械支架、PC 电子外壳→ABS 电子外壳、PVA 支撑复杂件→PLA 展示/原型件（渲染图复用并改名资产文件，旧资产文件保留在仓库但不再引用）。装配示意标注、规格条、信任区与喷嘴文案中的 PA/PC/PVA、玻纤表述改述为 PA6-CF / PET-CF 碳纤口径。估算器材料费率按相对水平调整（PLA 0.03、PETG 0.045、ABS 0.05、ASA 0.055、TPU 0.065、PET-CF 0.11、PA6-CF 0.12 €/g），公式结构不变，费率为锚点、待真实切片校准。STL 体积估算密度表同步为 7 种材料。
- 为什么改：用户明确不会用 PAHT 做批量，页面材料须与实际常备耗材一致，避免询价落空；PETG 定为标准材料与估算器默认、新手引导一致。
- 怎么改：MATERIALS 数据与图标、SAMPLES 数据、三语词典（matSub/specAms/t2p/nozSub/n2/matHint）同步替换；估算器选项与对比表由同一数据渲染，自动一致。
- 如何验证：残留扫描 PAHT/PVA/独立 PC/GF/玻纤为 0；jsdom 三语渲染断言（7 材料卡、对比表 7 行且 PETG 置顶、估算器 7 选项默认 PETG、样品带入新材料）；JS 语法通过；功能标记不减少。

### 批量锚点与月包价（原则 2）
- 改了什么：批量价格卡由「PAHT-CF × 50，€9–13/件」改为「PETG × 50，€6–10/件」（ASA 同价位）；批量价格图表锚点、横条位置与注释同步。小商家月包由 €59–99/月改为 €199 起/月，额度写实：每月含 12 件小批量额度，超出按批量价 8 折，优先排产 + 出货前照片确认（三语同步）。
- 为什么改：批量走标准材料 PETG/ASA 才有成本竞争力；原月包价低于 4 件单件价却承诺优先排产，价格倒挂。
- 怎么改：价格卡、tier 图表数据与三语词典（p2p/pMonth/p4p/tierSub/tierBatch）同步替换。
- 如何验证：jsdom 断言价格卡与图表锚点一致（€6–10、€199 起、12 件额度文案三语命中）；旧价 €59–99/€9–13 残留为 0。

## 2026-12-11（移动端日期框溢出第二轮修复）

PR #8 合并后真机（iOS）移动端复测：单列布局下「期望交期」日期框右缘仍伸出表单卡片右界、贴近视口右缘，同卡片其他输入框均有内边距。基于 main a23d049（动手前复核）。价格公式与锚点未动，法务页未动。

### 日期框溢出第二轮修复（原则 4、8）
- 改了什么：三层保险逐层收紧。① 父容器：`.est` 与 `.form-grid` 的网格列由 `1fr`（等价 minmax(auto,1fr)）改为 `minmax(0,1fr)`（含移动端单列），`.field` 子元素补 `min-width:0;max-width:100%`。② 日期框本身：保留 PR #8 的 appearance 重置，补 `max-width:100%`、`min-inline-size:0`、`font-size:16px`（防 iOS 聚焦自动缩放），并给 `::-webkit-datetime-edit` 与 `::-webkit-date-and-time-value` 设 `min-width:0`。③ wrapper 兜底：日期框外加 `.date-wrap`，边框/圆角/背景移到 wrapper，wrapper `width:100%;max-width:100%;min-width:0;overflow:hidden`，input 在 wrapper 内去边框透明底 100% 宽；焦点环改 wrapper `:focus-within`，过去日期无效态红框改 wrapper `:has(>input[aria-invalid="true"])`。
- 为什么改：PR #8 的 appearance:none + width:100% 在真机 iOS 仍溢出——原生日期控件有固有最小宽度，input 层面的约束压不住，且父级网格列的 auto 最小值会被其 min-content 撑开。逐层排查后以 minmax(0,1fr) 断开轨道撑开、以 wrapper overflow:hidden 做最终裁剪兜底，任一层失效其余层仍生效。
- 怎么改：仅 CSS 与一处 HTML 包裹（`<div class="date-wrap">` 包住 #iDate）；min=今天、过去日期警告、格式提示与三语文案全部保留，JS 未动。
- 如何验证：jsdom 35 项断言全过（父列 minmax(0,1fr)、wrapper 兜底规则、min-width:0/max-width:100%、16px、旧 1fr 清除、功能标记不减少、iDate 在 wrapper 内、min=今天、过去日期警告与 aria-invalid 正常、label 关联保留）；JS 语法通过。真机布局（360–420 px 日期框完整可见、不贴边）待合并后在设备浏览器复查（无布局引擎，如实标注）。

## 2026-12-11（尼尔森修复批线上验证残留三项小修复）

PR #7 合并后真机移动端验证发现三处残留，本批小修复。基于 main 8e5fa75（动手前复核）。价格公式与锚点未动，法务页未动。

### 首载价格与 UI 选中参数一致（原则 1、4）
- 改了什么：calc() 改为以估算器喷嘴分段控件的实际选中态（.on 按钮）为喷嘴参数唯一数据源；首载初始化后追加 requestAnimationFrame 与 load 复算，pageshow 时先重申喷嘴 UI 再复算。
- 为什么改：线上验证发现首载显示价与交互复算价不一致（UI 显示 0.4 mm 时首载价为 0.6 mm 的 €29.50–38，交互后为 €32–41）。jsdom 复现显示脚本路径本身一致，差异来自真实浏览器时序（表单恢复/缓存恢复后控件状态与 JS 变量短暂脱节）；以 UI 为数据源并在首载后延迟复算可消除任何时序下的脱节。价格公式本身未改（0.4→机时 €25.50、0.6→€23、0.8→€20 与公式一致）。
- 怎么改：calc 开头从 #segNozzle .on 同步 nozzle 变量；init 后 rAF/load/pageshow 三处兜底 update。
- 如何验证：jsdom 断言三种喷嘴下首载价 = 点击往返价 = 草稿恢复价；模拟控件状态被静默改动后 pageshow 复算对齐 UI；真机首载渲染待合并后复测。

### 移动端日期框溢出（原则 4、8）
- 改了什么：input[type=date] 增加 display:block、width:100%、box-sizing:border-box 与 -webkit-appearance:none/appearance:none，并左对齐日期值、保留日历指示器靠右。
- 为什么改：PR #7 的 min-width:0 未生效于 iOS/Chrome 原生日期控件，其内在宽度使日期框比其他输入框宽、右缘贴屏幕边缘；重置原生外观后 width:100% 才被完整遵守。
- 怎么改：沿用既有边框/内边距样式，仅补外观重置与块级宽度；min=今天与格式提示文案保留。
- 如何验证：CSS 静态断言（appearance/width/min-width/box-sizing 齐全）与 jsdom 结构检查；360–420 px 真机完整可见待合并后复测（无布局引擎）。

### 状态提示单例管理（原则 1）
- 改了什么：带入提示（showCarry）触发时清除「已恢复你之前的手动参数」状态并重算文件区提示行；样品卡带入在 update 前同样清除该状态。
- 为什么改：线上验证发现样品卡带入后，文件区下方仍残留上一条手动参数恢复提示，两条状态提示并存易误读。
- 怎么改：paramRestored 标志在 showCarry 与样品带入路径统一清零，modelInfo 重算 #analysis 文案，任一时刻只保留与最近操作对应的提示。
- 如何验证：jsdom 断言连续操作（应用估算→移除文件出现恢复提示→样品带入后恢复提示消失且带入提示出现）。

## 2026-12-11（尼尔森十原则可用性修复批，19 项 + 真机走查 A–M，已合并 8e5fa75）

基于尼尔森十原则评估（约 78/100）与移动端真机走查，按用户确认的推荐口径全修。基于 main e9fd13e（动手前复核）。价格数值与公式未动，法务页未动。

### 状态可见与防错（原则 1、5、9）
- 改了什么：选照片文件后估价区与询价摘要区显示本地缩略图确认（ObjectURL，不上传，HEIC 无法预览时自动隐藏）；文件上传改 XHR 并显示百分比进度条与「正在上传文件… {p}%」，失败保留表单、重试复用已上传文件；发送失败区分网络错误 / 超时 / 服务错误（带 HTTP 状态码），文案说明内容已保留；发送成功后按钮禁用并显示「已发送」+ 更正提示，改动表单后自动恢复可发；STEP 解析失败旁加「重试解析」按钮（重置内核后重新懒加载解析，不阻塞询价）；交期日期 min=今天（已有 JS 设置保留，补格式提示行）。
- 为什么改：评估发现上传无进度、照片无确认、错误文案不分因、成功后可重复提交；真机走查另发现发送拦截反馈不可见（见下）。
- 怎么改：transfer() 改 XMLHttpRequest + upload.onprogress，错误以 kind 区分（net/timeout/http）；成功状态 sentDone 由 summary() 统一渲染，任意输入 resetSent() 解除。
- 如何验证：jsdom 拦截 XHR 断言百分比更新与进度条宽度、网络/超时/HTTP 500 三分支文案、成功禁用与编辑恢复；真机慢网进度手感未验证。

### 发送拦截与校验（走查 A、原则 9）
- 改了什么：提交时一次性标出所有出错字段（分享链接 / 联系方式 / 交期 / 救援描述 / 同意），字段旁就地显示错误文案，自动滚动到第一个出错字段并聚焦，状态行报告「有 {n} 处需要修改」；联系方式空值与格式错误文案拆分；联系方式改为 blur + input 双触发校验（触摸后输入即时复检）；坏件救援时零件描述必填（星号动态显示 + 提交拦截 + 三语提示，其他类型选填）。
- 为什么改：走查发现拦截时页面不滚动不聚焦、串行校验互相掩盖、空值文案合并两个问题，用户可能以为点击无反应；救援询价缺描述无法评估建模。
- 怎么改：submitInquiry 收集 errors 数组统一处理；validateContact()/checkDesc() 供 blur/input/提交共用；漏斗事件 3d-inquiry-invalid 改为每次无效提交记一次（原逐分支多次）。
- 如何验证：jsdom 断言多字段同时标错、首错聚焦与滚动、空值拆分文案、blur 显示与 input 清除、救援必填拦截；移动端真机失焦手感未验证（已改双触发兜底）。

### 估算器同步与带入确认（走查 B、C、E、F，原则 1、3、6）
- 改了什么：STL 解析成功后自动应用估算值（滑杆/估价/摘要同步），按钮显示「已应用估算值 · 恢复手动参数」可撤销；应用前保存手动参数快照，移除文件时恢复快照并轻提示（无快照才回默认 45 g/3 h）；示例卡带入材料 + 喷嘴 + 参考重量并显示「已带入」提示条，场景卡带入显示对应说明，坏件救援自动勾选 CAD 时高亮该选项并在提示条写明 €30 起步价；首次加载统一走 initControls() 显式初始化（草稿或默认值）+ pageshow 复算，消除首载价格与复算价不一致。
- 为什么改：走查发现解析后估价不自动同步、移除文件静默丢手动参数、带入无确认且漏喷嘴/重量、CAD 自动勾选不易察觉、首载价格漂移 €1。
- 怎么改：manualSnapshot/appliedEst 状态机 + syncApplyBtn()；SAMPLES 增加 noz/w 字段；initControls 在首次 update 前写定全部控件值，pageshow 再 update 一次对齐浏览器表单恢复。
- 如何验证：jsdom 断言自动应用、撤销恢复、移除恢复 70 g 快照、带入提示条、首载价 = 复算价；真机首载渲染未验证。

### 移动端与布局（走查 D、G、L、M，原则 1、2、4、8）
- 改了什么：窄屏底部吸底摘要条（估算区间 + 文件状态 + 发送按钮跳转聚焦，safe-area 适配，估价/询价区可见且发送按钮不在屏内时出现，body 预留底部内边距防遮挡）；期望交期输入框加 min-width:0/max-width:100% 与网格 min-width:0 修复右缘裁切；「右侧摘要」改布局无关的「询价摘要」；询价摘要改标签+值两列行布局（复制与邮件仍用纯文本行）；导航滚动监听高亮当前区块；「仅发送询价，不传文件」改幽灵按钮并加说明行；动画暂停按钮加文字标签（暂停/继续动画）。
- 为什么改：走查发现移动端填表时看不到摘要、日期框被裁、摘要逐字折行、文案与上下布局不符、次按钮易漏看、暂停按钮只有图标。
- 怎么改：CSS 追加层（沿用 8pt 间距与动效令牌）+ IntersectionObserver 驱动吸底条与导航高亮；摘要 innerHTML 行渲染并转义，lastSummaryText 保持纯文本。
- 如何验证：jsdom 断言吸底条内容同步与摘要行结构；吸底条遮挡、日期框真机完整可见、420 px 真机渲染未验证（无布局引擎）。

### 文案口径（15、16、19 与术语 9，原则 2、4、10）
- 改了什么：同意文案去技术词，改为「我同意将询价发送到站主邮箱；附件经文件服务保存，持链接者 7 天内可下载」（三语），移除 Formspree 外链；全站删除含税表述（估价器、摘要、价格区、流程、邮件估算字段），统一「价格为估算，最终以审图后书面报价为准」，金额与公式不变；全站「估价」统一为「估算」（导航、按钮、标题三语同步）；时长单位按语言统一（中文「小时」、德/英「h」）；FAQ 补齐标题与入口（估价器与表单处直达链接）并新增 4 条：文件格式、没有文件怎么办、价格怎么定（材料 + 机时与后处理 + 审图与开机费、批量折扣、急件 +40%、估算与书面报价关系）、文件太大怎么办（压缩 / 分享链接）；材料选择旁加新手引导「不确定就选 PETG，审图时会按用途确认」；文件格式提示行；英文批量图表「2–5 working days」改「2–5 workdays」，语言按钮触控高度 34→40 px。
- 为什么改：评估指同意文案含服务商技术词、含税口径与未定版的增值税方案冲突、FAQ 缺高频问题；用户已确认推荐口径。
- 怎么改：T 字典与 labels 三语同改，新增 37 个文案键三语齐全（德语小数逗号保持）；残留扫描「估价/含税/MwSt/VAT」为 0。
- 如何验证：静态断言残留 0、三语 265 键全齐、data-t 键全部可解析；线上抽查待合并后。

### 本地草稿与解析性能（17、12、11，原则 3、4、7、8）
- 改了什么：表单草稿（称呼/联系方式/类型/交期/描述/估价参数）存 localStorage 并在刷新后恢复，发送成功清除草稿但保留联系方式记忆，页面注明「草稿仅保存在本机浏览器」，文件本身不保存；STL/3MF 解析（估算、预览、3MF 计数）移入 Blob Web Worker（保持单文件架构），主线程不冻结，解析中显示等待状态，Worker 不可用或超时自动回退主线程并在预览区注明；STEP 保持懒加载 WASM、加载状态可见；→/↗/▶ 字形全部换内联 SVG 线性图标（按钮、入口、流程、FAQ 折叠箭头）。
- 为什么改：刷新丢表单是询价流失点；大模型解析冻结主线程让页面假死；残留字形与图标系统不一致。
- 怎么改：Worker 内含 zip 读取、STL 估算/预览、3MF 计数与正则 XML 预览解析（替代 DOMParser），结果经 postMessage 传回并与主线程同口径；草稿键 w3d-draft/w3d-contact，initControls 恢复。
- 如何验证：Worker 与主线程等价测试 11 项（测试 STL 20×10×5 mm 体积/尺寸一致、生成 3MF 计数与预览一致）；jsdom 断言草稿存取/恢复/清除、回退路径；真机大模型解析流畅度未验证。

### 统一验证
- 本地：JS 语法通过；jsdom 行为断言 59 项全过（多字段标错与聚焦、双触发校验、草稿、缩略图、自动应用与快照恢复、上传进度、网络/服务错误分支、防重复发送、结构化摘要、带入确认、吸底条同步、三语渲染）；Worker 等价 11 项全过；静态检查（残留 0、功能标记不减少、邮件字段结构不变、价格锚点不变、三语键全齐、德语小数逗号）通过。未发真实询价（本地拦截）。
- 未验证：420 px 真机布局与吸底条遮挡、日期框真机完整可见、慢网上传进度手感、移动端失焦真机触发、真机大模型/复杂 STEP 解析、GoatCounter 后台入账。合并后建议线上抽查移动端一轮。
- 回滚：revert 本 PR 合并提交即可（单文件 index.html + 本记录，无数据迁移；localStorage 草稿键残留无害）。

## 2026-12-11（设计优化：栅格间距、视觉降噪、图标图表、字体文案，已合并 e9fd13e）

### 栅格与间距
- 改了什么：新增 8pt 间距系统（CSS 变量 --space-1..8 = 4/8/12/16/24/32/48/64 px），区块上下间距统一为 64/48 px 两档，卡片内边距 24 px、栅格 gutter 16 px；卡片区改用 grid auto-fit minmax 统一列宽，散落的魔法数字间距收敛到标尺。
- 为什么改：原样式三代覆盖叠加，间距值五花八门（14/18/22/36/52 px 混用），页面节奏不一致。
- 怎么改：在样式末尾追加设计系统层统一覆盖，不动功能脚本与 DOM 结构（仅新增图标与图表节点）。
- 如何验证：本地断言检查间距变量覆盖、JS 语法、功能标记对比；420 px 真机布局待合并后线上抽查。

### 视觉降噪
- 改了什么：调色板收敛为深色底 + 单一品牌橙 + 中性灰阶（文字三级灰）；卡片与入口去掉描边，层级靠背景明度差与间距；按钮只保留实色主按钮与幽灵次按钮；阴影清零；绿色状态点、蓝色焦点圈等杂色统一到品牌橙，红色仅保留给表单错误。
- 为什么改：用户要求减少颜色与多余描边，用间距和卡片区分层级。
- 怎么改：设计系统层覆盖边框、阴影与状态色变量。
- 如何验证：静态核查卡片边框清零、杂色仅存于旧层被覆盖；线上抽查待合并后。

### 图标与图表
- 改了什么：移除菜单 ☰、复制 ✓、上传 ↑ 等字形符号，全部换成内联 SVG 单色线性图标（1.5 px 描边、currentColor、24 px 网格）：入口卡（文件/扳手/层叠）、材料卡（8 枚材料图标）、信任区（卡尺/温度计/盾牌）、菜单、上传、复制反馈。新增材料对比表（材料/定位/典型用途/处理要点，数据取自站内材料菜单与烘干口径）、喷嘴细节/速度/强度三段对比条、批量价格与交期梯度图（单件 €15–35、PAHT-CF ×50 €9–13/件、常规 2–5 工作日、急件 +40%，均为站内真实锚点）。图表纯 CSS/SVG，无外部库。
- 为什么改：emoji/字形图标风格不一，材料与价格信息缺数据对比呈现。
- 怎么改：图标内联进 HTML 与材料渲染脚本；对比表由 MATERIALS 数据渲染，三语同步。
- 如何验证：Node 实测三语材料卡 8 张带图标、对比表 8 行无 undefined、喷嘴对比条 9 行 27 段、emoji/字形残留 0。

### 字体与文案
- 改了什么：字体改系统无衬线栈（-apple-system / Segoe UI / Roboto / Helvetica Neue + 中文字体），价格、尺寸、数量等数字用等宽栈与 tabular-nums；不引入外部字体请求。文案重写三语：首屏、估算器、材料、喷嘴、价格、流程、信任区与两条 FAQ 改为真实业务表述（设备参数 256×256×260 mm、AMS HT 85°C 烘干、1–50 件边界、审图→书面报价→确认付款→照片确认流程），删去空泛形容与重复口号；未编造客户数、好评率或销量，未新增含税/注册承诺，德语小数逗号保持。
- 为什么改：原文案有 AI 味空话，字体 Archivo/IBM Plex Mono 未实际加载、数字对齐不齐。
- 怎么改：T 字典三语同键替换，新增对比表与梯度图键三语齐全。
- 如何验证：Node 断言三语新键齐全、首屏含真实参数、JS 语法通过；功能标记（fileService/download_7_days/occt-import-js/Formspree 端点/customer_name/3d- 事件）与合并前一致，价格数值与公式未动。

### 动效（同批）
- 改了什么：新增动效令牌并全站引用——时长三档 --dur-fast 150 ms（按钮悬停/按下、开关、颜色切换）、--dur-base 250 ms（FAQ 展开、预览出现、价格变化）、--dur-slow 400 ms（区块入场）；缓动进入 cubic-bezier(0.22,1,0.36,1)、离开 cubic-bezier(0.5,0,0.75,0)、屏内移动 cubic-bezier(0.65,0,0.35,1)、弹出类弹簧 cubic-bezier(0.34,1.3,0.64,1)（缩放峰值 1.02）。卡片组入场错开 40 ms、总时长 ≤500 ms、位移 8 px 淡入，IntersectionObserver 触发且不重复；主按钮与卡片按下 scale 0.97（150 ms），样品卡桌面 hover 上浮 2 px + 柔和阴影；联系方式校验失败输入框抖动 2 次（±4 px，300 ms）；发送成功与复制反馈用品牌橙 SVG 描边勾选（400 ms）；价格变化 200 ms 淡入过渡，滑杆拖动无延迟动画；文件拖入选择区上方时边框与背景预高亮（drag-over）。装配演示保留，缓动统一到令牌；动画只用 transform/opacity。
- 为什么改：用户补充动效规范，要求反馈有节奏但克制、关键反馈明确。
- 怎么改：CSS 变量令牌 + 覆盖层；JS 新增 shakeField/showOkCheck/drag-over 监听与入场错峰延迟；prefers-reduced-motion 下全部动画禁用并直接呈现终态，暂停按钮与离屏暂停保留。
- 如何验证：断言令牌定义与引用、抖动/按压/错峰逻辑、reduced-motion 禁用规则、交互过渡均 ≤700 ms（装配循环除外）；真机录屏验收待合并后用户实机确认。

## 2026-12-11（第二批：样品卡渲染图与信任信息，已合并，合并提交 37f51de）

### 样品卡换渲染图
- 改了什么：6 张应用示例卡全部换成渲染图（`assets/` 下 6 张 SVG（内嵌 PNG 渲染图，GitHub 接口仅支持文本推送），单张 42–108 KB），每张带「渲染示意 · 实物按需打印」标注与三语 alt 文本；PETG 卡改为 QR / 桌号支架（与渲染图一致），其余卡片文案去掉实物口吻。点卡带材料进估价器的行为不变。
- 为什么改：线框图标 +「能摸到实物」文案与不做样品的决定半对齐，访客询价前看不到成品长什么样。
- 怎么改：基于 main 提交 02529cb（动手前复核无新提交）。PETG/ASA/PAHT-CF 三张由既有样品 STL 重新渲染（深色背景、橙色实体、等距视角，与卡片底色一致）；PC 外壳、TPU 双材料脚垫、PVA 支撑复杂件新建几何模型同风格渲染。SAMPLES 增加 img/alt 字段，卡片渲染改用 img + 标注徽章，CSS 改为 4:3 图片区。
- 验证：见本条目末尾统一验证。

### 回复时效、付款说明、CAD 口径、去掉「原型页面」
- 改了什么：询价区与流程区写明「24 小时内回复（工作日）」；询价区与新增 FAQ「怎么付款？」写明审图确认报价后付款、银行转账与发票、确认后开始打印；发送成功文案同步附回复时效。CAD 全站统一「简单改尺寸 €30 起，建模 €60/h 起」：估价器 CAD 选项标注为含 €30 起步价、明细行改「CAD 简单改尺寸（起步价）」、价格卡文案同步。页脚与全站「原型页面/原型估算」类表述改为正常服务页表述（价格仍标注为估算、审图后书面报价为准；安全关键件「只做原型验证」的功能性表述保留）。流程文案不再承诺 WhatsApp，改为通过客户留下的联系方式更新进度；联系方式占位与校验提示去掉 WhatsApp 字样（用户决定不公开直联号码）。
- 为什么改：体检发现回复时效与付款方式未说明、CAD 的 €30 与 €60/h 口径打架、「原型页面」与可发送询价并存让访客怀疑是否正式接单、流程承诺 WhatsApp 却无入口。
- 怎么改：新增 labels 文案 renderTag/replyNote/payNote/play 与 T 词典 d4t/d4p/navPrice，中/德/英三语同步；估价公式与 €30 起步价金额不变，仅文案口径统一。法务页仍按用户决定挂起，未新增含税/注册承诺。
- 验证：见本条目末尾统一验证。

### 细节小修打包
- 改了什么：顶部导航与页脚快速入口顺序与页面区块顺序对齐（估价→询价→应用示例→材料→价格→流程）；德语金额改逗号小数（€29,50）、「€9–13/Stück」空格修正；PVA 卡 meta 英文残留改为「PETG + PVA · 0.4 mm」；英语数量单数显示「1 pc」；摘要与预览失败文案「请手动填写尺寸」改为引导在零件描述中写明（表单无尺寸字段）；暂停动画按钮 aria-label 随暂停/继续状态切换。
- 为什么改：体检低优先级项打包，消除专业感差距与误导性引导。
- 怎么改：eur() 按语言格式化小数点；新增 qtyUnitFor() 处理英语单复数；motionToggle 点击与 renderStatic 按 paused 状态设置 aria-label（新增 play 三语文案）。
- 验证：见本条目末尾统一验证。

### 统一验证
- 本地：JS 语法检查通过；静态断言检查 6 张卡图片与标注、三语新文案命中、无「原型页面/Prototype page」残留、无 WhatsApp 入口/承诺、导航顺序、CAD 文案、德语逗号金额、1 pc、aria-label 切换逻辑；功能标记对比（fileService/download_7_days/occt-import-js/Formspree 端点/customer_name/漏斗事件等）不减少；图片文件存在且单张 ≤200 KB，SVG 内嵌图片可正常解码。
- 未验证：420 px 真机布局（本地无布局引擎，图片区为 4:3 自适应、新增均为块级文本行，建议合并后线上抽查）、真实收件样式（本次未改邮件字段结构）、GoatCounter 后台入账。
- 回滚：revert 本 PR 合并提交即可（图片文件随回滚一并移除引用）。

## 2026-12-11（询价漏斗修复第一批，已合并 02529cb）

### 3MF/STEP 估算标记待确认、数量超 50 不再静默截断
- 改了什么：选 3MF/STEP 后、用户未按切片填写单件重量/时长前，估价区显示「单件重量/时长待确认，估算仅供参考」提示，询价摘要与邮件 estimate_eur 带「待切片确认」标记，邮件主题同步标注；用户改动重量/时长滑杆或点「使用估算值」后标记消失。3MF 识别零件数超过 50 时，数量不再被静默截断为 50：估价区显示「超过 50 件请询价确认批量价」提示，询价 quantity 字段与摘要、主题按实际零件数写入。STL 体积估算路径不变。
- 为什么改：体检发现 3MF 只识别零件数时，估算仍按默认 45 g / 3 h 计算并写入邮件，与真实工作量无关，是 PR #1 修复「18 件按 1 件估算」的残留半边；超 50 件静默截断会让大单询价系统性低估。
- 怎么改：基于 main 提交 d68e10d（动手前与推送前均重新核对）增量修改 `index.html`：新增 whConfirmed/qtyActual 状态与 estPending/estDisplay/qtyShown 辅助函数；calc() 渲染待确认提示与超 50 提示；inquiryData/inquiryLines/邮件主题统一走 estDisplay() 与 qtyShown()。新增文案 estPending/estPendingShort/qtyOver50 中/德/英三语同步。
- 验证：见本条目末尾统一验证。

### 同意勾选不再被选文件重置、超限文件提示更醒目
- 改了什么：选择文件、移除文件、填写文件分享链接都不再清空已勾选的同意状态（发送成功后仍重置）；文件超过 25 MB 时，文件状态行以红色加粗显示并明确引导到下方询价区的「文件分享链接」字段（原提示误导去描述里填链接）。
- 为什么改：先勾同意再选文件的用户点发送时会被打回重勾，是提交前最后一步的流失点；超限提示的引导与实际链接入口错位。
- 怎么改：删除 chooseFile 与 fileLink 输入处理中的同意重置；summary() 按 modelState 为 oversize 时给状态行加 warn 样式；oversize 三语文案改写。
- 验证：见本条目末尾统一验证。

### 必填标识、联系方式即时校验、交期日期校验
- 改了什么：联系方式与同意勾选加必填星号标识；联系方式失焦即按既有 validContact 规则（有效邮箱或 7–15 位电话）做格式校验并在字段下显示三语错误提示（带 aria-invalid），不等到提交；期望交期日期框设最小值为今天，选过去日期时字段下显示三语警告、该日期不带入询价摘要与邮件，提交时亦拦截并提示。
- 为什么改：线上实测发现必填无标识、单字符联系方式失焦无提示、过去日期可直接带入摘要，易产生无效询价。
- 怎么改：HTML 加星号与错误提示元素；新增 todayStr/datePast/checkDate 与 blur 监听；inquiryData 对过去日期不写入 lead_time；submitInquiry 增加日期拦截。新增文案 pastDate 三语同步。
- 验证：见本条目末尾统一验证。

### 询价漏斗事件补齐（GoatCounter）
- 改了什么：新增匿名事件 3d-file-selected、3d-preview-ok、3d-preview-fail、3d-send-click、3d-upload-fail、3d-inquiry-invalid，与既有 3d-inquiry-sent 同风格（event 标记），不发送任何个人信息或文件名。
- 为什么改：此前只有发送成功一个事件，访客在哪一步流失无从得知，优化只能凭感觉。
- 怎么改：新增 track() 辅助函数，在选文件成功、预览成功/失败、点发送、上传失败、校验拦截五处触发。
- 验证：本地拦截 goatcounter.count 验证六个新事件触发点正确（见统一验证）。

### 小修打包
- 改了什么：无文件时询价区明示「没有文件也可以直接发送询价」；「复制询价摘要」点击后按钮文案变为「已复制 ✓」并显示提示；移除文件后估算参数回默认（45 g / 3 h / 数量 1）并同步摘要；估价明细小额显示「<€1」替代误导性的「€0」；重量/时长/数量显示统一由滑杆值驱动（单一数据源）。
- 为什么改：线上实测发现无文件路径不明确、复制无反馈、移除文件后旧参数残留、小件材料费显示 €0 易误解。
- 怎么改：新增 noFileOk 三语文案与显隐逻辑；复制成功回调同步按钮文案；chooseFile(null) 时重置参数；明细金额改用 eurSmall()。
- 验证：见本条目末尾统一验证。

### 统一验证
- 本地逻辑实测（Node DOM 替身运行真实页面脚本，48 项断言全过；未发送真实询价，FormData 本地拦截）：3MF 多零件文件估算显示待确认且数量正确、>50 件提示出现且 quantity 为实际值 60；手动改重量后待确认标记消失；同意勾选在选文件后保持、发送成功后重置、上传失败后保留；联系方式单字符失焦出现格式提示与 aria-invalid；过去日期被警告且不进摘要与邮件字段；六个新 GoatCounter 事件（file-selected、preview-ok、preview-fail、send-click、upload-fail、inquiry-invalid）在对应动作时触发且不含个人信息；损坏 3MF 触发 preview-fail 且估算保持待确认；移除文件后参数回默认；超限文件状态行红色警告；STL 路径无待确认标记且小额材料费显示「<€1」；三语抽查（待确认/超 50/联系方式错误文案中德英齐全）；JS 语法检查通过；功能标记对比（fileService、download_7_days、occt-import-js、Formspree 端点、customer_name、triangle_count 等）不减少。未验证：420 px 真实布局溢出（本环境无布局引擎，新增元素均为块级文本行，风险低，建议合并后线上抽查）、GoatCounter 后台实际入账、手机真机触控、真实收件样式（合并后按惯例发授权测试件确认）。

## 2026-12-11（单一文件选择入口，已随 PR #3 合并）

### 两个 CAD 文件入口合并为一个
- 改了什么：页面只保留估价区一个文件选择入口（`#model`），选文件后 3D 预览、本地估算、R2 上传与询价共用同一文件。询价区原第二个文件选择框（`#extraFile`）改为文件状态显示（已选文件名/大小/状态，未选时显示「未选择文件」）加一个「选择文件 / 更换文件」按钮，点击直接打开同一个文件选择，无需回滚到估价区。移除文件按钮、纯文本询价（无文件发送）、HTTPS 分享链接、联系方式校验、同意勾选、R2 上传失败即停、结构化邮件字段、3D 预览、3MF 零件识别、GoatCounter 与装配演示均保留不变。
- 为什么改：两个入口写入同一文件状态，访客容易困惑「到底传哪个」，也可能重复选择或误以为询价区要再传一次；合并为单一入口后，选一次文件即可完成估价、预览与询价，路径更短。
- 怎么改：基于 main 提交 ad70a68（动手前与推送前均重新核对）增量修改 `index.html`：删除 `#extraFile` 的 HTML 控件、CSS 与全部 JS 引用；询价区新增 `#pickFile` 按钮（样式沿用原 picker 虚线框），点击触发 `#model.click()`；`summary()` 同步更新询价区文件状态与按钮文案（选择/更换）；发送忙碌禁用名单以 `pickFile` 等价替换 `extraFile`。新增文案 pickFile / replaceFile / noFileState 中/德/英三语同步。无新增外部依赖。
- 验证：无头 Chrome 本地实测——页面仅剩 1 个 file input；从估价区选测试 STL 后预览显示 20×10×5 mm / 12 个三角面且询价区同步显示已选状态与「更换文件」；从询价区更换按钮换文件后两处状态同步更新；移除文件后两处状态清空且按钮回到「选择文件」；无文件时拦截验证纯文本询价提交字段正常（未发真实邮件）；三语切换无未翻译回退，420 px 宽无横向溢出；JS 语法检查通过；与基线标记计数对比既有功能标记不减少（extraFile 引用为 0）。未验证：手机真机文件选择器表现、真实收件（本次未发送真实询价）。

## 2026-12-11（模型 3D 预览与询价邮件结构化，已随 PR #2 合并）

### 选文件后直接解析并 3D 预览（STL / 3MF / STEP）
- 改了什么：估价与询价两个选文件入口选好 STL、3MF 或 STEP/STP 后，页面内出现可拖动旋转、滚轮/双指缩放、双击复位的 3D 预览，并显示包围盒尺寸（mm）与三角面数；预览下方注明文件只在本机浏览器解析、不上传。两个文件选择框补上 accept 格式提示。无 WebGL 的浏览器仍显示解析出的尺寸与面数，只提示预览不可用。
- 为什么改：访客此前只能看到文字估算，无法确认选对了文件、尺寸对不对；商家当场传文件询价时能直接看到模型，信任与转化更好。
- 怎么改：基于 main 提交 5d05327（推送前已重新核对）增量修改 `index.html`，无新增常驻依赖：STL 自行解析二进制与 ASCII；3MF 用 DecompressionStream 解压后以 DOMParser 解析网格，应用 build item 与 component 变换并按 unit 换算毫米（生产扩展的跨文件引用按 part 路径解析，无法解析的引用跳过该对象）；STEP/STP 仅在选到 STEP 时懒加载 occt-import-js 0.0.23（jsdelivr CDN，JS+WASM 约 8 MB，LGPL-2.1），加载或解析失败显示三语提示且不影响询价。渲染为自写 WebGL 平面着色，渲染面数上限 60,000（超出降采样并提示，包围盒与面数仍按全模型计算），500 万面以上拒绝预览；尊重 reduced-motion（不自动旋转）。既有 STL 本地估算、3MF 零件/盘数识别、R2 直传、Formspree、GoatCounter 与装配演示未改动；另给既有 3MF 零件计数补了无盘面元数据时按 build item 计数的回退。
- 验证：无头 Chrome 实测——二进制 STL 立方体 20×10×5 mm / 12 面、ASCII STL 8×8×8 mm / 12 面、双对象 3MF（含 build 变换偏移）40×10×10 mm / 24 面 / 2 件、STEP 示例立方体 300×300×300 mm / 12 面均正确显示并渲染出图；三语切换无未翻译回退，420 px 宽无横向溢出；JS 语法检查通过；与基线差异比对既有关键标记计数不减少。未验证：真实大模型与复杂 STEP 装配的解析耗时与内存、手机真机触控、CDN 不可达时的真实网络表现（已备失败提示）。

### 询价邮件结构化字段
- 改了什么：提交 Formspree 时拆成独立英文字段（customer_name、contact、inquiry_type、material、quantity、unit_weight_g、print_hours_each、nozzle_mm、rush、cad_help、estimate_eur、lead_time、part_description、file_name、file_format、part_count、plate_count、dimensions_mm、triangle_count、download_7_days、file_link、language），空值字段不提交；R2 下载链接只进 download_7_days 字段、不再拼进正文。message 改为逐行「标签：值」摘要，顶部依次是材料×数量、估算区间、尺寸、文件与下载链接、联系方式；邮件主题改为「[Wedding 3D] 询价 · {材料} × {数量} · {估算区间}」。页面上的询价摘要预览与邮件同结构，标签随页面语言。解析出尺寸/面数/零件数时自动填入对应字段，解析失败时留空并提示手动填写，不用默认值冒充。
- 为什么改：原询价邮件是一整段文字，收件后要逐项找信息；结构化后一眼能看懂，也方便后续按字段整理订单。
- 怎么改：新增 inquiryData/inquiryLines 统一生成字段与摘要，页面预览与提交共用同一逻辑；联系方式校验、同意勾选、R2 失败即停、纯文本询价选项不变；联系方式为邮箱时仍设置 email 字段供 Formspree 回复。
- 验证：本地拦截 fetch 捕获 FormData 实测（未发真实邮件）：字段齐全、download_7_days 独立、message 为逐行结构、主题正确、摘要与邮件一致。未验证：Formspree 真实收件的字段排版样式，需合并后经用户授权发一封测试件确认。

## 2026-12-11（询价估算与联系方式校验修复，已随 PR #1 合并）

### 3MF 多零件识别与联系方式校验
- 改了什么：上传 Bambu Studio 导出的 3MF 时，页面在浏览器内读取打印盘信息，识别零件总数与打印盘数并自动把数量调到零件数（上限 50），同时提示按切片结果填写单件重量与时长；无法识别的 3MF/STEP 明确提示手动填写，不再静默使用默认值。联系方式新增格式校验，只接受有效邮箱或 7–15 位电话/WhatsApp 号码。
- 为什么改：2026-12-11 13:37 的测试询价上传了含 3 个打印盘、18 个零件的 3MF，但估算按默认的 1 件、45 g、3 小时给出 €31.50–40.50，真实工作量约为其 18 倍；同批测试的联系方式只填了单个字母也被接受，真实客户填错将无法回复。
- 怎么改：基于 main 提交 2a282b9（与统计/SEO 的 v3 同一基线）增量修改 `index.html`：新增浏览器内 ZIP 中央目录解析（deflate 用 DecompressionStream，失败时回退手动填写提示），只读取 `Metadata/plate_*.json` 的零件清单，不上传、不解析模型几何；三语文案同步补齐。
- 验证：用该测试 3MF 在本地复算识别结果为 18 个零件、3 个打印盘；JS 语法检查与本地打开验证见推送前复核记录。真实浏览器端到端（选文件→数量变化→发送）待推送后验证。

## 2026-12-11（统计、SEO 与法务页补齐，A 版已随 PR #1 合并）

### 访问统计、分享信息与 sitemap（A 版）
- 改了什么：`index.html` 补 canonical、OG/Twitter 分享信息与 ProfessionalService 结构化数据；接入 GoatCounter 匿名统计（与摄影站、SparKüche 同一计数器，按路径区分，无 Cookie、不收个人数据、尊重 Do-Not-Track），询价发送成功记一个匿名事件；新增 `sitemap.xml`，`robots.txt` 增加 Sitemap 行。
- 为什么改：周末走访商家后需要知道有没有人打开页面、发询价；分享与搜索呈现此前缺失。
- 怎么改：基于 main 提交 2a282b9 纯增量添加，未删除或改写 R2 直传、STL 本地估算、3MF、装配循环演示等既有逻辑；推送前已重新核对最新提交，旧修复包未使用。
- 验证：本地 JS 语法检查通过，关键标记计数与基线一致，本地服务返回 200；线上 GoatCounter 计数与 R2+Formspree 端到端收件待推送后验证。

### Impressum / Datenschutz（完整版，待地址定稿）
- 改了什么：新增 `impressum.html`、`datenschutz.html` 并在页脚与询价同意行加链接；隐私说明按当前 R2 七天链接流程与本地 STL 估算如实描述。
- 为什么改：经营性网站需要法务信息与数据处理说明。
- 怎么改：法务页含姓名/地址/对外邮箱/Gewerbe 状态占位，占位未填前不作为正式 Impressum 发布。
- 验证：本地打开返回 200；正式发布前需用户确认地址与增值税口径。

## 2026-12-11 · 自动循环装配与响应式排版 · 55cebb6

- **改了什么** — index.html 移除重播文字与点击重播交互，保留小型暂停开关。优化平板双栏、手机按钮与服务卡片对齐。
- **为什么** — 访客无需主动点击即可看到装配过程。旧版零件移动时引线悬空，多语言标签换行使各列标题起点不一致。
- **怎么改** — CSS 每 5.6 秒自动完成分解展示、装入、停留和复位，标注和引线同步淡入淡出。页面隐藏或示意图离开视口时暂停，系统偏好减少动态效果时使用静态图。按屏宽调整网格与标题预留空间。
- **验证** — 浏览器预览 320、390、768、820、1024、1440 px，三种语言均未测出页面水平溢出。复核德语四种多列宽度下三张卡片标题顶部坐标一致。检查动画位移、暂停及切换语言。7200 组报价和模拟附件回归通过。未做手机真机测试，也未提交真实询价。

## 2026-12-11 · 装配演示与操作反馈 · 7910fb1

- **改了什么** — index.html 首页增加可重播装配演示、分区入场、报价与选文件反馈、提交等待提示。
- **为什么** — 静态图难以说明两个零件如何配合，调节参数后也不易察觉报价已更新。手机端箭头存在缺字。
- **怎么改** — SVG 插件沿装配轴移动再复位，材料标注同步淡入淡出。使用 CSS、IntersectionObserver 和 Web Animations，支持减少动态效果，手机箭头用 CSS 绘制。
- **验证** — 在 390 px 宽度预览中点击德语重播，确认装配、复位和标注恢复。报价与附件模拟回归通过。未做 iOS 真机验证。

## 2026-12-11 · 直传附件与询价流程 · 129f26a

- **改了什么** — index.html 接入独立的 [Wedding 3D 文件服务](https://wedding-3d-files.softpaste2.chatgpt.site)，估价和询价相邻，手机端简化首屏、放大文件选择区，修正重量单位换行。
- **为什么** — 用户确认原表单移除附件后才可发送。尚未确认 Formspree 的具体拒绝原因。原页面询价入口与估价器相距过远。
- **怎么改** — 文件发送至 ChatGPT Sites Worker 的 /upload，使用 R2 存储。限制扩展名和 25 MB 文件大小，按天检查数量和容量。检查回执路径、字节数和到期时间后，将 download_7_days 及下载链接作为文字发送至 Formspree。失败时中止，用户可以重试或另选不带文件的发送方式。Worker 版本 appgprj_6b1bec07345081918c58226a37bcf8ee~appgver_a0fb0c7857048191806d47f3a2009df4。服务端记录保存在独立源码仓库的 CHANGELOG.md。
- **保留与访问** — 下载链接含随机标识，持链接者均可下载，禁止公开分享。七天到期后拒绝下载，后续请求触发分批删除，空闲时实际删除可能晚于七天。邮件及 Formspree 记录不随文件一起删除。
- **验证** — 线上服务根路径与网站表单已检查。使用实际 Worker 代码、模拟 R2 及模拟收件测试上传、逐字节回读、过期拒绝、失败中止、纯文字提交和 7200 组报价。没有从正式站上传客户文件或发送真实邮件，跨域直传与最终收件尚未端到端验收。

## 2026-12-11 · 维护规范 · c8a18fe

- **改了什么** — 新增 AGENTS.md 和本变更记录。
- **为什么** — 每次改动都应能追溯目的、方法和验证范围。
- **怎么改** — 仓库根目录约定每轮更新 CHANGELOG.md，提交说明包含改动、原因与实现，禁止记录客户信息和下载凭据。

## 2026-12-11 · 早期调整回溯

| 提交 | 改了什么 | 为什么 | 怎么改与验证 |
| --- | --- | --- | --- |
| ecda116 | 询价与文件发送分离 | 附件导致表单发送失败 | 增加可选 HTTPS 链接及不带附件的操作，模拟拒绝后重试。现由 R2 接管直传。 |
| 2baa98b | 两处文件选择、支持 3MF | 原询价入口仅跳转，部分文件无法选择 | 使用两个原生选择器共享文件状态，校验扩展名、大小和错误提示。线上确认两处入口。 |
| 15710d1 | 报价、三语、手机导航、STL 粗估与页面调整 | 整单折扣导致总价倒挂，原表单只能复制 | 分段计价，浏览器内计算模型体积，接入 Formspree，补全询价参数。7200 组报价测试及在线语言、折扣边界检查通过。 |


## 2026-12-17 · Print discovery and studio renders
- Clarified German model-printing and photo-based replacement-part inquiry routes; kept prices, payment, and form handling unchanged.
- Re-rendered six samples and the planetary poster from existing geometry. Added responsive WebP sources and kept the render label and reduced-motion fallback.
- Checked image decoding, responsive selection, inquiry focus and mobile overflow in cloud Chromium before release.
