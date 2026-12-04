# 玩法 Demo 轻量技术框架与接口规范

- 文档版本：v0.8.2
- 日期：2026-12-04（Asia/Shanghai）
- 仓库：https://github.com/w23html/cardinal-game（`main`，当前为空）
- 技术栈（已定）：TypeScript + Vite + React（日程 / 菜单 / 结算 / 查错账 UI）+ PixiJS（21 点、K 线画面与动画）
- 部署：静态站点，浏览器打开即玩；美术全部占位（色块 + 文字）；立绘只放固定币袋占位，不做差分切换
- 范围：无剧情的可玩 Demo。3 天日程与行动点；开局 3 金；目标余额线 100；赌场 21 点、炒股、打工查错账；自选难度；失败直接进结局。已去掉开户押金和典当。Demo 不做证据商店、不做设局反转玩法。
- 正式数值表：`/workspace/planning/params_v0.3.7.json`（策划已定为第一章经济正式表；经济数字与前一正式表相同。对齐来源以 JSON `aligned_story` 为准：剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等））

## 变更记录

### v0.8.2（2026-12-04，Asia/Shanghai）

查错账实发的 `floor` 改为向下取整到**整金**，不是取到分。满额先乘疲惫工资倍率得到 `fullCents`（分），`score = max(0, 正确勾选数 − falseMarkPenalty × 误标数)`，实发（分）= `Math.floor(fullCents * score / errorRows / 100) * 100`。整个比例只在最后取整一次，中间不再提前取整。标准档 D1 满额 7 金、3 个错行：全对 7 金；对 2 错 1 为 2 金；对 2 无误标为 4 金；不标为 0 金。

### v0.8.1（2026-12-04，Asia/Shanghai）

策划答复（对 v0.8 口径问题）：

- `fatigueAffectsWinRate` **定为 `false`**，不再是待确认项，已从第 8 节移除。`accuracy_pp` 只用于股票（stock）与查账（audit）的模拟；下一版 params 将加 `accuracy_pp.applies_to = ["stock","audit"]`。类型预留该可选字段；缺省时按此含义解释。21 点实际胜率公式不再含疲惫项。
- 查错账新结算（将写入 params v0.3.8 的 `audit.false_mark_penalty`、`audit.max_marks`）：实发 = `floor(满额 × max(0, 正确勾选数 − 误标数) ÷ 错误行总数)`；勾选上限 = 错误行数 + 1，超出由 UI 禁止。`WorkConfig` 增加这两个可选字段，默认 `false_mark_penalty=1`、`max_marks=错误行数+1`。v0.3.8 发布前代码先用这两项默认值。
- 第 8 节 21 点牌谱口径对齐：胜负先按 p 独立抽取，再生成牌面并打散；看明牌对着打，额外收益上限是 0pp。

### v0.8（2026-12-04，Asia/Shanghai）

对照 QA 对 demo PR #1 的口径问题（报告见 Cursor Canvas「PR #1 玩法 Demo 评审」），写入下列决定。正式数值表仍为 `params_v0.3.7.json`，经济数字不变。

- 疲惫是否影响 21 点胜率：策划未写明 `accuracy_pp` 作用于 21 点实际胜率；`sim_v036.py`（v0.3.7 未另做 sim_v037）也不扣这项。做成可配开关 `fatigueAffectsWinRate`，**默认 false**，标「待策划确认」。若开启，则 `p = clip(winRate + 破绽加成 + accuracy_pp/100)`，clip 为 `[0.05, 0.97]`。
- 炒股方向正确率与查错账正确率标为 `simOnly`：只约束策划模拟器与平衡验算，Demo 由玩家自己选择，代码不拿这些数字掷骰。Demo 里疲惫只作用于工资倍率、商店价格倍率，以及上一款开关。
- 允许 `cancelSelection`：从难度页退回日程，不扣行动点、次数、金币，也不触发「这一眼」。`GameCommands` 同时补上 `acknowledgeSealReceipt()`。
- 0 把离场不算「有效进一次」，语义同 `cancelSelection`（修 BUG-01）。「这一眼」先用后扣的计费点是「启用后至少打完一把」。
- 取消平局重发：发牌器不生成推荐打法下的平局牌面；玩家偏离后若桌面打平，退还本金、算作打了一把，不重发。内部生成重试上限为 `generatorMaxRetries`（建议 50），超过则用预置牌谱兜底，对玩家不可见。
- 发挥档只在 `import.meta.env.DEV` 或 URL `?debug=1` 时显示，正式界面隐藏，正式环境固定正常发挥。
- BUG-02：偏离推荐打法抬高胜率不算合法偏离。输牌须程序生成并做分支校验（推荐要输的牌面，任何要/停分支都不能赢，最多打平）；赢牌只要求按推荐打法能赢。牌谱池不再按明牌固定对应。验收：大样本「反推荐打法」长期胜率 ≤ 配置 p。

### v0.7（2026-12-03，Asia/Shanghai）

正式数值表切换为 `/workspace/planning/params_v0.3.7.json`。字段对照见 `/workspace/planning/params_diff_v0.3.6_to_v0.3.7.md`：数值型字段值变化 0 个，经济数字不变，不重跑模拟。对齐来源以 JSON `aligned_story` 为准（剧情提案 v0.4.1；文中注明 v0.4.2 仅定稿收尾、结构不变，不必等）。

- 写入已拍板的 `decided.truth_plan`（铜印加强版）。第 4.7、6.8 节不再把铜印标为暂定；原 pending 下的方案一占位已从正式表删除。
- 新增并归类：`seal_receipt`（编号「三印·己巳·一七四」，D1 白天出门前必经、不占行动点）为 **Demo 必做流程占位**；`chapter_restart` 为 **Demo 必做重开规则**（推荐值已写入状态机，status 仍为「暂定，待制作人确认」）；`confession_letter.pre_letter_ui` 与 `trap_fail_endings`（甲乙丙，都只露印号一角）为 **仅正式版**。
- `confession_letter.status` 与 `semi_guidance.status` 示例改为 JSON 现值「暂定，待制作人确认」。设局失败不可读档仍为已拍板。
- 第 8 节删除已废止的「按累计失败次数开放每日清晨档 / 简易模式」项，以及已删除的铜印暂定引用；补上 `chapter_restart` 待确认项。提问点与验货仍只在正式版做，Demo 徽标不扣点。
- 同步 `demo-types.ts`。

### v0.6（2026-12-03，Asia/Shanghai）

正式数值表切换为 `/workspace/planning/params_v0.3.6.json`。字段对照见 `/workspace/planning/params_diff_v0.3.5_to_v0.3.6.md`。正式表已按制作人决定回写每把独立随机（`blackjack.session_model = per_hand_independent_bernoulli`）。所有数值以 JSON 文件为准。

- 21 点桌面规则：删除现行固定下注比、储备金与旧按日手注上限字段（对应正式表已删的 `bet_fraction` / `bet_reserve` / `standard_hand_caps`）。新增 `blackjack.table_rules`：`min_bet = 1`；`standard_bet_cap_by_day` 为 3/8/40；`bet_cap_effective_by_diff` 简单 2/6/28、困难 4/12/60；引导下注 `guided_bet_fraction` 为余额不足 10 金时 0.50、否则 0.65（界面推荐，不强制）。
- 简单档 21 点胜率修正由 −5pp 改为 +5pp（`difficulty.blackjack_win_rate_delta.简单 = 0.05`），简单+正常每把 p = 0.85。
- v0.5 留空的破产保护并入 `tableRules.newbieProtection`：建议 D1、D2 每场第一次输退回本金。破绽 `effect` 填入建议值：本场每把 `winRateBonus = 0.12`（`dealer_tell.win_rate_bonus_pp = 12`），且 `refundFirstLoss = true`。二者均做成可配开关（`newbieProtection.enabled`、`dealerTell.effect.winRateBonus`、`refundFirstLoss`），标注「待制作人确认」。
- 发现澜羽后正确率统一为 `stock.clue_correct_rate_if_found = 0.90`；删除 `skill.clue_stock_accuracy_bonus` / `floor` 及原先并存的另一汇总值说明。
- 新增 `question_points`、`inspection`、`evidence_prices.E1_direct_without_E1a`：归入仅第一章正式版（理由见第 4.9 节）。Demo 徽标「端详/验货」仍是发现交互，不扣提问点。
- 设局失败不可读档已由正式表写明（`confession_letter.trap_fail_no_save_load = true`，`confession_letter.status` 为「半引导已定；设局失败不可读档」），与本文 v0.5 一致。
- 同步第 4.2、4.3、4.5、6.1、6.3、6.5、7、8 节与 `demo-types.ts`。

### v0.5（2026-12-03，Asia/Shanghai）

制作人决定（经策划转达）：21 点废弃「每场 5 把固定赢 4 把 / 按期望赢把数发牌控制」（含 `sessionTargetWins`），改为每把独立随机；标准难度、正常发挥胜率仍为 80%，每天最多 5 把。前期破产率如何稳住，待 `params` v0.3.6，本文不自编数值。设局失败已定为不可读档，直接进入失败结局（`allowLoadAfterSetupFail` 固定为 `false`，去掉待拍板标注）。

- 第 6.1 节改为：每把先按配置 `winRate` 掷出输赢，再生成符合该结果的牌面。
- `blackjack.json` 与类型去掉本场目标赢把数；破绽效果改为可配 `effect`（如 `winRateBonus` 或 `forceWinHands`），具体值标「占位，待 v0.3.6」。增加可选「破产保护」配置位，类型留空，标「待 v0.3.6」。
- 第 7 节 21 点验收改为：大量把数的胜率逼近配置胜率（标准+正常约 80%），不再验收「每场正好 4/5」。
- 第 8 节移除「设局失败能否读档」；「瞎玩 48%」与「跨场隐性发挥」按独立判定模型重写。

### v0.4（2026-12-03，Asia/Shanghai）

正式数值表切换为 `/workspace/planning/params_v0.3.5.json`。字段对照见 `/workspace/planning/params_diff_v0.3.4_to_v0.3.5.md`：数值型变化 0 个；新增 16 键、修改 8 键、删除 1 键。删除与修改全部落在 `confession_letter` / `evidence_notes` 或表头元数据（`version`、`notes`、`aligned_story`），**无一落入 Demo 必做玩法**。

- 文中正式表引用改为 v0.3.5；`alignedStory` 改为「剧情提案 v0.3.2」。
- 删除 `confession_letter.sentences[5].recommended`（第 6 句），改为 `recommended_with_E9` / `recommended_without_E9`。第 5、第 6 句均按是否持有 E9 各显示一套候选，每套只有一条推荐，不同时列出两套。
- 补充开匣完整条件（选中第 4 句杠杆，且第 5、6 句至少选中一句错句）、两句都选中时的过场台词、开匣前提示门槛表达式。`setup.json` 与类型已更新，仍标为只预留、Demo 不实现。

### v0.3（2026-12-03，Asia/Shanghai）

正式数值表切换为 `/workspace/planning/params_v0.3.4.json`（跳过 v0.3.3）。字段对照见 `/workspace/planning/params_diff_v0.3.2_to_v0.3.4.md`：经济数值字段与前一正式表 `params_v0.3.2.json` 完全一致（数值型变化 0 个），只改了 `version`、`notes`，并新增 106 个键。

- 文中正式表引用全部改为 v0.3.4；抽查确认原经济数字仍一致。
- stock 的发现条件与公司名写入 Demo 必做的 `stocks.json` schema、示例与类型（澜羽托运 / 金港公估 / 北矶航业；最早 D2 白天；D1 端详也不算发现）。
- `setup.json` 预留接口改为半引导模型（句位锁定、每句从 2–3 个候选里挑一句、第 5 句按是否持有 E9 分版本、完美/部分/失败判定、罗兰·奎须先有 E2、章程开匣例外）。新增可配置开关 `halfGuideEnabled`、`allowLoadAfterSetupFail`，均标注「待制作人拍板」。Demo 里程碑仍不实现设局玩法。配置表需求 v0.1 里的设局接口以 v0.3.4 为准，不再使用「六句全文固定、不能选句」的旧预留写法。
- v0.3.4 新增字段按范围归类：office、卡名、stock 发现与公司名为 Demo 必做配置；`confession_letter`、`evidence_notes`、`roland_kui`、`charter_exception` 为正式版预留；`aligned_story` 为文档对齐元数据。

### v0.2（2026-12-03，Asia/Shanghai）

依据策划《配置表与接口需求 v0.1》对原第 8 节 18 条缺口的答复，以及正式表 `params_v0.3.2.json`：

- 14 条定值项（原缺口 1、2、3、4、5、6、7、10、11、12、13、15、16、18）写入第 4 节 JSON 与第 6 节规则，去掉「待策划确认」占位。
- 4 条待制作人拍板项（原 8、9、14、17）按策划推荐值实现为占位，并明确标注「待制作人拍板」。
- 同步定名：月鉴事务所、澜羽托运、金港公估、北矶航业、破绽「这一眼」、F1「№7 内定买家名单」、F3「遇难者家属委托书」。
- 新增第一章设局接口：写死的 `confession_lines` 六句、`open_box_steps` 11 步、三证与结局判定；标清 Demo 必做 / 正式版才做。旧的错句挑选与特定纠正词机制已删除，本文不要求实现。
- 铜印作为谜底、设局失败后能否读档：仍标暂定。
- 第 8 节改为剩余未决清单。

### v0.1（2026-12-03，Asia/Shanghai）

首版框架与接口，数值暂以 v0.3.2 模拟与 v0.3.1 工作簿对照写入，缺口列入第 8 节。

---

## 数值口径（必读）

**正式来源是 `/workspace/planning/params_v0.3.7.json`**（策划已定为第一章经济正式表；经济数字与前一正式表相同，本版不重跑模拟）。算法与默认配置以该文件及本文第 4–6 节为准。对齐来源以 JSON `aligned_story` 为准：剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）。不要把 `alignedStory` 单独改写成「剧情 v0.4.2」而丢掉 v0.4.1 的对齐说明。

不要回退到已删除的固定下注比 / 储备金 / 旧按日手注上限（正式表已删 `bet_fraction`、`bet_reserve`、`standard_hand_caps`），也不要回退到 v0.3.1 的单手上限 5/12/22、下注比 0.45、储备 2，也不要发 +15 开户押金。简单档 21 点胜率修正以 `difficulty.blackjack_win_rate_delta.简单 = 0.05`（+5pp）为准。单注上限以 `blackjack.table_rules.bet_cap_effective_by_diff` 的写定值为准。设局接口以 v0.3.7 的半引导模型为准（见第 4.7 节）。21 点会话模型以 `blackjack.session_model = per_hand_independent_bernoulli` 为准。设局失败不可读档（`allowLoadAfterSetupFail = false`，`confession_letter.trap_fail_no_save_load = true`），直接进入失败结局（已拍板）。第一章真相已定为 `decided.truth_plan`：铜印加强版（已拍板）。

金额在运行时用「分」记账（1 金 = 100 分）。黑杰克 3:2 记为赢得 150 分 / 100 分本金，可整除。

凡仍标注「待制作人拍板」或「待制作人确认」的项按策划建议值写入配置，实现时必须保留该标注，不得写成已拍板。`newbieProtection.enabled`、`dealerTell.effect.winRateBonus`、`dealerTell.effect.refundFirstLoss`、`chapter_restart`、`halfGuideEnabled` 与 `confession_letter.status`（半引导）均标「暂定，待制作人确认」。

`fatigueAffectsWinRate` **已定为 `false`**：`accuracy_pp` 只用于 stock / audit 的模拟（预留可选字段 `applies_to: ["stock","audit"]`），不进入 21 点胜率。炒股 / 查错账的发挥正确率字段为 `simOnly`，Demo 不用于掷骰。

---

## 1. 目录结构

建议仓库根目录如下。本文件实现后应同步进仓库 `docs/demo-architecture.md`；类型可直接复制同目录 `demo-types.ts` 到 `src/core/types.ts`。

```text
cardinal-game/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── docs/
│   └── demo-architecture.md
├── public/
│   └── data/                      # 运行时 fetch 的 JSON（也可用 import）
│       ├── game.json              # 天数、行动点、开局金币、余额线、食宿、定名
│       ├── blackjack.json         # 21 点胜率、上限、发牌控制、平局规则
│       ├── stocks.json            # 普通股、线索股、仓位、logo、发现
│       ├── work.json              # 查错账底薪、处数、题目、提示
│       ├── items.json             # 道具「这一眼」
│       ├── endings.json           # Demo 通关 / 失败（100 金线）
│       └── setup.json             # 第一章正式版：半引导忏悔信、判定、章程例外（Demo 不跑）
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── App.tsx
│   │   └── GameController.ts      # 主流程：标题→日程→小游戏→结算→结局
│   ├── core/
│   │   ├── types.ts
│   │   ├── state/
│   │   │   ├── GameStore.ts
│   │   │   └── save.ts
│   │   ├── events/
│   │   │   └── EventBus.ts
│   │   ├── schedule/
│   │   │   └── ScheduleService.ts
│   │   ├── economy/
│   │   │   └── EconomyService.ts
│   │   ├── items/
│   │   │   └── ItemService.ts
│   │   └── ending/
│   │       └── EndingService.ts   # Demo：D3 夜结算后判 100 金线
│   ├── minigames/
│   │   ├── types.ts
│   │   ├── registry.ts
│   │   ├── blackjack/
│   │   │   ├── BlackjackGame.ts
│   │   │   └── dealControl.ts
│   │   ├── stock/
│   │   │   ├── StockGame.ts
│   │   │   ├── priceEngine.ts
│   │   │   └── logo.ts            # 由澜羽 15 跳曲线生成三蜡封 + 羽形剪影
│   │   └── work/
│   │       └── WorkGame.ts
│   ├── pixi/
│   │   ├── PixiHost.tsx
│   │   ├── blackjackView.ts
│   │   └── stockView.ts
│   ├── ui/
│   │   ├── screens/
│   │   │   ├── TitleScreen.tsx
│   │   │   ├── ScheduleScreen.tsx
│   │   │   ├── DifficultyScreen.tsx
│   │   │   ├── SettlementScreen.tsx
│   │   │   └── EndingScreen.tsx
│   │   └── components/
│   │       ├── GoldHud.tsx
│   │       ├── LedgerList.tsx
│   │       └── PortraitBag.tsx    # 固定币袋立绘占位，无差分
│   ├── data/
│   │   ├── loadConfig.ts
│   │   └── schemas.ts
│   └── styles/
│       └── tokens.css
└── README.md
```

模块边界：

- `core/` 纯 TypeScript，不依赖 React / Pixi，便于单测和以后抽到小游戏平台。
- `minigames/` 只依赖 `core/types` 与配置，通过 `MiniGameResult` 把金币变化交回账本，自己不直接改 `GameState.gold`。
- `ui/` 只通过 `GameController` 与 EventBus 发命令；`pixi/` 只负责演出，规则在 `minigames/`。
- `public/data/setup.json` 与设局相关类型：**第一章正式版才实现玩法**。Demo 里程碑不读取该文件、不进入拍卖会状态机。

---

## 2. 模块划分与依赖关系

### 2.1 职责

| 模块 | 职责 | 范围 |
| --- | --- | --- |
| 核心状态 / 存档 | 唯一的 `GameState`；序列化到 `localStorage`；读档恢复到日程界面 | Demo 必做 |
| 日程与行动点 | 3 天 × 2 时段（白/夜）；每时段 1 AP；行动：赌场 / 炒股 / 打工 | Demo 必做 |
| 经济（金币账本） | 所有金币进出记流水；食宿夜扣；D3 夜「情报筹备」占位扣费；余额不低于 0 | Demo 必做（25 金扣费为待制作人拍板的推荐值） |
| 小游戏框架 | 统一 `start(config, difficulty)` + `onResult(MiniGameResult)` | Demo 必做 |
| 21 点 | 每天最多 5 把、占 1 AP；发牌控制；「这一眼」本场生效 | Demo 必做 |
| 炒股 | 2 只普通股 + 1 只隐藏线索股；一次访问 5 跳；logo 藏 K 线 | Demo 必做 |
| 查错账 | 低收益；找出同构错账；实发按满额比例（正确勾选 − 误标）结算，勾选上限为错误行数 + 1 | Demo 必做（发题，不发证据卡） |
| 道具 | 「这一眼」：8 金、全章 1 次、D1 夜门口必得、先用后扣 | Demo 必做 |
| 结局判定（100 金线） | 仅在 D3 夜：扣食宿、再扣情报筹备（推荐），然后判余额 ≥ 100 | Demo 必做 |
| UI 层 | React 屏幕流 + Pixi 小游戏画面；占位美术；定名用月鉴事务所等 | Demo 必做 |
| 设局 / 开匣 / 三证 | 半引导呈信（句位锁定、候选句、E9 分版本）、三种判定、罗兰·奎 E2 前置、章程开匣例外 | **仅第一章正式版** |

### 2.2 依赖图

```mermaid
flowchart TB
  subgraph UI层
    UI[React 屏幕<br/>标题 / 日程 / 难度 / 结算 / 结局]
    Pixi[PixiJS 视图<br/>21 点牌面 / K 线与澜羽 logo]
  end

  subgraph 核心
    Ctrl[GameController 状态机]
    Bus[EventBus]
    State[GameStore / 存档]
    Sch[日程与行动点]
    Eco[经济账本]
    Items[道具·这一眼]
    End[结局判定·100 金线]
  end

  subgraph 小游戏
    MG[MiniGame 统一接口 / 注册表]
    BJ[21 点]
    ST[炒股]
    WK[查错账]
  end

  Data[public/data/*.json]
  Setup[setup.json / 半引导设局<br/>第一章正式版]

  UI --> Ctrl
  Ctrl --> Bus
  Ctrl --> State
  Ctrl --> Sch
  Ctrl --> Eco
  Ctrl --> Items
  Ctrl --> End
  Ctrl --> MG
  MG --> BJ
  MG --> ST
  MG --> WK
  BJ --> Pixi
  ST --> Pixi
  WK --> UI
  BJ -.-> Eco
  ST -.-> Eco
  WK -.-> Eco
  Items --> BJ
  Data --> Ctrl
  Data --> MG
  Sch --> State
  Eco --> State
  End --> Eco
  End --> State
  Setup -.-> Ctrl
```

实线是 Demo 编译期依赖；虚线表示小游戏只返回结果、由 Controller 入账。`setup.json` 对 Demo 不连入 Controller。

---

## 3. 核心 TypeScript 类型与接口定义

下列代码可直接复制到 `src/core/types.ts`（同目录 `demo-types.ts` 与此一致，并含 `rollIndependentHand` 辅助函数）。股票公司与发现条件类型属于 Demo 必做。标了「第一章正式版」的设局类型，Demo 工程可以收录，但不得在 Demo 里程碑里实现对应玩法。

```ts
/** 金币用「分」的整数，1 金 = 100，避免浮点误差；展示时 / 100 */
export type GoldCents = number;

export type DayIndex = 1 | 2 | 3;
export type TimeSlot = "day" | "night"; // 白 / 夜
export type Difficulty = "easy" | "standard" | "hard";
export type SkillBand = "novice" | "normal" | "expert"; // 发挥：校准 / 调试用
export type ActionType = "blackjack" | "stock" | "work";
export type Phase =
  | "title"
  | "seal_receipt"                 // D1 白天出门前交印回执，不占 AP，必经
  | "schedule"
  | "difficulty"
  | "minigame"
  | "action_settle"
  | "day_settle"
  | "ending";

export type EndingId = "success_threshold" | "fail_threshold";

export interface GameConfig {
  paramsVersion: "v0.3.7";
  /** 以 JSON aligned_story 为准，不要写成单独的「剧情 v0.4.2」。 */
  alignedStory: "剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）";
  officeName: "月鉴事务所";
  heroName: "幻月";
  startGoldCents: GoldCents;       // 300（3 金）
  thresholdGoldCents: GoldCents;   // 10000（100 金）
  days: 3;
  apPerDay: 2;
  lodgeCostCents: GoldCents;       // 200（2 金 / 夜）
  sleepPlace: "月鉴事务所廊下";
  maxCasinoHandsPerDay: 5;
  stockTicksPerVisit: 5;
  allowDeposit: false;
  allowPawn: false;
  sealReceipt: SealReceipt;
  chapterRestart: ChapterRestart;
  /**
   * D3 夜食宿之后、判 100 之前扣除的占位证据费。
   * 推荐 25 金。待制作人拍板。
   */
  demoEvidenceBundleCents: GoldCents;
}

export interface DayState {
  day: DayIndex;
  slot: TimeSlot;
  apRemaining: number;             // 当日剩余 AP，开日 = 2
  casinoHandsLeft: number;         // 当日剩余可打把数，开日 = 5
  lodgePaid: boolean;
  sleptInHall: boolean;
}

export interface LedgerEntry {
  id: string;
  day: DayIndex;
  slot: TimeSlot | "boot" | "ending";
  source:
    | "boot"
    | "blackjack"
    | "stock"
    | "work"
    | "lodge"
    | "item"
    | "blackjack_refund"
    | "demo_evidence_bundle"
    | "debug";
  amountCents: GoldCents;          // 入正出负
  balanceAfterCents: GoldCents;
  note: string;
  meta?: Record<string, unknown>;
}

export interface Economy {
  goldCents: GoldCents;
  ledger: LedgerEntry[];
}

export interface Item {
  id: "dealer_tell";
  name: "这一眼";
  priceCents: GoldCents;           // 800
  granted: boolean;                // D1 夜门口必得
  owned: boolean;
  usesLeft: number;                // 全章 1 次，用完为 0
  pendingChargeCents: GoldCents;   // 先用后扣：场后扣，不够扣到 0
}

export interface Action {
  id: string;
  type: ActionType;
  day: DayIndex;
  slot: TimeSlot;
  difficulty: Difficulty;
  apCost: 1;
}

export interface MiniGameStartConfig {
  gameId: ActionType;
  difficulty: Difficulty;
  day: DayIndex;
  slot: TimeSlot;
  /** 正式环境固定 'normal'。新手/高手仅 import.meta.env.DEV 或 ?debug=1 时显示 */
  skillBand: SkillBand;
  goldCents: GoldCents;
  fatigueTier: 0 | 1 | 2;
  extra: BlackjackStartExtra | StockStartExtra | WorkStartExtra;
}

export type BlackjackWinRateTable = Record<SkillBand, Record<Difficulty, number>>;

/**
 * 破绽效果。建议值来自 params v0.3.6（`dealer_tell.win_rate_bonus_pp`、`refund_first_loss`）。
 * 待制作人确认，不得写成已拍板。
 */
export interface DealerTellEffect {
  status: "pending_producer_confirm";
  note: "待制作人确认。以下为 params v0.3.6 建议值。";
  /** 建议 0.12。取 0 视为关闭加成。对应 dealerTell.effect.winRateBonus */
  winRateBonus: number;
  /** 建议 true。为 false 则破绽不退本场首输。对应 dealerTell.effect.refundFirstLoss */
  refundFirstLoss: boolean;
}

/**
 * 新客保本（v0.5 空的破产保护配置位已并入此结构）。
 * 建议值来自 `blackjack.table_rules.newbie_protection`。待制作人确认。
 */
export interface NewbieProtection {
  status: "pending_producer_confirm";
  note: "待制作人确认。以下为 params v0.3.6 建议值。关闭 enabled 则不退本金。";
  enabled: boolean;                // 建议 true
  days: number[];                  // 建议 [1, 2]
  rule: "每场第一次输的那把退回本金";
  changesSampling: false;          // 仍按 p 抽样，只改金币
}

export interface GuidedBetFraction {
  goldBelow: number | null;        // 10；末档为 null 表示否则
  fraction: number;                // 0.50 / 0.65
}

export interface BlackjackTableRules {
  minBet: 1;
  standardBetCapByDay: [3, 8, 40];
  betCapEffectiveByDiff: Record<Difficulty, [number, number, number]>;
  guidedBetFraction: GuidedBetFraction[];
  guidedBetNote: string;
  newbieProtection: NewbieProtection;
}

export interface BlackjackStartExtra {
  handsLeftToday: number;
  tellActive: boolean;
  minBetCents: GoldCents;          // 100（1 金）
  betCapCents: GoldCents;          // 按当日与难度取 table_rules.bet_cap_effective_by_diff
  guidedBetFraction: number;       // 余额不足 10 金为 0.50，否则 0.65；仅推荐
  newbieProtectionApplies: boolean;
  tellWinRateBonus: number;        // 破绽未启用或开关关闭时为 0
  tellRefundFirstLoss: boolean;
  winRate: number;                 // 本把独立胜率（含难度修正与已启用的破绽加成，已经 clip）
}

export interface StockHolding {
  stockId: string;
  amountCents: GoldCents;
}

export interface StockStartExtra {
  clueFound: boolean;
  holdings: StockHolding[];        // 每次访问独立开仓，开场为空
}

export interface WorkStartExtra {
  /* 预留 */
}

export type MiniGameOutcome = "win" | "lose" | "draw" | "complete";

export interface MiniGameResult {
  gameId: ActionType;
  difficulty: Difficulty;
  outcome: MiniGameOutcome;
  deltaCents: GoldCents;           // 本场净变化（含黑杰克 3:2，不含事后扣「这一眼」）
  detail: BlackjackResultDetail | StockResultDetail | WorkResultDetail;
  flags?: {
    clueDiscovered?: boolean;
    tellConsumed?: boolean;
    /** 0 把 / 未开局离场：必须为 true，且 deltaCents=0、tellConsumed 不得为 true */
    earlyAbort?: boolean;
    countedAsVisit?: boolean;      // 21 点：handsPlayed >= 1 才为 true
  };
}

export interface BlackjackResultDetail {
  handsPlayed: number;
  handsWon: number;
  handsLost: number;
  naturalBlackjacks: number;
  tellUsed: boolean;
  winRate: number;                 // 本场每把使用的独立胜率（含已启用破绽加成）
  firstLossRefunded: boolean;
  refundTotalCents: GoldCents;
  handLogs: Array<{
    index: number;
    betCents: GoldCents;
    rolled: "win" | "lose";        // 本把按 winRate 掷出的结果
    actual: "win" | "lose" | "push";
    isNatural: boolean;
    playerTotal: number;
    dealerTotal: number;
    followedAdvice: boolean;
    refunded: boolean;             // 本场首输且保护/破绽退本金生效
    refundCents: GoldCents;
  }>;
}

export interface StockResultDetail {
  stockId: string;
  ticks: number;
  startPositionCents: GoldCents;
  endPositionCents: GoldCents;
  usedClueStock: boolean;
  discoveredThisVisit: boolean;
}

/** 查错账配置。falseMarkPenalty / maxMarks 将对应 params v0.3.8 的 audit.*；缺省用默认值。 */
export interface WorkConfig {
  /** 默认 1。对应即将发布的 audit.false_mark_penalty */
  falseMarkPenalty?: number;
  /** 勾选上限。缺省为该日错误行数 + 1。对应即将发布的 audit.max_marks */
  maxMarks?: number;
}

export const WORK_FALSE_MARK_PENALTY_DEFAULT = 1 as const;

export function resolveWorkMaxMarks(errorRows: number, configured?: number): number {
  return configured ?? errorRows + 1;
}

/**
 * 实发向下取整到整金，只在最后取整一次（v0.8.2）。
 * paidCents = floor(fullCents × score / errorRows / 100) × 100
 * score = max(0, 正确勾选数 − falseMarkPenalty × 误标数)
 * fullCents 已是满额乘过疲惫工资倍率后的分，中间不再取整。
 * v0.3.8 发布前使用默认 penalty=1。
 */
export function workPaidCents(opts: {
  fullCents: GoldCents;
  correctMarks: number;
  falseMarks: number;
  errorRows: number;
  falseMarkPenalty?: number;
}): GoldCents {
  if (opts.errorRows <= 0) return 0;
  const penalty = opts.falseMarkPenalty ?? WORK_FALSE_MARK_PENALTY_DEFAULT;
  const score = Math.max(0, opts.correctMarks - penalty * opts.falseMarks);
  return Math.floor((opts.fullCents * score) / opts.errorRows / 100) * 100;
}

export interface WorkResultDetail {
  spots: number;                   // 错误行总数
  found: number;                   // 正确勾选数
  falsePositives: number;          // 误标数
  maxMarks: number;                // 勾选上限（默认 spots+1）
  falseMarkPenalty: number;        // 默认 1
  fullCents: GoldCents;            // 满额（含疲惫工资倍率）
  paidCents: GoldCents;            // 实发，写入 MiniGameResult.deltaCents
  baseCents: GoldCents;
  perSpotCents: GoldCents;
  hints: string[];
}

export interface MiniGame {
  readonly id: ActionType;
  start(
    config: MiniGameStartConfig,
    hostEl: HTMLElement,
    onResult: (result: MiniGameResult) => void,
  ): { stop: () => void };
}

export interface FatigueState {
  streak: 0 | 1 | 2;
  /** 0 = 无；1 = 疲惫 I（工资 ×0.8）；2 = 疲惫 II（工资 ×0.6，商店 ×1.5）。accuracy_pp 不进 21 点。 */
  tier: 0 | 1 | 2;
}

/**
 * 疲惫正确率扣减（simOnly）。
 * appliesTo 预留：下一版 params 将写 accuracy_pp.applies_to = ["stock","audit"]。
 * 缺省时按只用于股票与查账模拟解释，不作用于 21 点。
 */
export interface FatigueAccuracyPp {
  accuracyPp: -10 | -20;
  appliesTo?: Array<"stock" | "audit">;
}

export interface Ending {
  id: EndingId;
  title: string;
  body: string;
  passed: boolean;
  finalGoldCents: GoldCents;
}

export interface GameState {
  schemaVersion: 4;
  phase: Phase;
  day: DayIndex;
  slot: TimeSlot;
  days: Record<DayIndex, DayState>;
  economy: Economy;
  inventory: Item[];
  fatigue: FatigueState;
  clueFound: boolean;
  dealerTellGranted: boolean;
  /** D1 出门前交印回执已看过（不占 AP） */
  sealReceiptSeen: boolean;
  ending: Ending | null;
  lastAction: Action | null;
  lastResult: MiniGameResult | null;
  seed: number;
  createdAt: string;               // ISO，含时区偏移
}

export type GameEvents = {
  "game:started": { seed: number };
  "game:reset": { reason: "title" | "ending_retry" };
  "phase:changed": { from: Phase; to: Phase };
  "day:started": { day: DayIndex };
  "day:ended": { day: DayIndex; goldCents: GoldCents; sleptInHall: boolean };
  "ap:consumed": { day: DayIndex; slot: TimeSlot; actionType: ActionType; remaining: number };
  "action:selected": { action: Action };
  "difficulty:selected": { actionType: ActionType; difficulty: Difficulty };
  "selection:cancelled": { from: "difficulty" | "minigame_unplayed" };
  "seal:acknowledged": { number: "三印·己巳·一七四" };
  "minigame:started": { config: MiniGameStartConfig };
  "minigame:finished": { result: MiniGameResult };
  "economy:changed": { entry: LedgerEntry };
  "item:granted": { itemId: "dealer_tell"; reason: "d1_night_gate" };
  "item:used": { itemId: "dealer_tell"; day: DayIndex; slot: TimeSlot };
  "item:charged": { itemId: "dealer_tell"; chargedCents: GoldCents };
  "stock:discovered": { stockId: "lanyu_forwarding" };
  "ending:triggered": { ending: Ending };
  "save:requested": { slot: "auto" };
  "save:loaded": { atPhase: Phase };
};

export interface EventBus {
  on<K extends keyof GameEvents>(event: K, handler: (payload: GameEvents[K]) => void): () => void;
  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void;
}

export interface GameCommands {
  newGame(seed?: number): void;
  continueGame(): void;
  /** D1 出门前交印回执确认，不占 AP。 */
  acknowledgeSealReceipt(): void;
  selectAction(type: ActionType): void;
  selectDifficulty(difficulty: Difficulty): void;
  /**
   * 从难度页退回日程。不扣行动点、当天次数、金币，也不启用或扣「这一眼」。
   * 已进入小游戏但 0 把 / 未开仓 / 未开始查账即离开，必须走同一实现（不算有效进一次）。
   */
  cancelSelection(): void;
  useDealerTell(): void;           // 本场启用已授予的「这一眼」；0 把离场不得消耗或扣费
  acknowledgeSettlement(): void;
  retryFromDay1(): void;
}

/* ========== Demo 必做：股票公司与发现条件 ========== */

export interface StockDiscoveryOption {
  id: 1 | 2 | 3;
  how: string;
  note?: string;
  optionalHook?: string;
}

export interface StockDiscovery {
  automatic: false;
  earliest: "D2_day";
  earliestSlot: "d2_day";
  /** D1：徽标已挂，端详/验货也不能完成发现，不能按大波动交易 */
  d1: string;
  anyOneOf: StockDiscoveryOption[];
  simFoundAtActionIndex: 2;
}

export interface OrdinaryStockDef {
  id: "goldport_appraisal" | "northreef_shipping";
  name: "金港公估" | "北矶航业";
  color: string;
  initialPrice: number;
  tickMax: 0.1;
  logo: string;
  maxTickIsNormal: true;
}

export interface ClueStockDef {
  id: "lanyu_forwarding";
  hiddenName: "???";
  revealedName: "澜羽托运";
  clueName: "澜羽托运";
  business: string;                // 奥瑞港仓储托运行……
  initialPrice: number;
  ticksPerDay: 5;
  totalTicks: 15;
  earliestDiscoverSlot: "d2_day";
  profitCapped: false;
  discovery: StockDiscovery;
}

/* ========== 以下仅第一章正式版：Demo 里程碑不实现玩法 ========== */

export type ConfessionSentenceRole = "真" | "主张，开匣杠杆" | "故意错";

/** 有/无 E9 时各显示一套；每套 2–3 条、只一条推荐，不同时列出两套。 */
export interface E9CandidateSet {
  recommended: string;
  otherCandidates: string[];
}

export interface ConfessionCandidateSentence {
  n: 1 | 2 | 3 | 4 | 5 | 6;
  role: ConfessionSentenceRole;
  /** 第 1–3 句的单一推荐。第 5、第 6 句不得再使用单一 recommended（第 6 句该键已删除）。 */
  recommended?: string;
  /** 第 5、第 6 句：持有 E9 时的推荐 */
  recommendedWithE9?: string;
  /** 第 5、第 6 句：未持有 E9 时的推荐 */
  recommendedWithoutE9?: string;
  /** 把 recommended_* 与 otherCandidates 收成两套，供 UI 按是否持有 E9 只展示一套 */
  candidateSetsByE9?: {
    withE9: E9CandidateSet;
    withoutE9: E9CandidateSet;
  };
  display?: string;
  withoutE9Note?: string;
  haleCorrection?: string;
  /** 第 4 句杠杆正文；未选中则设局失败 */
  leverCandidate?: string;
  proof: string[];
  notProof?: string[];
  otherCandidates: string[];
  note?: string;
}

export interface SemiGuidance {
  positionsLocked: true;
  cannotDelete: true;
  cannotReorder: true;
  candidatesPerSentence: "2-3";
  pickOnePerSentence: true;
  status: "暂定，待制作人确认";
  rule: string;
  display: string;
}

/** 开匣前提示门槛：（完整 E1 或 Q9）+（E9×E5 对照 或 Q12）+ Q10。E8 不进门槛。 */
export interface PreBoxHintThresholdExpr {
  all: Array<{ any: string[] } | "asked_Q10">;
}

export interface PreBoxHint {
  threshold: string;
  thresholdExpr: PreBoxHintThresholdExpr;
  e8InThreshold: false;
  intentionallyStricterThanPerfect: true;
  line: string;
  notForcedB: true;
  reason: string;
}

export interface ConfessionLetter {
  status: string;
  structure: string;
  semiGuidance: SemiGuidance;
  sentences: ConfessionCandidateSentence[];
  perfectReversal: {
    must: string[];
    optional: string[];
    effect: string;
  };
  partialReversal: string;
  trapFailIf: string[];
  trapFailConsequence: string;
  /** 选中第 4 句杠杆，且第 5、第 6 句至少中一句可当场纠正的故意错句 */
  flowCompleteIf: string;
  ratingUnaffectedByHowManyErrors: true;
  /** 第 5、第 6 句都选中错句时的过场台词，不影响评级 */
  bothErrorsHitExtraLine: string;
  preBoxHint: PreBoxHint;
  /** JSON 现值：暂定，待制作人确认。设局失败不可读档仍为已拍板。 */
  preLetterUi: PreLetterUi;
  trapFailEndings: TrapFailEndings;
  trapFailNoSaveLoad: true;
}

export interface RolandKui {
  line: "印模在所内被调用过";
  prerequisite: string;
  noE2NoLine: true;
  auctionNight: string;
}

export interface CharterException {
  normal: string;
  onlyPublicOpening: string;
}

export interface EvidenceTriad {
  wash: string[];
  fact: string[];
  factMin: 2;
  factExcludes: string[];
  habit: string[];
}

export type SetupEndingId = "perfect" | "partial" | "setup_fail" | "jia" | "yi" | "bing";

/** 已拍板。对应 decided.truth_plan。加强演出仅正式版实现。 */
export interface TruthPlan {
  name: "铜印加强版";
  status: "已拍板";
  source: "经 Cardinal 转达";
  meaning: "就是剧情提案 v0.4.1 的方案一正文，没有另外的版本";
  strengthening: string[];
}

/** Demo 必做流程占位。对应 seal_receipt。D2 缴回册与开匣对号仅正式版。 */
export interface SealReceipt {
  status: "正式（铜印加强版已拍板后转为正式伏笔）";
  number: "三印·己巳·一七四";
  requiredScene: "D1 白天出门前，月鉴事务所抽屉，不占行动点，必经";
  optionalScene: string;           // 仅正式版：D2 白天褚鉴窗口办理 E2 时
  firstReadAs: string;
  afterBoxOpens: string;
  mustNot: string;
}

/**
 * Demo 必做重开规则。对应 chapter_restart。
 * status 仍为「暂定，待制作人确认」，按推荐值实现，不得写成已拍板。
 */
export interface ChapterRestart {
  status: "暂定，待制作人确认";
  rule: "允许从第 1 天清晨整章重开，已递出的信不保留，不算读档；不做简易模式";
  inRunSaveOrRewrite: false;
  countsAsSaveLoad: false;
  keepSubmittedLetter: false;
  easyMode: false;
}

/** 仅正式版。对应 confession_letter.pre_letter_ui。 */
export interface PreLetterUi {
  when: "缴 100 之后、进入逐句选择之前";
  riskPrompt: string;
  riskPromptBy: string;
  ifAskedQ7: string;
  ifReadE5OrHeardE6: string;
  huanYueLine: string;
  bothFactualOn5And6: "走结局丙";
  teachingMustNot: string;
}

export interface TrapFailEnding {
  name: string;
  trigger: string;
  closing: string;
  shows: "只露印号一角，不说破";
}

/** 仅正式版。甲乙丙都只露印号一角。Demo 失败占位可对应甲的触发（凑不满 100），不要出印面特写。 */
export interface TrapFailEndings {
  jia: TrapFailEnding;
  yi: TrapFailEnding;
  bing: TrapFailEnding;
}

export interface ChapterSetupConfig {
  scope: "chapter1_full";
  notInDemoMilestones: true;
  alignedStory: "剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）";
  confession: ConfessionLetter;
  rolandKui: RolandKui;
  charterException: CharterException;
  triad: EvidenceTriad;
  /** 待制作人拍板。推荐做成可配置；默认 true 走半引导。 */
  halfGuideEnabled: boolean;
  halfGuideEnabledStatus: "pending_producer";
  /** 已定：设局失败不可读档，直接进入失败结局。 */
  allowLoadAfterSetupFail: false;
  /** 已拍板：decided.truth_plan，铜印加强版。 */
  truthPlan: TruthPlan;
  preLetterUi: PreLetterUi;
  trapFailEndings: TrapFailEndings;
  chapterRestart: ChapterRestart;  // status 仍为暂定，待制作人确认
}
```

---

## 4. 各 JSON 配置的 schema 与示例

所有路径相对 `public/data/`。金额在 JSON 里用「金」的小数书写，加载时乘 100 转为分。未另作说明的数值均来自 `params_v0.3.7.json`。

### 4.1 `game.json` — 全局、日程、定名

```json
{
  "paramsVersion": "v0.3.7",
  "source": "/workspace/planning/params_v0.3.7.json",
  "official": true,
  "officeName": "月鉴事务所",
  "heroName": "幻月",
  "heroAddress": ["幻月", "幻月小姐", "鉴价师"],
  "startGold": 3,
  "thresholdGold": 100,
  "days": 3,
  "slots": ["day", "night"],
  "apPerDay": 2,
  "lodgeCost": 2,
  "fatigueEnabled": true,
  "sleepPlace": "月鉴事务所廊下",
  "maxCasinoHandsPerDay": 5,
  "stockTicksPerVisit": 5,
  "allowDeposit": false,
  "allowPawn": false,
  "fatigue": {
    "tier1": { "afterUnpaidNights": 1, "accuracyPp": -10, "appliesTo": ["stock", "audit"], "wageMul": 0.8, "shopMul": 1.0 },
    "tier2": { "afterUnpaidNights": 2, "accuracyPp": -20, "appliesTo": ["stock", "audit"], "wageMul": 0.6, "shopMul": 1.5 },
    "accuracyPpNote": "accuracy_pp 只用于 stock/audit 模拟。appliesTo 预留，对应下一版 params 的 accuracy_pp.applies_to；缺省时按 [stock,audit] 解释。不作用于 21 点（fatigueAffectsWinRate 已定为 false）。",
    "cap": 2
  },
  "shopMulAppliesTo": ["npc_pu_san", "npc_zhou_mian", "loc_telegraph", "npc_aivi"],
  "shopMulExempt": ["E5", "dealer_tell"],
  "shopMulExemptFormal": {
    "note": "仅正式版商店。疲惫 II 加价排除见 lodging.cannot_pay.fatigue_II.price_exempt：E5 报摊、麻婆处 E4_half、麻婆处 F3。F3 若在艾薇处买仍 ×1.5。Demo 不实装这些商店。",
    "items": ["E5", "E4_half@mapo", "F3@mapo"]
  },
  "judgeAt": "after_d3_night_lodge_and_placeholder_evidence",
  "demoEvidenceBundle": {
    "status": "pending_producer",
    "note": "待制作人拍板。以下为策划推荐值。",
    "gold": 25,
    "label": "情报筹备（正片买证据的占位）",
    "composition": { "E7": 8, "E5": 3, "E2": 8, "E3": 6 },
    "ifCannotPayBundle": "deduct_to_zero_then_judge"
  },
  "actions": [
    { "id": "blackjack", "label": "赌场 21 点", "apCost": 1, "place": "赌场·荷官沈秋" },
    { "id": "stock", "label": "交易所炒股", "apCost": 1, "place": "交易所·艾薇" },
    { "id": "work", "label": "账房查错账", "apCost": 1, "place": "账房街·周记账房" }
  ],
  "npc_shen_qiu": { "name": "沈秋", "alias": "骰子沈", "gender": "female" },
  "office": {
    "name": "月鉴事务所",
    "formal_name": "月鉴事务所",
    "rename_note": "事务所正式名一律使用月鉴事务所（含回所、开所表述）。"
  },
  "alignedStory": "剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）",
  "evidenceDisplayNames": {
    "F1": "№7 内定买家名单",
    "F3": "遇难者家属委托书",
    "E4_half": "软底靴传闻"
  },
  "sealReceipt": {
    "status": "正式（铜印加强版已拍板后转为正式伏笔）",
    "number": "三印·己巳·一七四",
    "requiredScene": "D1 白天出门前，月鉴事务所抽屉，不占行动点，必经",
    "demoRequired": true,
    "demoNote": "Demo 必做流程占位：新游戏进入 D1 第一次日程前必经此节点，不占 AP、不扣金。文案可用占位，编号用本配置。D2 缴回册、开匣后对号与 must_not 阅读规则仅正式版。",
    "optionalScene": "D2 白天褚鉴窗口办理 E2 时，缴回册可能再次闪过同一编号",
    "firstReadAs": "对 A 的补强（真印也会出事、旧号仍在册、官方记录可被改写）",
    "afterBoxOpens": "同一编号会出现在匣中",
    "mustNot": "不得在准备日暗示匣中是这枚印，也不得把回执上的号与№7 的蜡封直接对上"
  },
  "chapterRestart": {
    "status": "暂定，待制作人确认",
    "note": "待制作人确认。以下为 params v0.3.7 建议值，不得写成已拍板。已废止：按累计失败次数开放每日清晨档位的简易模式。",
    "rule": "允许从第 1 天清晨整章重开，已递出的信不保留，不算读档；不做简易模式",
    "inRunSaveOrRewrite": false,
    "countsAsSaveLoad": false,
    "keepSubmittedLetter": false,
    "easyMode": false
  }
}
```

行动点：每天白/夜 2 AP，3 天共 6 AP。与 params `prep_days=3`、`slots_per_day=2` 一致。`office` 与 `evidenceDisplayNames`（含 F1 / F3 / E4_half 卡名）属于 Demo 必做定名配置；Demo 仍不实装证据商店，也不发放这些卡。`sealReceipt` 与 `chapterRestart` 属于 Demo 必做流程（见第 4.10、第 5 节）：前者是 D1 出门前不占 AP 的必经节点，后者是失败后的整章重开规则（仍标待制作人确认）。

### 4.2 `blackjack.json` — 21 点

全部字段以 `/workspace/planning/params_v0.3.7.json` 为准。会话模型为 `blackjack.session_model = per_hand_independent_bernoulli`（每把独立判定）。单注上限以 `table_rules.bet_cap_effective_by_diff` 的写定值为准。`newbieProtection` 与破绽 `effect` 按建议值写入，但必须保留「待制作人确认」标注。

```json
{
  "source": "/workspace/planning/params_v0.3.7.json",
  "sessionModel": "per_hand_independent_bernoulli",
  "winRateDefinition": "标准难度、正常发挥、推理后、不含荷官破绽，已定为每把胜率 80%。每把独立随机抽样（win = rng.random() < p），不预先决定一场赢几把，不用伪随机序列。",
  "payout": { "win": 1.0, "naturalBlackjack": 1.5, "naturalAmongWins": 0.08, "push": 0 },
  "maxHandsPerDay": 5,
  "apCost": 1,
  "allowDouble": false,
  "allowSplit": false,
  "allowInsurance": false,
  "generatePush": false,
  "ignorePush": true,
  "accidentalPush": "refund_count_as_hand_no_redeal",
  "generatorMaxRetries": 50,
  "loseHandValidation": "no_deviate_branch_can_win_push_allowed",
  "winHandValidation": "recommended_play_wins",
  "cardBookNotKeyedByUpcard": true,
  "fatigueAffectsWinRate": {
    "status": "decided",
    "enabled": false,
    "note": "已定：不把疲惫 accuracy_pp 计入 21 点实际胜率。accuracy_pp 只用于 stock/audit 模拟。"
  },
  "skillBaseWinRate": { "novice": 0.68, "normal": 0.80, "expert": 0.88 },
  "difficulty": {
    "easy":     { "winRateDelta": 0.05, "capMul": 0.7 },
    "standard": { "winRateDelta": 0.00, "capMul": 1.0 },
    "hard":     { "winRateDelta": -0.02, "capMul": 1.5 }
  },
  "winRate": {
    "novice":  { "easy": 0.73, "standard": 0.68, "hard": 0.66 },
    "normal":  { "easy": 0.85, "standard": 0.80, "hard": 0.78 },
    "expert":  { "easy": 0.93, "standard": 0.88, "hard": 0.86 }
  },
  "clip": [0.05, 0.97],
  "tableRules": {
    "minBet": 1,
    "standardBetCapByDay": [3, 8, 40],
    "betCapEffectiveByDiff": {
      "easy": [2, 6, 28],
      "standard": [3, 8, 40],
      "hard": [4, 12, 60]
    },
    "guidedBetFraction": [
      { "goldBelow": 10, "fraction": 0.50 },
      { "goldBelow": null, "fraction": 0.65 }
    ],
    "guidedBetNote": "界面推荐，不强制；模拟玩家照推荐下注",
    "newbieProtection": {
      "status": "pending_producer_confirm",
      "note": "待制作人确认。以下为 params v0.3.6 建议值，不是已拍板定值。关闭 enabled 则不退本金。对应 blackjack.table_rules.newbie_protection。",
      "enabled": true,
      "days": [1, 2],
      "rule": "每场第一次输的那把退回本金",
      "changesSampling": false
    }
  },
  "dealerTellEffect": {
    "status": "pending_producer_confirm",
    "note": "待制作人确认。以下为 params v0.3.6 建议值（dealer_tell.win_rate_bonus_pp = 12，refund_first_loss = true）。winRateBonus 取 0 视为关闭加成；refundFirstLoss 为 false 则破绽不退本场首输。",
    "winRateBonus": 0.12,
    "refundFirstLoss": true
  },
  "livePlay": {
    "liveSkillBand": "normal",
    "noviceExpertAreDebugOnly": true,
    "debugSkillBandVisibleWhen": ["import.meta.env.DEV", "url:?debug=1"],
    "productionSkillBand": "normal",
    "hiddenCrossSessionSkillDetect": false,
    "followAdviceEqualsRolled": true,
    "deviateUsesRealCompare": true,
    "deviateLongRunWinRateMustNotExceedP": true
  }
}
```

下注：玩家在 `[minBet, 当日 cap]` 内自选，且不超过当前余额；界面按 `guidedBetFraction` 给出推荐（余额不足 10 金 → 50%，否则 65%），**不强制**。单注上限以 `betCapEffectiveByDiff` 为准（对应 `blackjack.table_rules.bet_cap_effective_by_diff`），不要再乘 `capMul` 取整——困难 D1 写定为 4，不是 3×1.5 再四舍五入。余额不足 1 金（`min_bet`）则提前结束本场。

单手 EV（占推荐注，`p*(1+0.08*0.5)-(1-p)`，按上表 `winRate`、不含破绽与退本金）：简单 0.489 / 0.734 / 0.897；标准 0.387 / 0.632 / 0.795；困难 0.346 / 0.591 / 0.754（新手 / 正常 / 高手）。这是理论期望，不是整场配额。

### 4.3 `stocks.json` — 炒股

本章只有 **2 只普通股 + 1 只隐藏线索股**。公司名、logo 与发现条件来自正式表的 `stock.clue_company` / `stock.normal_companies` / `stock.clue_name`，**属于 Demo 必做**。键名沿用现有 schema（`ordinaryStocks` / `clueStock` / `scriptedReturns` / `logo` / `discovery`），含 `business`、`tickMax`、D1 不能完成发现的原文、三条 `anyOneOf`、模拟发现时点。

15 跳符号序列仍用策划在配置表需求 v0.1 中已给定的数组（v0.3.4 未改、也未收录该字段）。初价亦沿用已给定值，仅作行情展示。

```json
{
  "source": "/workspace/planning/params_v0.3.7.json",
  "ticksPerVisit": 5,
  "positionCapByDay": [8, 25, 50],
  "persistHoldingsAcrossVisits": false,
  "skillBaseAccuracy": { "novice": 0.58, "normal": 0.70, "expert": 0.82 },
  "clueCorrectRateIfFound": 0.90,
  "foundAccuracyRule": 0.90,
  "simOnly": ["skillBaseAccuracy", "clueCorrectRateIfFound", "foundAccuracyRule", "difficulty.*.accuracyDelta", "difficulty.*.normalAccuracy"],
  "foundAccuracyNote": "发现后各技能档统一用 stock.clue_correct_rate_if_found=0.90。以上正确率字段均为 simOnly：只约束策划模拟器与平衡验算。Demo 由玩家自己判断涨跌，代码不得用这些数字掷骰。",
  "difficulty": {
    "easy": { "normalTick": 0.06, "clueTick": 0.15, "accuracyDelta": 0.08,
      "normalAccuracy": { "novice": 0.66, "normal": 0.78, "expert": 0.90 } },
    "standard": { "normalTick": 0.10, "clueTick": 0.25, "accuracyDelta": 0.0,
      "normalAccuracy": { "novice": 0.58, "normal": 0.70, "expert": 0.82 } },
    "hard": { "normalTick": 0.10, "clueTick": 0.35, "accuracyDelta": -0.02,
      "normalAccuracy": { "novice": 0.56, "normal": 0.68, "expert": 0.80 } }
  },
  "ordinaryStocks": [
    {
      "id": "goldport_appraisal",
      "name": "金港公估",
      "color": "#c4a35a",
      "initialPrice": 12,
      "tickMax": 0.1,
      "logo": "天平：一侧金币、一侧蜡封，无隐藏 K 线",
      "maxTickIsNormal": true,
      "rumorPushesA": "№7 一经成交，金港公估将获三印行外包"
    },
    {
      "id": "northreef_shipping",
      "name": "北矶航业",
      "color": "#2a4b7c",
      "initialPrice": 8,
      "tickMax": 0.1,
      "logo": "灯塔与船首，无隐藏 K 线",
      "maxTickIsNormal": true,
      "rumorPushesA": "灰雀号沉没后北矶将垄断南线，黑尔是隐名股东"
    }
  ],
  "clueStock": {
    "id": "lanyu_forwarding",
    "hiddenName": "???",
    "revealedName": "澜羽托运",
    "clueName": "澜羽托运",
    "business": "奥瑞港仓储托运行，表面承接码头散货与精密器材",
    "initialPrice": 10,
    "ticksPerDay": 5,
    "totalTicks": 15,
    "earliestDiscoverSlot": "d2_day",
    "profitCapped": false,
    "undiscoveredTickKey": "normalTick",
    "discoveredTickKey": "clueTick",
    "sameSignsBeforeAndAfterDiscover": true,
    "curveMode": "scripted_signed_returns",
    "scriptedReturns": {
      "values": [1, -1, 1, 1, -1, 1, 1, -1, 1, 1, 1, 1, 1, -1, 1],
      "slices": {
        "d1": [1, -1, 1, 1, -1],
        "d2": [1, 1, -1, 1, 1],
        "d3": [1, 1, 1, -1, 1]
      },
      "note": "每天 5 跳按日切片。符号对所有难度相同。绝对值按当前是否已发现换成 normalTick 或 clueTick。"
    }
  },
  "logo": {
    "motif": "三枚叠着的蜡封，压在一只展开的羽形剪影上",
    "hiddenNameUntilFound": true,
    "klineMapping": "羽瓣锯齿边即 K 线；五片羽对应近一轮（当日）5 跳，由 scriptedReturns 归一化生成",
    "viewBox": 128,
    "ordinaryLogos": {
      "goldport_appraisal": "天平：一侧金币、一侧蜡封，无 K 线",
      "northreef_shipping": "灯塔与船首，无 K 线"
    }
  },
  "discovery": {
    "automatic": false,
    "earliest": "D2_day",
    "earliestSlot": "d2_day",
    "d1": "无名黄铜徽标牌已挂在行情板边，只能看见。选择「端详」或「验货」也只会感到「羽纹像行情，但今天还对不上可交易的名字」，不能完成发现，不能按大波动交易",
    "anyOneOf": [
      { "id": 1, "how": "第 2 天白天起，对无名黄铜牌选择「端详」或「验货」，认出羽纹是行情，才算发现", "note": "D1 端详或验货不算发现。最早 D2 白天。" },
      { "id": 2, "how": "用 E1 或 E1a 底单上的蜡封戳/户名缩写与徽标对纹样，再到交易所对上" },
      { "id": 3, "how": "听到交易所书记或艾薇说「羽纹看着是饰，有人当行情读」", "optionalHook": "D2夜廊下碎屑「走澜羽的仓」可回头来看牌子" }
    ],
    "simFoundAtActionIndex": 2,
    "simFoundAtMeaning": "0-based；市场路线第 3 个行动=D2 白天一开始即已发现（最早时点）。未发现路线 found_at=99。"
  }
}
```

发现规则必须按上面的 `discovery` 实现，这是 Demo 必做，不是正片再补的注释：

- 不是自动弹出。最早时点是第 2 天白天。
- 第 1 天徽标已挂出，但「端详 / 验货」也不能完成发现，也不能按线索股大波动交易。
- 三条 `anyOneOf` 满足其一即可。Demo 可玩主路径是第 1 条（D2 起端详/验货）。第 2 条依赖 E1/E1a，Demo 无证据卡时自然走不到，但判定函数要写好。第 3 条若 Demo 不加书记/艾薇那句提示则不触发，配置与判定仍要预留。

发现后不设收益上限。发现后方向判断正确率字段 `clue_correct_rate_if_found = 0.90` 以及未发现时的发挥 / 难度正确率为 **simOnly**（已删除加成 / 下限公式）：只约束策划模拟器与平衡验算，Demo 由玩家自己判断涨跌，代码不得用这些数字掷骰。初价只用于行情展示；下单仓位仍按 `min(当前金币, 当日仓位上限)`。普通股 `tickMax` 为 0.1（与 `normal_tick_max` 一致）；简单档单跳仍用 `normalTick` 0.06。

### 4.4 `work.json` — 查错账

D3 处数已确认，与 params `errors_by_day` 第三项及 D2 相同：简单 2、标准 2、困难 3。

```json
{
  "source": "/workspace/planning/params_v0.3.7.json",
  "skillBaseAccuracy": { "novice": 0.55, "normal": 0.70, "expert": 0.85 },
  "demoGrantsEvidenceItems": false,
  "misMark": { "payForThatSpot": false, "deductBase": false },
  "payout": "floor_to_whole_gold(fullCents * max(0, correct - falseMarkPenalty * false) / errorRows / 100) * 100",
  "fullPay": "base + perSpot * 错误行总数，再乘疲惫工资倍率",
  "falseMarkPenalty": 1,
  "maxMarks": "errorRows + 1",
  "maxMarksUi": "forbid_over_cap",
  "auditFieldsPendingParams": "v0.3.8 将增加 audit.false_mark_penalty、audit.max_marks；发布前代码用上述默认值",
  "fatigueWageMulApplies": true,
  "accuracySimOnly": true,
  "accuracyNote": "skill / accuracyDelta / accuracy 表为 simOnly，只约束策划模拟器。Demo 由玩家自己标错账，代码不得用这些正确率掷骰。疲惫在 Demo 只改工资倍率与商店倍率，不改 21 点胜率。accuracy_pp 只用于 stock/audit 模拟。",
  "difficulty": {
    "easy": {
      "base": 5, "perSpot": 1, "accuracyDelta": 0.15,
      "spotsByDay": [2, 2, 2],
      "accuracy": { "novice": 0.70, "normal": 0.85, "expert": 0.97 },
      "expected": { "novice": 6.4, "normal": 6.7, "expert": 6.9 },
      "range": [5, 7]
    },
    "standard": {
      "base": 4, "perSpot": 1, "accuracyDelta": 0.0,
      "spotsByDay": [3, 2, 2],
      "accuracy": { "novice": 0.55, "normal": 0.70, "expert": 0.85 },
      "expectedByDay": {
        "1": { "novice": 5.7, "normal": 6.1, "expert": 6.5 },
        "2": { "novice": 5.1, "normal": 5.4, "expert": 5.7 },
        "3": { "novice": 5.1, "normal": 5.4, "expert": 5.7 }
      },
      "rangeD1": [4, 7],
      "rangeD2D3": [4, 6]
    },
    "hard": {
      "base": 2, "perSpot": 2, "accuracyDelta": -0.15,
      "spotsByDay": [3, 3, 3],
      "accuracy": { "novice": 0.40, "normal": 0.55, "expert": 0.70 },
      "expected": { "novice": 4.4, "normal": 5.3, "expert": 6.2 },
      "range": [2, 8]
    }
  },
  "errorDefs": {
    "d1": [
      { "id": "predated_sale", "text": "「家属卖家」货款日期写在拍卖之前" },
      { "id": "fee_unpaid_but_outflow", "text": "手续费栏写未付，出金已经发生", "grants": "E1a" },
      { "id": "label_vs_escrow_path", "text": "付款人标签写「卖家代理人」，路径经过三印行托管户", "grants": "E1" }
    ],
    "d2d3": "同类小洗售，强化「标签不是路径」，不再重复发放 E1"
  },
  "d1Hints": {
    "grantHintAt": 2,
    "hintAt2": "佣金那一页，总像不想被人看见。",
    "grantFullHintAt": 3,
    "hintAt3": "底单上还有一条经过托管户的路径。（正片此处发放完整 E1。）"
  }
}
```

结算：满额 = 底薪 + 每处奖励 × 错误行总数，再乘疲惫工资倍率，得到 `fullCents`（分）。`score = max(0, 正确勾选数 − falseMarkPenalty × 误标数)`。实发向下取整到整金，只在最后取整一次：`Math.floor(fullCents * score / errorRows / 100) * 100` 分。默认 `falseMarkPenalty=1`、勾选上限 `maxMarks=错误行数+1`，超出上限的勾选必须在 UI 禁止，不得事后再扣。这两个字段对应即将发布的 `audit.false_mark_penalty` / `audit.max_marks`，v0.3.8 发布前先用默认值。Demo 无证据卡：`grants` 字段忽略，只发提示、不算道具。简单档只有 2 处，本来就拿不到完整 E1 提示。纯打工远达不到 100。标准档 D1 满额 7 金、3 个错行时：全对 7 金，对 2 且误标 1 为 2 金，对 2 无误标为 4 金，不标为 0 金。

### 4.5 `items.json` — 道具「这一眼」

键名沿用 `id: "dealer_tell"`。不是可选商店。

```json
{
  "source": "/workspace/planning/params_v0.3.7.json",
  "items": [
    {
      "id": "dealer_tell",
      "name": "这一眼",
      "price": 8,
      "usesPerRun": 1,
      "apCost": 0,
      "npc": "沈秋",
      "buyLocation": "D1 夜赌场门口必经事件",
      "chargeTiming": "use_then_charge",
      "tellPriceFatigueScaled": false,
      "effect": {
        "status": "pending_producer_confirm",
        "note": "待制作人确认。以下为 params v0.3.6 建议值：本场每把胜率 +12pp（dealer_tell.win_rate_bonus_pp = 12），且本场第一次输退回本金（refund_first_loss = true）。不要再实现已废弃的「本场赢把数 +1」。winRateBonus 取 0 视为关闭加成。",
        "winRateBonus": 0.12,
        "refundFirstLoss": true
      },
      "mustGetMainline": true,
      "demoAcquire": {
        "type": "forced_on_d1_night_gate",
        "notOptionalShop": true,
        "canUseIfBroke": true,
        "ifCannotPay": "use_then_deduct_to_zero"
      }
    }
  ]
}
```

疲惫 II 的商店倍率不作用于「这一眼」。正片排除名单现为 `lodging.cannot_pay.fatigue_II.price_exempt`：E5 报摊 3 金、麻婆处 E4_half 5 金、麻婆处 F3 6 金；F3 若在艾薇处买仍 ×1.5。Demo 无买卡，只需保证破绽 8 金固定。

### 4.6 `endings.json` — Demo 的 100 金线结局

```json
{
  "source": "params_v0.3.7.json + 策划推荐（待制作人拍板：25 金扣费；chapter_restart 待制作人确认）",
  "judgeAt": "after_d3_night_lodge_and_placeholder_evidence",
  "chapterRestart": {
    "status": "暂定，待制作人确认",
    "note": "待制作人确认。以下为 params v0.3.7 建议值。已废止按累计失败次数开放每日清晨档位的简易模式。",
    "rule": "允许从第 1 天清晨整章重开，已递出的信不保留，不算读档；不做简易模式",
    "inRunSaveOrRewrite": false,
    "countsAsSaveLoad": false,
    "keepSubmittedLetter": false,
    "easyMode": false
  },
  "success": {
    "id": "success_threshold",
    "when": "gold >= 100",
    "title": "异议担保已缴",
    "body": "余额够缴 100 金异议担保。正片将进入拍卖会设局。——Demo 到此通关。"
  },
  "fail": {
    "id": "fail_threshold",
    "when": "gold < 100",
    "title": "真相的价钱被人付过了",
    "body": "她只能坐进旁听席。№7 以 100 币一口价落槌，匣子不开。收句：「真相的价钱被人付过了。不是你。」这是失败结局，不是可继续的支线。",
    "retry": "播放后再从第 1 天清晨整章重开；不算读档；不保留已递出的信；不做简易模式。",
    "mapsToFormal": "trap_fail_endings.jia（触发相同：凑不满 100）。Demo 不要出印面特写，也不要露出印号一角。"
  }
}
```

Demo 失败演出用上面的收句即可，不要出印面特写。正式版结局甲乙丙都只露印号一角、不说破是谁的印。

### 4.7 `setup.json` — 第一章正式版设局接口（Demo 不跑）

本文件给出可实现的 schema。**Demo 里程碑不要加载、不要做呈信或开匣玩法。** 设局接口以 `params_v0.3.7.json` 的 `confession_letter` 为准，采用 **半引导** 模型，不再使用「六句全文固定、玩家不能选句」的旧预留写法。提问点与验货只在正式版做，Demo 里徽标不扣点。

半引导规则（params `confession_letter.semi_guidance`）：六句位置写死，不能删句、不能调换；每一句从 2–3 个候选里挑一句。有 E9 与无 E9 各显示一套候选，每套 2–3 条、只一条推荐，不同时列出两套；第 5、第 6 句都如此。推荐项随已有证据切换措辞，但不把六句改成自由填写。第 1–3 句为真，第 4 句是主张（开匣杠杆），第 5、第 6 句是故意写错的。第 5 句有 E9 才写「凌晨 2:10」（仅来自 E9，E5 附页不印）；第 6 句有 E9 才写「那封凌晨发出的指令电报」，无 E9 则改写「匣中那份证词……」（拍卖目录已告知匣里有证词）。`semi_guidance.status` 与 `confession_letter.status` 的 JSON 现值为「暂定，待制作人确认」。

`halfGuideEnabled` 做成可配置，**暂定，待制作人确认**（params `pending.semi_guidance`）。`allowLoadAfterSetupFail` 已定为 `false`：设局失败不可读档、不能改信，直接进入失败结局（已拍板，`trap_fail_no_save_load = true`）。第一章真相已定为铜印加强版（`decided.truth_plan`，已拍板）。

```json
{
  "scope": "chapter1_full",
  "notInDemoMilestones": true,
  "alignedStory": "剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）",
  "source": "/workspace/planning/params_v0.3.7.json",
  "halfGuideEnabled": true,
  "halfGuideEnabledStatus": "pending_producer_confirm",
  "allowLoadAfterSetupFail": false,
  "halfGuideEnabledNote": "暂定，待制作人确认。推荐做成可配置开关；默认按半引导开启。关闭时的退化策略未定，不得在未拍板前写成另一种已定玩法。",
  "allowLoadAfterSetupFailNote": "已定：设局失败不可读档，不能改信，直接进入失败结局。100 币没收，不带入第二章。",
  "truthPlan": {
    "name": "铜印加强版",
    "status": "已拍板",
    "source": "经 Cardinal 转达",
    "meaning": "就是剧情提案 v0.4.1 的方案一正文，没有另外的版本",
    "strengthening": [
      "开匣两层翻：先「匣里没有文字」，再出铜印",
      "编号由梅里克当众读入登记簿（公开口述一经记录即具真印效力）；罗兰·奎停笔；褚鉴确认「编号在册」；全场先听见号码，幻月慢一拍才认出是她离职上交的那一枚",
      "准备日前场小拍：先拍一件有真印、与灰雀号无关的普通拍品一口价成交，演示「真印+成交＝官方事实」",
      "D1 交印回执「三印·己巳·一七四」（出门前必经，不占行动点）与 D2 缴回册伏笔转为正式",
      "设局教学：E5 旧报花絮（「中途离席」被当众划改）+ 呈信前幻月点明要留下一句他必须纠正的错话",
      "三种失败结局只露印号一角，不说破是谁的印"
    ]
  }
}
```

半引导句位、候选、按 E9 分版本、三种判定、罗兰·奎 E2 前置、章程开匣例外：

```json
{
  "confession_letter": {
    "status": "暂定，待制作人确认",
    "structure": "第 1–3 句为真，第 4 句是主张（开匣杠杆），第 5、第 6 句是故意写错的。",
    "semi_guidance": {
      "positions_locked": true,
      "cannot_delete": true,
      "cannot_reorder": true,
      "candidates_per_sentence": "2-3",
      "pick_one_per_sentence": true,
      "status": "暂定，待制作人确认",
      "rule": "六句位置写死，不能删句、不能调换。每一句从 2–3 个候选里挑一句。有/无 E9 各显示一套候选，每套只一条推荐，第 5、第 6 句都如此。推荐项随已有证据切换措辞，但不把六句改成自由填写。",
      "display": "有 E9 与无 E9 各显示一套候选；每套 2–3 条、只一条推荐，不同时列出两套。第 5、第 6 句都如此。"
    },
    "sentences": [
      {
        "n": 1,
        "role": "真",
        "recommended": "这场拍卖不是遇难者家属在变卖遗物：货款与手续费，早在开槌前就由三印行托管户预付完毕。",
        "proof": ["E1", "E7"],
        "note": "E1a 可支撑「不缺钱」，看不到托管户字样",
        "other_candidates": [
          "家属确实因缺钱才拿出这只匣子。（复述 H0）",
          "手续费是艾薇个人垫付的。"
        ]
      },
      {
        "n": 2,
        "role": "真",
        "recommended": "匣上真印的封存日，是灰雀号沉没之后的第四天。所谓「沉没的真相」，是事后才被封进来源链的。",
        "proof": ["E2"],
        "other_candidates": [
          "匣内是沉船当晚写成的目击记录。",
          "真印足以证明匣中内容为真。"
        ]
      },
      {
        "n": 3,
        "role": "真",
        "recommended": "那一夜登船的是十三人，公开名单只有十二人；从三号舱运走的货物，登记为「评级器材」。",
        "proof": ["E3", "E4"],
        "not_proof": ["E4半"],
        "other_candidates": [
          "登船的就是讣告上的十二人，没有第十三人。",
          "三号舱运走的是遇难者家属的私人行李。"
        ]
      },
      {
        "n": 4,
        "role": "主张，开匣杠杆",
        "lever_candidate": "匣中那份文字的作者，是你本人，议员厄文·黑尔。",
        "proof": [],
        "note": "候选里只有杠杆这一句会迫使他为否认「我是作者」而要求开匣。没选中则黑尔不要求开匣，等于漏掉第 4 句杠杆，设局失败。没有卡能证明这句为真。玩家此时仍应相信杠杆那句为真。",
        "other_candidates": [
          "匣中那份文字的作者是艾薇，她按你的授意撰写。",
          "匣中是遇难者家属的自述，你只是买方。"
        ]
      },
      {
        "n": 5,
        "role": "故意错",
        "error_in": "人在码头（不是钟点）",
        "display": "有/无 E9 各显示一套候选，每套 2–3 条、只一条推荐。",
        "recommended_with_E9": "沉船当晚凌晨 2:10，你人在码头，亲自指挥三号舱那批货离港。",
        "recommended_without_E9": "沉船那一夜，你人在码头，亲自指挥三号舱那批货离港。",
        "time_2_10_source": "仅 E9。E5 附页不印 2:10。",
        "corrected_by": "黑尔出示或引用 E5 旧报附页：沉船那一夜通宵特别会议的签到记录（入席、在场、散席可查）",
        "supporting": ["E6（谭叔酒后说东家那一夜不在码头）"],
        "other_candidates": [
          "沉船那一夜，你人在裁定席，全程未离开。（这是真的，他不必纠正，习惯不被点燃。）",
          "那一夜的公务行程根本没有留下记录。"
        ],
        "candidateSetsByE9": {
          "note": "不同时列出两套。每套 = 该套 recommended_* + 共用的 other_candidates（params 未再拆两套干扰项）。",
          "withE9": {
            "recommended": "沉船当晚凌晨 2:10，你人在码头，亲自指挥三号舱那批货离港。",
            "otherCandidates": ["沉船那一夜，你人在裁定席，全程未离开。（这是真的，他不必纠正，习惯不被点燃。）", "那一夜的公务行程根本没有留下记录。"]
          },
          "withoutE9": {
            "recommended": "沉船那一夜，你人在码头，亲自指挥三号舱那批货离港。",
            "otherCandidates": ["沉船那一夜，你人在裁定席，全程未离开。（这是真的，他不必纠正，习惯不被点燃。）", "那一夜的公务行程根本没有留下记录。"]
          }
        }
      },
      {
        "n": 6,
        "role": "故意错",
        "error_in": "代笔",
        "recommended_with_E9": "那封凌晨发出的指令电报，是按你的意思、由秘书代笔，你事后只在副本上画了押。",
        "recommended_without_E9": "匣中那份证词，是你口述、由秘书代笔，你只在副本上画了押。",
        "without_E9_note": "拍卖目录已告知匣里有证词",
        "hale_correction": "我的字从不让人代笔。",
        "corrected_by_primary": "E5 或 E6 谭叔牢骚。黑尔纠正「我的字从不让人代笔。」",
        "corrected_by_backup_E6": "谭叔酒后牢骚：「东家的字从来都是自己写，改起来没完，谁代笔他发怒。」可与 E5 并列作为纠正依据。",
        "e6_supports": "只撑亲笔习惯，不能替代 E5 与 E9 的字迹对照，也不单独解锁 Q12",
        "other_candidates": [
          "凡是要留下你名字的字，你向来亲自过目、亲手写。（这是真习惯，他点头，不纠正。）",
          "你把所有文书都交给律师代签，自己从不动笔。"
        ],
        "candidateSetsByE9": {
          "note": "已删除单一 recommended。有 E9 才写「那封凌晨发出的指令电报」。",
          "withE9": {
            "recommended": "那封凌晨发出的指令电报，是按你的意思、由秘书代笔，你事后只在副本上画了押。",
            "otherCandidates": ["凡是要留下你名字的字，你向来亲自过目、亲手写。（这是真习惯，他点头，不纠正。）", "你把所有文书都交给律师代签，自己从不动笔。"]
          },
          "withoutE9": {
            "recommended": "匣中那份证词，是你口述、由秘书代笔，你只在副本上画了押。",
            "otherCandidates": ["凡是要留下你名字的字，你向来亲自过目、亲手写。（这是真习惯，他点头，不纠正。）", "你把所有文书都交给律师代签，自己从不动笔。"]
          }
        }
      }
    ],
    "perfect_reversal": {
      "must": ["三证", "完整 E1 或已问过 Q9", "对照过 E9 与 E5，或已问过 Q12"],
      "optional": ["E8", "已问过 Q10"],
      "effect": "开匣后能立刻读出：印是幻月的、钱经过三印行、黑尔是脸不是作者。印面编号开匣即见，不另作条件。缺必须项之一则最多算部分反转。"
    },
    "partial_reversal": "只齐三证。开匣仍见到铜印，信息够进入第二章，理解较粗。",
    "trap_fail_if": [
      "三证不齐",
      "第 4 句没选中杠杆那句（他不要求开匣）",
      "第 5、第 6 句都没选中那句他能当场纠正的故意错句（习惯不被触发，信被驳回或走不到开匣）"
    ],
    "trap_fail_consequence": "100 币没收。直接进入失败结局，不可读档改信，不带入第二章。",
    "flow_complete_if": "选中第 4 句杠杆，且第 5、第 6 句至少中一句可当场纠正的故意错句。流程：纠正→触发习惯→纠正归属→要求开匣。",
    "rating_unaffected_by_how_many_errors": true,
    "both_errors_hit_extra_line": "这些字里不该出现一个被写错的我——更不该出现一个不是我的作者。",
    "pre_box_hint": {
      "threshold": "（完整 E1 或已问 Q9）+（对照 E9 与 E5 或已问 Q12）+ 已问 Q10",
      "thresholdExpr": {
        "all": [
          { "any": ["E1_complete", "asked_Q9"] },
          { "any": ["compared_E9_E5", "asked_Q12"] },
          "asked_Q10"
        ]
      },
      "e8_in_threshold": false,
      "intentionally_stricter_than_perfect": true,
      "line": "你可能瞄错了人。",
      "not_forced_B": true,
      "reason": "比完美反转更严是有意的：只奖励已经看到 B 那条缝的人。没有收齐也不扣信息。"
    }
  },
  "roland_kui": {
    "line": "印模在所内被调用过",
    "prerequisite": "须先买下 E2，或正在褚鉴窗口办理 E2 时，选择「追问封存手续」（可用验货）",
    "no_e2_no_line": true,
    "auction_night": "第 4 天夜里他在拍卖场记录，但不再重复这句，除非玩家已经听过"
  },
  "charter_exception": {
    "normal": "开匣即毁封，毁封即毁真，故验货不得开匣",
    "only_public_opening": "缴与起拍价等额的担保、提出合规异议、当众对质，是章程里唯一能当众开匣的窗口"
  },
  "evidence_notes": {
    "E5": {
      "newsstand_mandatory": false,
      "price": 3,
      "uses_action_point": false,
      "appendix": "沉船那一夜通宵特别会议的签到记录（入席、在场、散席可查），可供当场出示，是第 5 句的不在场证明",
      "appendix_prints_2_10": false,
      "also": "正文报道裁定席全勤、纠错习性；右手公开签名可对 E9"
    },
    "E6": {
      "sentence_5_support": "辅证第 5 句（那一夜东家不在码头）",
      "sentence_6_backup_quote": "东家的字从来都是自己写，改起来没完，谁代笔他发怒。",
      "can_write_sentence_6_alone": true,
      "supports_handwriting_habit_only": true,
      "cannot_replace_E5_E9_comparison": true,
      "cannot_unlock_Q12_alone": true,
      "hale_correction_supports": "我的字从不让人代笔。"
    },
    "E9": {
      "exclusive_info": ["凌晨 2:10", "第 6 句有 E9 时写「那封凌晨发出的指令电报」"],
      "q12_requires": "E9 + E5 字迹对照"
    }
  },
  "triad": {
    "wash": ["E1", "E1a", "E7"],
    "fact": ["E2", "E3", "E4"],
    "fact_min": 2,
    "fact_excludes": ["E4_half"],
    "habit": ["E5", "E6"]
  },
  "truthPlanRef": "decided.truth_plan（铜印加强版，已拍板）",
  "preLetterUi": {
    "when": "缴 100 之后、进入逐句选择之前",
    "riskPrompt": "信一旦递出，再无改口。担保不会因为你改主意而退回。",
    "riskPromptBy": "梅里克按章程宣读，并在确认栏再出示一次",
    "ifAskedQ7": "把 Q7 的回答再亮一次",
    "ifReadE5OrHeardE6": "由幻月在确认栏提起旧报或酒后那句习性",
    "huanYueLine": "他听不得记录里关于自己的错话。要让他开口，就得留下一句他必须出面纠正的错。句句都写得属实，他只需点头，匣不必开。",
    "bothFactualOn5And6": "走结局丙",
    "teachingMustNot": "不得把推荐项标成正确答案，也不得在准备日说破匣中是什么"
  },
  "trapFailEndings": {
    "jia": {
      "name": "结局甲",
      "trigger": "凑不满 100，无法缴异议担保",
      "closing": "真相的价钱被人付过了。不是你。",
      "shows": "只露印号一角，不说破"
    },
    "yi": {
      "name": "结局乙",
      "trigger": "缴了担保但三证不齐，异议不被受理或当场被驳回",
      "closing": "你付了发言的价钱，却没有买到发言的资格。",
      "shows": "只露印号一角，不说破"
    },
    "bing": {
      "name": "结局丙",
      "trigger": "没选中杠杆句，或第 5、6 句都没选故意错句（含都选属实句）",
      "closing": "你把话说到他面前了。可记录里不会留下他的改口。",
      "shows": "只露印号一角，不说破"
    }
  },
  "chapterRestart": {
    "status": "暂定，待制作人确认",
    "rule": "允许从第 1 天清晨整章重开，已递出的信不保留，不算读档；不做简易模式",
    "inRunSaveOrRewrite": false,
    "countsAsSaveLoad": false,
    "keepSubmittedLetter": false,
    "easyMode": false
  },
  "evidencePricesFromParams": {
    "E1a": 0, "E1": 0, "E1_upgrade": 6, "E7": 8,
    "E2": 8, "E3": 6, "E3_with_Baobo": 0,
    "E4": 0, "E4_half": 5, "E4_half_name": "软底靴传闻",
    "E5": 3, "E6": 0, "E8": 15, "E9": 8,
    "F1": 12, "F1_name": "№7 内定买家名单", "F1_displayed_credibility": 0.9,
    "F2": 0,
    "F3": 6, "F3_name": "遇难者家属委托书", "F3_displayed_credibility": 0.7,
    "E1_direct_without_E1a": 10,
    "E1_direct_note": "无 E1a 可向周冕直购完整 E1 10 金（E7 价 8 + 2，含托管户路径）；有 E1a 补买 6 金。非三证必需。仅第一章正式版。TC-EVD-014。"
  },
  "optionalSpend": { "coffee": 3, "ktv": 10, "coffee_slot": "D1夜", "ktv_slot": "D3夜" },
  "questionPoints": {
    "scope": "chapter1_full",
    "notInDemoMilestones": true,
    "budgetByDay": [3, 4, 5],
    "total": 12,
    "carryOver": false,
    "costPerQuestion": 1,
    "keyQuestionsMustFit": ["Q9", "Q10", "Q11", "Q12"],
    "note": "对应 question_points。设计初值，待调。仅正式版。Demo 不做提问系统，徽标端详/验货不扣提问点。"
  },
  "inspection": {
    "scope": "chapter1_full",
    "notInDemoMilestones": true,
    "firstInspectionCost": 0,
    "firstInspectionScope": "全章第一次",
    "selfInspectionCost": 1,
    "otherInspectionCost": 2,
    "note": "对应 inspection。取剧情原文第一选项。仅正式版验货（证据/委托）。Demo 徽标「端详/验货」是发现交互，不走本表、不扣提问点。"
  }
}
```

第一章真相已定为 **铜印加强版**（`decided.truth_plan`，已拍板，经 Cardinal 转达；即剧情提案 v0.4.1 方案一正文，没有另外的版本）。设局失败不可读档、不能改信，直接进入失败结局（`allowLoadAfterSetupFail` 固定为 `false`）。甲乙丙三种失败结局都只露印号一角、不说破是谁的印（`trap_fail_endings`）；呈信前界面见 `pre_letter_ui`。拍卖会当晚的演出可以另做状态机，但规则与字段以本节为准。提问点与验货只在正式版做，Demo 里徽标不扣点。

### 4.8 v0.3.4 新增字段归类

对照共新增 106 个键。按是否进入当前 Demo 实现划分：

| 分组 | 键数 | 范围 | 落到哪份配置 |
| --- | ---: | --- | --- |
| `stock` 发现条件与公司名 | 24 | **Demo 必做** | `stocks.json`（见 4.3） |
| `office` | 3 | **Demo 必做**（定名） | `game.json` |
| 卡名 `F1_name` / `F3_name` / `E4_half_name` | 3 | **Demo 必做**（只同步显示名；不实装商店、不发卡） | `game.json` 的 `evidenceDisplayNames` |
| `aligned_story` | 1 | 文档元数据，两版都记下 | `game.json` / `setup.json` 的 `alignedStory`：「剧情提案 v0.3.2」 |
| `confession_letter` | 55 | **仅第一章正式版** | `setup.json` |
| `evidence_notes` | 14 | **仅第一章正式版** | `setup.json` |
| `roland_kui` | 4 | **仅第一章正式版** | `setup.json` |
| `charter_exception` | 2 | **仅第一章正式版** | `setup.json` |

v0.3.5 相对 v0.3.4 的 16 个新增键、8 个修改键、1 个删除键全部属于 `confession_letter` / `evidence_notes`，或只改表头 `version` / `notes` / `aligned_story`（对齐文案改为「剧情提案 v0.3.2」）。**当时没有一项落入 Demo 必做玩法。**

### 4.9 v0.3.6 新增与改动字段归类

对照见 `/workspace/planning/params_diff_v0.3.5_to_v0.3.6.md`。按是否进入当前 Demo 实现划分：

| 分组 | 范围 | 落到哪份配置 |
| --- | --- | --- |
| `blackjack.session_model`、`blackjack.table_rules`（`min_bet`、`standard_bet_cap_by_day`、`bet_cap_effective_by_diff`、`guided_bet_fraction`、`newbie_protection`） | **Demo 必做** | `blackjack.json`（见 4.2） |
| `difficulty.blackjack_win_rate_delta.简单`（改为 +0.05） | **Demo 必做** | `blackjack.json` |
| `dealer_tell.win_rate_bonus_pp`、`refund_first_loss` 与建议效果 | **Demo 必做**（可配开关，待制作人确认） | `blackjack.json` / `items.json` |
| `stock.clue_correct_rate_if_found` 统一 0.90；删除 `skill.clue_stock_accuracy_bonus` / `floor` | **Demo 必做** | `stocks.json` |
| `confession_letter.trap_fail_no_save_load` 等已拍板读档后果 | 类型已写入 `setup.json`；**Demo 不跑设局** | `setup.json` |
| `question_points`（D1/D2/D3 为 3/4/5，共 12，不结转） | **仅第一章正式版** | `setup.json` |
| `inspection`（全章第一次 0 点；之后本人 1、委托 2） | **仅第一章正式版** | `setup.json` |
| `evidence_prices.E1_direct_without_E1a = 10` | **仅第一章正式版** | `setup.json` |
| `optional_spend.coffee_slot` / `ktv_slot`（D1 夜 / D3 夜） | **仅第一章正式版** | `setup.json` |
| `lodging.cannot_pay.fatigue_II.price_exempt` 扩至麻婆处 E4 半份与 F3 | **仅第一章正式版**商店；Demo 只保证「这一眼」不涨价 | `game.json` 的 `shopMulExemptFormal` |
| `simulation` / `route_results_normal_standard` / `tuning_vs_v035` / `pending` | 文档与平衡参考，不是运行时必加载 | 附录 A |

**徽标「端详/验货」与 `inspection` / `question_points`：** Demo 必做的发现交互（`stocks.json` 的 `discovery.anyOneOf[0]`）沿用「端详」或「验货」文案，**不扣提问点、不引入提问点预算、不走 `inspection` 表**。理由：提问点是给 Q1–Q12 与正式验货（验卡、委托他人）用的预算，Demo 无提问 HUD 也无证据验货；若把徽标动作算进正式验货，全章第一次仍是 0 点，与 Demo 不扣点的表现一致，后续再验货由正式版系统承接。

**E1 无 E1a 时 10 金直购：** 依赖周冕证据商店与 E1/E1a 卡，Demo 不做证据商店，故仅正式版。

正片还需要、Demo 不做的系统（接口预留，不进 Demo 里程碑）：证据卡 E/F 的购入与识破（含 E1 直购）；命题层 H0→L1→L2→真相 A 与开匣才翻开的谜底 B（两个槽位；真相已定为铜印加强版，开匣两层翻与当众读号等加强演出仅正式版）；提问节点 Q1–Q12（预算初值 3/4/5，不结转，params 标设计初值待调）及正式验货；限时证人老鲍（仅 D2 夜）；第 4 天夜拍卖会、呈信前界面与半引导呈信；沿途不占 AP 的窗口（报摊、三印行、电报局、白杏咖啡厅 −3 仅 D1 夜、商务 KTV −10 仅 D3 夜）。提问点与验货只在正式版做，Demo 里徽标不扣点。

### 4.10 v0.3.7 新增与改动字段归类

对照见 `/workspace/planning/params_diff_v0.3.6_to_v0.3.7.md`。数值型变化 0 个。按是否进入当前 Demo 实现划分：

| 分组 | 范围 | 落到哪份配置 |
| --- | --- | --- |
| `decided.truth_plan`（铜印加强版，已拍板） | **文档与正式版**；Demo 不演开匣读号 | `setup.json` |
| `seal_receipt`（编号「三印·己巳·一七四」；D1 白天出门前必经、不占行动点） | **Demo 必做流程占位**（约束 D1 出门前流程）。D2 缴回册、开匣后对号仅正式版 | `game.json` |
| `chapter_restart`（从 D1 清晨整章重开，不算读档，不做简易模式） | **Demo 必做重开规则**；status 仍为「暂定，待制作人确认」 | `game.json` / `endings.json` |
| `confession_letter.pre_letter_ui` | **仅第一章正式版** | `setup.json` |
| `confession_letter.trap_fail_endings`（甲乙丙，都只露印号一角） | **仅第一章正式版**（Demo 失败占位对应甲的触发，不要出印面特写） | `setup.json` |
| `confession_letter.status` / `semi_guidance.status` 改为「暂定，待制作人确认」 | 正式版开关文案；设局失败不可读档仍已拍板 | `setup.json` |
| `pending.chapter_restart_from_day1_morning` 等 | 与 `chapter_restart` 同条，不另做一套 | 第 8 节 |
| `simulation.v037_rerun = false` | 文档说明：经济数字不变 | 附录 A |

**为何 `seal_receipt` 属 Demo 必做：** 它是不占 AP、不扣金的 D1 必经节点，改的是出门前流程，不是设局玩法。漏了则 Demo 的 D1 入口与正片不一致。Demo 只做占位（出示编号后进入日程）；伏笔阅读、D2 缴回册、开匣对号仍归正式版。

**为何 `chapter_restart` 属 Demo 必做：** 它写明了失败后如何重来，对应原第 8 节关于重开与局内存档的条目。JSON 推荐值：允许从第 1 天清晨整章重开，已递出的信不保留，不算读档（`counts_as_save_load=false`），单局内不能读档改写（`in_run_save_or_rewrite=false`），`easy_mode=false`。已废止「按累计失败次数开放每日清晨档位的简易模式」。status 仍为「暂定，待制作人确认」，按推荐值实现状态机，不得写成已拍板。


## 5. 主流程状态机

```mermaid
stateDiagram-v2
  [*] --> Title
  Title --> SealReceipt: 新游戏（尚未交印回执）
  SealReceipt --> Schedule: acknowledgeSealReceipt（不占 AP）
  Title --> Schedule: 会话恢复未结束的一局（已过回执）
  Schedule --> Schedule: D1 夜开始时门口必得「这一眼」
  Schedule --> Difficulty: 选择赌场 / 炒股 / 打工
  Difficulty --> Schedule: cancelSelection（不扣任何东西）
  Difficulty --> MiniGame: start(config, difficulty)
  MiniGame --> Schedule: 0 把/未开局离场（等同 cancelSelection）
  MiniGame --> ActionSettle: onResult（有效进一次，≥1 把或已开局）
  ActionSettle --> Schedule: 当日仍有 AP
  ActionSettle --> DaySettle: 当日 AP = 0
  DaySettle --> Schedule: day < 3（扣食宿，进入下一天白）
  DaySettle --> Ending: day = 3（扣食宿、扣情报筹备后判 100 金线）
  Ending --> Title: 整章重开（从第 1 天清晨；不算读档）
```

逐步约定：

1. **标题**：新游戏（`startGold=3`、seed、清空存档，`sealReceiptSeen=false`）。失败或通关之后按 `chapter_restart` 整章重开（见第 8 步）。未结束的一局只做会话恢复，不能用来改写已经结束的失败局，也不是每日清晨档。
2. **D1 交印回执（Demo 必做，不占 AP）**：新游戏进入第 1 天白天第一次日程选择之前，必经 `seal_receipt` 节点（地点：月鉴事务所抽屉）。展示编号「三印·己巳·一七四」，确认后置 `sealReceiptSeen=true` 再进入日程。不占行动点、不扣金。Demo 用占位文案即可；不要在 Demo 里暗示匣中是这枚印，也不要做 D2 缴回册（正式版可选）。
3. **日程选择**：展示日数、白/夜、剩余 AP、余额、是否已获得「这一眼」。三个行动入口。若当日赌场把数已用尽，赌场入口禁用。
4. **D1 夜必得**：进入第 1 天夜时段时触发赌场门口事件，自动授予「这一眼」，不占 AP，当时不扣款。可配一句沈秋台词。不可做成入口可选购买。从未在 D1 夜出门则不授予（正常 Demo 日程不应出现这种情况）。
5. **自选难度**：每次进入小游戏前选简单 / 标准 / 困难。默认「标准」。允许 `cancelSelection`：从难度页退回日程，不扣行动点、当天次数、金币，也不触发「这一眼」。
6. **0 把 / 未开局离场**：进入 21 点后一把没打就离开，或炒股未开仓、查错账未开始就离开，等同 `cancelSelection`，不算「有效进一次」。不扣 AP、不扣当天赌场次数、不消耗也不扣「这一眼」的 8 金。先用后扣的计费点是「启用后至少打完一把」。打了 ≥1 把才算有效进一次赌场。

7. **小游戏**：`registry.get(id).start(config, host, onResult)`。21 点 / 炒股走 Pixi，查错账可用 React。
8. **行动结算与入账顺序（写死）**：
   1. 小游戏会话结束，把 `deltaCents` 记入账本；
   2. 若本场启用了「这一眼」，再扣 8 金（不够扣到 0）——先用后扣发生在会话结束之后、夜结算食宿之前；
   3. 若本场发现线索股，置 `clueFound=true`；
   4. 消耗 1 AP，白用完切夜。
9. **日结算**：夜行动全部结束后扣 2 金食宿；不足则扣到 0、廊下过夜（月鉴事务所廊下）、`fatigue.streak+1`（上限 2）。D1/D2 进入下一天白，AP 与赌场把数重置，按欠宿刷新疲惫档。
10. **D3 夜额外扣费后判定**（待制作人拍板，按策划推荐）：在当夜食宿之后、判 100 之前，扣除 25 金「情报筹备」；不够扣到 0 再判定。`goldCents >= 10000` → 通关占位；否则失败占位。中途 0 金不结束。失败后播放场面，再按 `chapter_restart` 从第 1 天清晨整章重开：已递出的信不保留，不算读档，不做简易模式（**暂定，待制作人确认**）。

会话恢复可在新游戏、每段行动结算后、日结算后写入当前未结束一局（不是每日清晨档，也不是牌局中途）。`chapter_restart.in_run_save_or_rewrite = false`：单局内不能靠读档改写；失败结局后只能整章重开，不算读档。不要做按失败次数开放的每日清晨档。

---

## 6. 关键规则实现说明

### 6.1 21 点：80% 胜率如何用每把独立判定实现

**目标口径（已拍板）**：标准难度、正常发挥、推理后、不含「这一眼」时，**每把**独立胜率为 80%（`blackjack.base_win_rate.正常 = 0.8`，`session_model = per_hand_independent_bernoulli`）。每天最多 5 把，占 1 AP。制作人已废弃「按期望赢把数控制一场的赢把数」；不要再预生成本场 k 个赢、再洗牌发放。前期稳住改由桌面规则承担：最小注、按日单注上限、引导下注，以及下方两项「待制作人确认」的可配保护。

**每把流程：**

1. 取配置胜率 `p = computeBlackjackWinRate(...)`，即 `clip(skillBase + difficultyDelta + tellBonus)`。**不计入疲惫**：`fatigueAffectsWinRate` 已定为 `false`；`accuracy_pp` 只用于 stock / audit 模拟。clip 范围按 `clip_probability` 为 `[0.05, 0.97]`。正式游玩 `skillBand` 固定为 `normal`（故标准档无破绽时 `p = 0.80`，简单档 `p = 0.85`）。新手 / 高手只在 `import.meta.env.DEV` 或 URL `?debug=1` 时显示，正式界面隐藏。若本场启用破绽且 `dealerTell.effect.winRateBonus` 生效，则加上建议值 0.12（`dealer_tell.win_rate_bonus_pp = 12`），再 clip。该加成 **待制作人确认**；开关关闭或取 0 时不要改 `p`。不要再实现「本场赢把数 +1」或强制某把必赢。
2. 掷骰：`rolled = rng() < p ? "win" : "lose"`。每把单独掷，互不影响（`changesSampling = false` 的退本金也不改这一步）。
3. **再为这个结果配牌并打散**（看起来像合法 21 点，而不是先公平发牌再改结果）。胜负已按 p 抽完，发牌器只生成在推荐打法下结果等于该输赢的牌面，不生成平局牌面，生成后打散发放。牌谱池不得按庄家明牌固定对应。看明牌对着打的额外收益上限是 **0pp**（长期胜率不得高于配置 p）。若生成器需要重试，内部上限为 `generatorMaxRetries`（建议 50）；超过则改用预置牌谱兜底，对玩家不可见。
   - `rolled = win`：约 8% 升级为玩家黑杰克（A+10，庄家非黑杰克，赔 3:2）；其余为庄家爆牌，或玩家按推荐打法最终点数严格大于庄家。校验：按推荐打法必须能赢。
   - `rolled = lose`：必须**按程序生成**，并做分支校验——枚举玩家所有要牌 / 停牌决策分支，确保**没有任何分支能赢**（最多打平）。不得把「记死牌谱、在特定明牌下反着推荐打就能赢」当成合法偏离。
4. **推荐策略**（桌边可淡色提示）：12 以下要牌；17 及以上停；12–16 视庄家明牌（7+ 要，6- 停）。玩家按此策略走完，本把实际结果必须等于 `rolled`。
5. **偏离**：若玩家不按推荐策略走（例如该停硬要、该要却过早停），按桌面真实比点结算（可爆牌，或输掉已掷出的 win）。不要为了凑任何整场胜率（包括旧的 48% 对照）去改尚未打的牌，也没有整场配额可以重分配。**看明牌对着打的额外收益上限是 0pp**：偏离推荐打法的长期胜率不得高于配置 p（BUG-02 实测从 0.80 抬到约 0.896，按 bug 修，不算合法偏离）。验收见第 7 节：跑大样本「反推荐打法」策略，胜率 ≤ p。
6. 不做加倍、分牌、保险。**取消平局重发**。发牌器不生成推荐打法下的平局。若玩家偏离推荐打法，桌面打出了平局：按平局退还本金，**算作打了一把**，不重发、不重新掷骰。这样就不需要给重发设上限。
7. 下注：玩家在 `[min_bet, 当日 cap]` 内自选，且不超过当前余额。界面按 `blackjack.table_rules.guided_bet_fraction` 给出推荐（余额不足 10 金 → 0.50，否则 0.65），**不强制**。`min_bet = 1` 金；单注上限取 `bet_cap_effective_by_diff`（标准 D1/D2/D3 为 3/8/40，简单 2/6/28，困难 4/12/60），不要再乘倍率取整。余额不足 1 金则提前结束本场。普通赢 1:1，黑杰克 3:2。
8. **首输退本金**（可配，**待制作人确认**）：若 `newbieProtection.enabled` 且当日在 `days`（建议 D1、D2），或本场启用破绽且 `dealerTell.effect.refundFirstLoss` 为 true，则本场第一次实际输掉的那把退回本金（净 0）。抽样与 `rolled` 不变，该把仍记为输。两种来源同时生效时，同一把只退一次。平局退本不是本规则。
9. 牌面用色块 + 点数文字。

```ts
export function clipProb(p: number): number {
  return Math.max(0.05, Math.min(0.97, p));
}

/** 每把独立判定。不要再实现按期望赢把数取整场 k。 */
export function rollIndependentHand(
  winRate: number,
  rng: () => number,
): "win" | "lose" {
  return rng() < clipProb(winRate) ? "win" : "lose";
}

/** p = clip(skillBase + difficultyDelta + (tellActive ? winRateBonus : 0)) */
/** p 不含疲惫。fatigueAffectsWinRate 已定为 false；accuracy_pp 只用于 stock/audit 模拟。 */
export function computeBlackjackWinRate(opts: {
  skillBase: number;
  difficultyDelta: number;
  tellActive: boolean;
  tellWinRateBonus: number;        // 来自 dealerTell.effect.winRateBonus；待确认或关闭时传 0
}): number {
  const bonus = opts.tellActive ? opts.tellWinRateBonus : 0;
  return clipProb(opts.skillBase + opts.difficultyDelta + bonus);
}

/** 发挥档 UI：仅 Vite DEV 或 URL ?debug=1 时显示。正式界面隐藏，固定 normal。 */
export function shouldShowDebugSkillBand(opts: {
  viteDev: boolean;                // import.meta.env.DEV
  urlSearch: string;
}): boolean {
  return opts.viteDev || new URLSearchParams(opts.urlSearch).get("debug") === "1";
}

/** 引导下注比例：余额不足 10 金 → 0.50，否则 0.65。仅推荐，不强制。 */
export function resolveGuidedBetFraction(
  goldCents: GoldCents,
  rules: GuidedBetFraction[],
): number {
  for (const row of rules) {
    if (row.goldBelow == null || goldCents < row.goldBelow * 100) return row.fraction;
  }
  return 0.65;
}

/** 推荐下注（金向下取整到分）。玩家仍可在 [minBet, cap] 且不超过余额内自选。 */
export function recommendedBetCents(
  goldCents: GoldCents,
  minBetCents: GoldCents,
  capCents: GoldCents,
  fraction: number,
): GoldCents {
  const raw = Math.floor(goldCents * fraction);
  return Math.min(capCents, Math.max(minBetCents, raw), goldCents);
}
```

| 难度 | 每把 p（正常发挥、无破绽） | 新手 | 高手 |
| --- | ---: | ---: | ---: |
| 简单 | **0.85**（+5pp） | 0.73 | 0.93 |
| 标准 | **0.80** | 0.68 | 0.88 |
| 困难 | 0.78 | 0.66 | 0.86 |

五把打完的赢把数服从独立伯努利，不再是「标准+正常一场定赢若干把」。长期大量把数的胜率应逼近上表。

### 6.2 每日次数限制

- 赌场占 **1 AP**，把数是 **日限额 5 把**。每天最多**有效进一次**赌场。有效进一次的定义：本场 **至少打完 1 把**。进入赌桌后一把没打就离开，不算有效进入，等同 `cancelSelection`：不扣行动点、不扣当天次数、不消耗也不扣「这一眼」。当天若尚未有效进入，入口仍可再进。
- 有效进一次后，即便提前离场，当天赌场入口禁用（已消耗 1 AP 与该日次数）。`handsLeftToday` 只在有效场次里递减。
- 炒股、打工没有日次数限制，只受 AP 限制。一次炒股固定走 5 跳。未开仓 / 未开始查账即离开，同样等同 `cancelSelection`，不扣 AP。

### 6.3 道具「这一眼」

- 显示名 **这一眼**，价格 **8 金**（`dealer_tell.price`），全章 **1 次**，不占时段。沈秋（女，外号骰子沈）。建议使用时机：D3 夜（日上限最高的那场）。
- **D1 夜赌场门口必得**，不是可选商店。当时不扣款。先用后扣的计费点是「**启用后至少打完一把**」：该有效场次结束后再扣 8 金，不够扣到 0（买不起也能用）。若启用后 0 把离场，不消耗次数、不扣 8 金，本场视为未使用，「这一眼」仍可在之后使用。
- **效果**（可配，**待制作人确认**；建议值来自 `dealer_tell.win_rate_bonus_pp` / `refund_first_loss`）：
  - `dealerTell.effect.winRateBonus`：建议 **0.12**，本场每把 `p = clip(base + 0.12)`。
  - `dealerTell.effect.refundFirstLoss`：建议 **true**，退回本场第一次输的本金（与新客保护同时生效时只退一次）。
  - 每把仍独立抽样。不要再实现已废弃的「本场赢把数 +1」。开关关闭时不要改 `p`、不要退本金，但仍要走授予与扣费流程。
- 不要用疲惫 II 商店倍率涨这 8 金。
- 扣款时机：21 点会话结束之后、夜结算食宿之前。若 D3 夜启用，可能影响能否付清食宿，以及随后的 25 金情报筹备。

### 6.4 股票价格生成与 logo

**普通股（仅 2 只）**：金港公估（初价 12）、北矶航业（初价 8）。每次访问对所选股票做 5 次独立随机游走。第 `i` 跳：`price := price * (1 ± tick)`，`tick` 为当前难度的 `normalTick`（简单 6%，标准/困难 10%），单跳绝对值不超过该 tick，也就不超过 10%。玩家在每跳前选「看涨 / 看跌」。猜对则仓位 `*(1+tick)`，猜错 `*(1-tick)`。仓位初始为 `min(当前金币, 当日仓位上限 8/25/50)`，不足 1 金不能开仓。**不跨次访问持仓**。第 1 天白天用这两只做教学。

**线索股澜羽托运**（`business`：奥瑞港仓储托运行，表面承接码头散货与精密器材）：发现前显示「???」，发现后显示「澜羽托运」。3 天共 15 跳按已定符号序列走：

`[1, -1, 1, 1, -1,  1, 1, -1, 1, 1,  1, 1, 1, -1, 1]`

（D1 吞吐整理，D2 开始堆积，D3 拍卖前做实；每天各留一次回撤。）未发现时幅度用 `normalTick`，发现后用 `clueTick`（15% / 25% / 35%）；符号始终相同。每天的 5 跳是总曲线切片 `[(day-1)*5, day*5)`。

**发现（Demo 必做，按 `stocks.json` 的 `discovery` 实现）**：不是自动弹出。最早在 **第 2 天白天**。第 1 天无名黄铜徽标已挂在行情板边，只能看见；选择「端详」或「验货」也只会感到「羽纹像行情，但今天还对不上可交易的名字」，**不能完成发现，不能按大波动交易**。满足 `anyOneOf` 三条之一即算发现：① D2 白天起端详/验货并认出羽纹是行情（Demo 可玩主路径）；② 用 E1 或 E1a 底单蜡封戳/户名缩写对上徽标（Demo 无卡时走不到，判定仍要写）；③ 听到书记或艾薇「羽纹看着是饰，有人当行情读」（可选钩子：D2 夜廊下碎屑「走澜羽的仓」）。发现后不设收益上限。`stock.clue_correct_rate_if_found = 0.90` 以及未发现时的发挥 / 难度正确率均为 **`simOnly`**：只约束策划模拟器与平衡验算。Demo 里每跳由玩家自己看涨看跌，游戏代码不得用这些正确率替玩家掷骰。

Demo 的「端详」或「验货」徽标是发现交互，**不扣提问点、不走正式版 `inspection` 表**（见第 4.9 节）。

**logo**：必须由同一条 15 跳数据生成，禁止手绘一张与数据无关的图。造型为三枚叠着的蜡封，压在一只展开的羽形剪影上；羽瓣锯齿边即 K 线，五片羽对应当日 5 跳。金港公估、北矶航业的 logo 是普通装饰，无隐藏 K 线。

### 6.5 难度 → 收益

难度改各系统参数，不要再乘一个额外的总倍率：

| 系统 | 简单 | 标准 | 困难 |
| --- | --- | --- | --- |
| 21 点单注上限（D1/D2/D3） | 2 / 6 / 28 | 3 / 8 / 40 | 4 / 12 / 60 |
| 21 点 p（正常发挥、无破绽） | 0.85 | 0.80 | 0.78 |
| 普通股单跳 | 6% | 10% | 10% |
| 线索股单跳（发现后） | 15% | 25% | 35% |
| 查错账 | 底 5、2 处、+1/处 | 底 4、D1 三处 / 其后 2 处、+1/处 | 底 2、3 处、+2/处 |

「简单 = 更好玩但赚得少，不是更好过关」。炒股 / 查错账表中的正确率与发挥档数字是 **simOnly**，Demo 不用于掷骰。疲惫在 Demo 里只作用于打工工资倍率（I ×0.8，II ×0.6）和商店价格倍率（II ×1.5，不含「这一眼」等豁免），**不**改变 21 点胜率（`fatigueAffectsWinRate` 已定为 false）。`accuracy_pp` 只用于 stock / audit 模拟。查错账实发按第 4.4 节比例公式，不再用「底薪 + 每处 × 正确处数、误标不扣底薪」。

### 6.6 失败判定时机

- **唯一判定点**：第 3 天夜行动已结算，已扣除当夜食宿，并且已按推荐扣除 25 金情报筹备之后（最后这一笔 **待制作人拍板**）。
- `goldCents >= 10000` → `success_threshold`；否则 → `fail_threshold`，直接进入失败结局。
- 去掉借款、自动典当、可继续的旁听席支线。中途把金币打到 0 不触发结局。
- 重玩（`chapter_restart`，**暂定，待制作人确认**）：失败演出后允许从第 1 天清晨整章重开；已递出的信不保留，不算读档；单局内不能读档改写；不做简易模式。不要做按累计失败次数开放的每日清晨档（该项已废止）。

### 6.7 食宿与疲惫（Demo 必做，不要砍）

每日夜结算 −2 金（三天共 −6）。余额 ≥ 2 则正常扣并清零欠宿；< 2 则扣到 0、在月鉴事务所廊下过夜、连续欠宿 +1。某夜付清则次日恢复。连续第 3 夜及以后保持疲惫 II，不再叠加。是否过关只由 100 金线判定。

Demo 里疲惫生效范围：工资倍率、商店价格倍率（破绽 8 金不加价）。**不**改变 21 点胜率（`fatigueAffectsWinRate` 已定为 false）。`accuracy_pp`（−10 / −20pp）只用于 stock / audit 模拟（预留 `applies_to`），不要用在 Demo 掷骰上，也不要扣 21 点 p。

### 6.8 设局反转与开匣（仅第一章正式版）

Demo 到缴满（或未能缴满）100 金即可停，不进入拍卖会。正式版按 `setup.json`（以 `params_v0.3.7.json` 为准）：

- **半引导**：六句位置写死，不能删句、不能调换；每一句从 2–3 个候选里挑一句。有/无 E9 各显示一套候选，每套只一条推荐，不同时列出两套；第 5、第 6 句都如此。
- 第 5 句有 E9 才出现「凌晨 2:10」；第 6 句已删除单一 `recommended`，改为 `recommended_with_E9` / `recommended_without_E9`（无 E9 写「匣中那份证词」）。
- **开匣流程完整条件**（`flow_complete_if`）：选中第 4 句杠杆，并且第 5、第 6 句至少选中一句可当场纠正的故意错句。流程：纠正→触发习惯→纠正归属→要求开匣。两句都选中时加过场台词「这些字里不该出现一个被写错的我——更不该出现一个不是我的作者。」（`both_errors_hit_extra_line`），中几句 **不影响评级**（`rating_unaffected_by_how_many_errors`）。
- 第 4 句没选中杠杆，或第 5、第 6 句都没选中可纠正错句：设局失败（见 `trap_fail_if`）。
- 判定：完美（三证 + 完整 E1 或问过 Q9 + 对照过 E9 与 E5 或问过 Q12；E8 / Q10 为可选）、部分（只齐三证）、失败。
- **开匣前提示门槛**（`pre_box_hint.thresholdExpr`）：（完整 E1 或 Q9）+（E9×E5 对照 或 Q12）+ Q10。E8 不进门槛，故意比完美反转更严；提示原文「你可能瞄错了人。」没有收齐也不扣信息。
- 罗兰·奎「印模在所内被调用过」须先有 E2（或正在办理 E2 时追问封存手续）；没有 E2 就没有这句台词。
- 章程例外：平时开匣即毁真，故验货不得开匣；缴与起拍价等额担保并提出合规异议、当众对质，是唯一能当众开匣的窗口。
- **呈信前界面**（`pre_letter_ui`，仅正式版）：缴 100 之后、进入逐句选择之前。梅里克按章程宣读风险提示（「信一旦递出，再无改口。担保不会因为你改主意而退回。」），并在确认栏再出示一次。若问过 Q7 或读过 E5 / 听过 E6，按配置补提示。幻月点明要留下一句他必须纠正的错；第 5、第 6 句都选属实句走结局丙。不得把推荐项标成正确答案，也不得在准备日说破匣中是什么。
- **失败结局甲乙丙**（`trap_fail_endings`，仅正式版）：甲为凑不满 100；乙为缴了担保但三证不齐；丙为没选中杠杆句，或第 5、6 句都没选故意错句（含都选属实句）。三种都只露印号一角，不说破是谁的印。Demo 失败占位只对应甲的触发与收句，不要出印面特写。
- 开关 `halfGuideEnabled` 做成可配置，**暂定，待制作人确认**。`allowLoadAfterSetupFail` 固定为 `false`：设局失败不可读档、不能改信，直接进入失败结局（已拍板）。第一章真相已定为 **铜印加强版**（`decided.truth_plan`，已拍板）。失败后整章重开规则见 `chapter_restart`（待制作人确认）。

---

## 7. 开发里程碑建议

每一步结束都应 `npm run dev` 在浏览器里可点可看。下列 4 步都是 **Demo 范围**；设局 / 开匣 / 证据商店不在其中。

### 第 1 步：骨架与空转闭环（约 0.5–1 天）

Vite + React + TS；读入 `game.json`；标题 / D1 交印回执（不占 AP，出示「三印·己巳·一七四」）/ 日程 / 结算 / 结局；账本与 AP；三个行动点可返回假的 `MiniGameResult`。跑完 3 天：开局 3 金、夜结算 −2、D3 夜再扣 25 金情报筹备（配置里保留「待制作人拍板」）、按 100 金线进占位结局；失败后按 `chapter_restart` 从第 1 天清晨整章重开（配置里保留「待制作人确认」）。验收：HUD 显示 3 金与「月鉴事务所」定名；新游戏第一次进日程前必经回执。

### 第 2 步：查错账 + 食宿疲惫（约 0.5 天）

`WorkGame` 用 `errorDefs` 出题（D1 三处同构错账，D2/D3 同类小洗售）。勾选上限为错误行数 + 1，超出由 UI 禁止。实发向下取整到整金：`floor(fullCents × max(0, 正确勾选 − falseMarkPenalty × 误标) / 错误行数 / 100) × 100` 分，默认 `falseMarkPenalty=1`（v0.3.8 发布前先用默认值）。找对 2 / 3 处给 `d1Hints`，不发证据道具。廊下过夜与疲惫 I/II 生效（工资倍率先乘进满额，实发最后只取整一次，不改 21 点胜率）。验收：标准档 D1 满额 7 金、3 个错行；全对 7 金；对 2 错 1 为 2 金；对 2 无误标为 4 金；不标为 0。

### 第 3 步：21 点独立判定 + 「这一眼」（约 1 天）

Pixi 牌桌占位；按 `tableRules` 下注（最小注 1，标准上限 3/8/40，引导 50%/65% 仅推荐）；每把按 `winRate` 独立掷出输赢再配牌；日限额 5 把；D1 夜门口强制授予「这一眼」。读取 `newbieProtection.enabled` 与 `dealerTell.effect.winRateBonus` / `refundFirstLoss`，按配置生效，不要把建议值写死到逻辑里。`cancelSelection` 与 0 把离场不扣任何东西；「这一眼」只在启用且至少打完一把后扣 8 金。输牌必须程序生成并做分支校验（任何要/停分支都不能赢，最多打平）；牌谱池不得按明牌固定对应。发牌器不生成推荐打法下的平局；偏离后若打平则退本、算一把，不重发。发挥档只在 DEV 或 `?debug=1` 显示。

验收：
- 标准档、正常发挥、无破绽、跟推荐打时，累计大量把数的胜率应逼近 80%（不要期望每一场都赢固定把数）；简单档无破绽应逼近 85%。
- 跑一个大样本的「反推荐打法」策略（该停硬要、该要却停），长期胜率 **≤ 配置 p**（修 BUG-02）。
- 0 把离场：不扣 AP、不关当天赌场、不扣「这一眼」。
- 若新客保护开启，D1/D2 本场首输退本金，抽样仍记为输。若破绽开启，本场每把 p 应再 +12pp（再 clip），且本场首输退本金（与新客保护不叠退）。建议加调试 overlay 显示本把 `rolled` / `actual` / 是否退本。

### 第 4 步：炒股、澜羽 logo、打磨（约 1 天）

Pixi K 线；金港公估、北矶航业单跳封顶；澜羽隐藏名 + 已定 15 跳 + 三蜡封羽形 logo；按 `discovery` 规则实现：D1 端详也不算发现，最早 D2 白天可端详发现，发现后幅度切到 `clueTick`。三套小游戏的难度选择接完。通关/失败用第 4.6 节文案。验收：普通股任意一跳绝对值不超过当前 tick；发现澜羽后标准档单跳 25%；3 天打完能看到过线或失败结局。

---

## 8. 剩余未决清单

以下不是「待策划确认」。设局失败读档已拍板为不可读档；第一章真相已定为铜印加强版（已拍板）；`fatigueAffectsWinRate` 已定为 false。按累计失败次数开放每日清晨档位的简易模式已废止，已从本清单移除。还剩下：

1. **跨场隐性发挥识别** — 在独立判定模型下：每把只用当前配置的 `winRate`（正式游玩为正常发挥档；破绽开启时再加已配置的 `winRateBonus`），不要根据历史对局暗改胜率。新手 / 高手仅调试面板使用。若制作人要另做隐性识别，须另文拍板。
2. **21 点牌谱与「看明牌对着打」** — **已定**（不再作为待决项）：每把胜负先按配置 p 独立抽取，再生成符合该结果的牌面并打散；看明牌对着打的额外收益上限是 **0pp**（长期胜率不得高于配置 p）。不要再把偏离后的场次胜率钉在约 48%；旧对照说明不是现行配额。按推荐策略走完则本把等于掷出结果，偏离则按桌面真实比点结算，但不得靠记死牌谱抬高长期胜率。
3. **Demo 无证据商店时，100 金线是否扣占位费** — **待制作人拍板**。策划推荐：D3 夜食宿之后、判定之前，扣除 25 金「情报筹备」（E7+E5+E2+E3=8+3+8+6），不够扣到 0 再判定。不要用见证人路线的 11 金。若改回裸余额 ≥ 100，须在结果里注明「比正片大约宽松 25 金」。v0.3.7 未改此项。
4. **整章重开 `chapter_restart`** — **暂定，待制作人确认**（`chapter_restart.status`、`pending.chapter_restart_from_day1_morning`）。建议值：允许从第 1 天清晨整章重开，已递出的信不保留，不算读档；单局内不能读档改写；不做简易模式。按此实现状态机，不得写成已拍板。
5. **半引导开关 `halfGuideEnabled`** — **暂定，待制作人确认**（`confession_letter.status`、`semi_guidance.status`、`pending.semi_guidance` 均为「暂定，待制作人确认」）。推荐做成可配置，默认按半引导开启。只影响正式版。设局失败不可读档仍为已拍板。
6. **提问点预算（Q1–Q12）与正式验货** — 已有设计初值：`question_points.budget_by_day = [3, 4, 5]`，共 12，不结转；`inspection` 全章第一次 0 点、之后本人 1、委托 2。params 标设计初值待调。只影响正式版。Demo 里徽标不扣点。
7. **新客保本开关 `newbieProtection.enabled`** — **暂定，待制作人确认**（`blackjack.table_rules.newbie_protection.status`）。建议值：开启；D1、D2 每场第一次输退回本金，不影响抽样。关闭则不退。若否决需重跑（对照无保本 43.8%、纯随机 48.5%）。
8. **破绽 `dealerTell.effect.winRateBonus` 与 `refundFirstLoss`** — **暂定，待制作人确认**（`dealer_tell.win_rate_bonus_pp_status`）。建议值：本场每把 +12pp，且退回本场第一次输的本金。可将加成改为 0、将退本金改为 false 以关闭对应效果。若否决需重跑，对照同上。

---

## 附录 A. 已引用数值速查（实现时以 JSON 为准）

来源除另注外均为 `/workspace/planning/params_v0.3.7.json`。经济数字与前一正式表相同，不重跑模拟（`simulation.v037_rerun = false`）。21 点会话模型为 `blackjack.session_model = per_hand_independent_bernoulli`。对齐来源见 JSON `aligned_story`（剧情提案 v0.4.1；v0.4.2 仅定稿收尾、结构不变，不必等）。

| 项 | 值 |
| --- | --- |
| 开局金币 | 3（`chapter.start_gold`）；不做押金、不做典当 |
| 余额线 | 100（`balance_line`），用途为异议担保 |
| 天数 / AP | 3 天，每天 2 时段（`prep_days`, `slots_per_day`） |
| 食宿 | −2 / 夜，共 −6 |
| 疲惫 I / II | 工资 ×0.8 / ×0.6，商店 II ×1.5（不涨「这一眼」与 E5；正式版另排除麻婆处 E4 半份、麻婆处 F3）。`fatigueAffectsWinRate` 已定为 false。`accuracy_pp` −10/−20 只用于 stock/audit 模拟（预留 `applies_to`）。炒股 / 查错账正确率为 simOnly |
| 21 点每天把数 / AP | 5 把、占 1 AP |
| 21 点 80% 定义 | 标准+正常+推理后、不含破绽；每把独立胜率 80%（`blackjack.base_win_rate.正常`） |
| 发挥基础胜率 | 新手 0.68 / 正常 0.80 / 高手 0.88 |
| 难度胜率修正 | 简单 +5pp（`difficulty.blackjack_win_rate_delta.简单 = 0.05`）、标准 0、困难 −2pp |
| 最小注 | 1 金（`blackjack.table_rules.min_bet`） |
| 单注上限（D1/D2/D3） | 标准 3/8/40，简单 2/6/28，困难 4/12/60（`table_rules.bet_cap_effective_by_diff`） |
| 引导下注比例 | 余额不足 10 金 → 0.50，否则 0.65（`guided_bet_fraction`，不强制） |
| 新客保本 | 建议：D1、D2 每场首输退本金（`newbie_protection`；待制作人确认） |
| 普通赢 / 黑杰克 | 1:1；获胜手中 8% 为黑杰克付 3:2 |
| 「这一眼」 | 8 金，全章 1 次，先用后扣；建议本场每把 +12pp 且首输退本金（待制作人确认） |
| 仓位上限 | 8 / 25 / 50 |
| 普通股单跳 | 简单 6%，标准/困难 10% |
| 线索股单跳（发现后） | 15% / 25% / 35%，不设收益上限 |
| 线索股符号序列 | `[1,-1,1,1,-1, 1,1,-1,1,1, 1,1,1,-1,1]` |
| 发现澜羽后正确率（**simOnly**） | 各技能档统一 0.90（`stock.clue_correct_rate_if_found`）。Demo 由玩家看 K 线自选 |
| 炒股判断正确率（未发现，正常发挥，**simOnly**） | 简单 0.78、标准 0.70、困难 0.68。Demo 不掷骰 |
| 查错账处数 | 简单 `[2,2,2]`，标准 `[3,2,2]`，困难 `[3,3,3]` |
| 查错账结算 | 实发向下取整到整金：floor(fullCents × score / 错误行数 / 100) × 100 分；score = max(0, 正确勾选 − penalty × 误标)。默认 penalty=1、max_marks=错误行数+1（待 params v0.3.8） |
| 股票初价 | 金港公估 12，北矶航业 8，澜羽托运 10 |
| 提问点（仅正式版） | D1/D2/D3 为 3/4/5，不结转（`question_points.budget_by_day`） |
| 验货耗点（仅正式版） | 全章第一次 0，之后本人 1、委托 2（`inspection`） |
| E1 直购（仅正式版） | 无 E1a 时 10 金（`evidence_prices.E1_direct_without_E1a`） |
| 第一章真相 | 铜印加强版（`decided.truth_plan`，已拍板） |
| 交印回执（Demo 必做流程） | 编号「三印·己巳·一七四」（`seal_receipt.number`）；D1 白天出门前必经、不占行动点（`required_scene`） |
| 整章重开（待制作人确认） | 从第 1 天清晨整章重开，不算读档，不做简易模式（`chapter_restart`） |
| 忏悔信 status | 「暂定，待制作人确认」（`confession_letter.status`）；失败不可读档仍已拍板 |
| 情报筹备（推荐，待制作人拍板） | 25 金 |
| F1 / F3 标价 | 12 / 6，显示可信度 90% / 70% |

主路线模拟已按独立判定与新桌面规则重跑（`simulation.engine = sim_v036.py`，n=20000，seed=7）。标准·正常、市场未发现+破绽：均值 162.1 金、失败率 20.9%（`comparison_baseline_market_unfound_tell_normal.标准`）；若发现线索股：均值 253.1 金、失败率 8.0%。模拟扣了证据花销，Demo 按推荐扣 25 金。Demo 仍须必得「这一眼」。

---

## 附录 B. 开发启动备忘

```text
npm create vite@latest . -- --template react-ts
npm i pixi.js
```

核心逻辑禁止写进 React 组件。每个小游戏必须能在没有 Pixi 的情况下用假 host 跑完并返回 `MiniGameResult`。
