# 匠魂（Neo Tinkers'）接入：冶炼炉进蒸汽，幻想材料进魔法线

> 定位：把 1.21.1 的匠魂移植版（Neo Tinkers' + Neo Mantle）当成**包内已有的那套金属梯子的一个加工通道**，
> 而不是第四套材料体系。科技金属沿用 `METAL_PROGRESSION.md` / `METAL_ALLOY_TIERS.md` 的档位与统一 id，
> 纯虚构材料（史莱姆钢、玛玉灵一类）退出科技线，只挂在 `era.radiance`（星辉/魔法支线）。
>
> 相关：`METAL_PROGRESSION.md`（金属首次阶段）、`METAL_ALLOY_TIERS.md`（T0–T8）、
> `IU_ALLOY_PLAN.md` §7（奇幻材料退出清单）、`ONEENOUGH_POLISH.md`（oei/oef 定点替换）、
> `KJS_SCRIPT_RULES.md`（脚本写法）
>
> 状态：**已落地**（模组、材料统一、熔体统一、自建材料与属性、门槛都已写进包；任务章节按 §8 的结论留到下次进游戏再加）

---

## 0. 一句话

**冶炼炉 = 蒸汽时代（T3）的一台加工机，和 IU 合金炉 L1 同级；它不新开金属档，只把已有金属换成熔体形态。
钴跟着 IU 的钴走（T4 电力），纯虚构的六种合金（史莱姆钢 / 紫水晶青铜 / 猪铁 / 玛玉灵 / 皇后史莱姆 / 骑士史莱姆 / 凝血史莱姆）
一律挂 `era.radiance`，只在魔法线里出现。**

---

## 1. 现状：本体装回来了

2026-11-30 08:51 那次启动崩溃是 `theaurorian` 的版本检查写错（拿 `3.12.1` 去比 `3.8.0`，判定"低于"），
不是匠魂本身的问题；theaurorian 已经改名 `.disabled`，本轮的处置是：

| 文件 | 版本 | 说明 |
| --- | --- | --- |
| `mods/NeoTinkers-1.21.1-3.12.1-v1.36.jar` | 3.12.1-v1.36 | modid `tconstruct`，1:1 移植版（vancevoj/neotinkers） |
| `mods/NeoMantle-1.21.1-1.21.0-v1.28.jar` | 1.21.0-v1.28 | modid `mantle`，前置库 |

`Thaumaturge-Tinkers` 与匠魂**无关**：它是神秘（Thaumaturge）的附属，只依赖 `thaumaturge`，
名字里的 Tinker 指的是神秘自己的修补匠，不要把它算进匠魂这条线。

---

## 2. 时代卡位

档位口径取 `METAL_ALLOY_TIERS.md` §2（行星即档）：

| 内容 | 阶段 | 档 | 理由 |
| --- | --- | --- | --- |
| 沙砾/黏土 → 焦黑砖 → 冶炼炉、熔炉（melter）、铸造台/盆、工具台、零件台、工匠砧、工具锻造台 | `era.steam` | T3 | 冶炼炉是**合金与批量熔炼**的机器，和 IU 合金炉 L1、高炉同代；放到蒸汽之前会把原始时代的柴堆/炭炉/土高炉一步跳过 |
| 焦黑炉（foundry）一整套（下界焦黑砖、焦黑砖、控制器、浇口/盆/台/流道/排液口） | `era.steam` | T3 | 它与冶炼炉是同一套功能的两个外壳，不能一个开一个锁 |
| 钴矿、粗钴 | `era.electric` | T4 | `METAL_PROGRESSION.md` §4：钴是电力初期（硫化矿火法 → 电解精炼）。匠魂的下界钴矿是**同一元素的新矿源**，不能让它绕开电解段 |
| 钢锭 | `era.steam` | T3 | 与包内钢一致（`astages` 的 `steam_gate_i*` 已经锁着 IU / Mek / 核电三种钢锭） |
| 史莱姆钢、紫水晶青铜、猪铁、玛玉灵、皇后史莱姆、骑士史莱姆、凝血史莱姆 | `era.radiance` | 魔法线 | 纯虚构材料，见 §3 |

**不做的事**：不给匠魂另立 era 节点，不改 `sinkresearch` 的节点图。冶炼炉的解锁跟 `era.steam`
走，玩家拿到蒸汽研究笔记就同时拿到高炉与冶炼炉，读起来是一件事。

---

## 3. 材料表：哪些走科技线，哪些走魔法线

判据照抄 `IU_ALLOY_PLAN.md` §7：**现实里没有、理论上也没有对应物的材料，不进科技线。**

### 3.1 科技线（统一到包内 id，不进魔法线）

| 匠魂材料 | 包内口径 | 档 | 来源 |
| --- | --- | --- | --- |
| 铁 / 铜 / 金 / 银 / 铅 / 镍 / 锡 / 锌 / 铝 / 锇 / 铂 / 钨 / 铀 / 铬 / 镉 | 匠魂**没有自己的锭**，全靠 `c:ingots/*` 标签，直接吃到包内统一后的 IU 锭 | T0–T8 按各自金属 | 熔炼包内锭/粉（矿石已封，见下） |
| 钢 | `industrialupgrade:itemingots/steel_ingot` | T3 | §4 的替换规则 |
| 钴 | `industrialupgrade:itemingots/cobalt_ingot` | T4 | §4 的替换规则；下界钴矿受 `era.electric` 限制 |
| 玫瑰金 | 匠魂自己的 `tconstruct:rose_gold_ingot` | T3（铜+金） | 真实合金（Au-Cu），按"真实但历史性"保留 |
| 肝红铜（hepatizon） | `tconstruct:hepatizon_ingot` | T4（要钴） | 现实里的科林斯青铜，按"真实但历史性"保留 |
| 铋青铜 / 康铜 / 因瓦 / 黄铜 / 青铜 / 铝青铜 / 杜拉铝 / 铅锡合金（pewter）/ 镍硅 / 信号铁 / 流明 / 末影 | 匠魂自己的锭（多数走 `c:` 标签，包内没有对应物时不生成） | 跟随组元 | 真实合金，留在科技线，档位 = max(组元) |

> **矿石不进冶炼炉（2026-12-01 改）**：`tconstruct:ore_melting` 整型已删，粗矿块与粗矿粒的
> 五条 `tconstruct:melting` 也按 id 删掉（`bans/ore_melt_bypass.js`）。冶炼炉只吃
> 锭 / 粒 / 块 / 板 / 齿轮 / 粉。原先"12 粒/矿低于 R1 的 2.0，所以不算捷径"的算法作废——
> 出率再低也还是跳过整条选矿线，现在矿石只能走 R1→R3 再到电炉。
>
> 冶炼炉里这些合金的**配方不改**：它们本来就是"组元熔体 → 合金熔体"，与 IU 合金炉的
> "组元锭 → 合金锭"是同一套成分口径。匠魂的配方里 90 mB = 1 锭，比例与 `IU_ALLOY_PLAN.md` §5 一致
> （青铜 3:1、黄铜 1:1、因瓦 2:1、康铜 1:1、玫瑰金 1:1）。

### 3.2 魔法线（`era.radiance`，科技配方里不出现）

| 匠魂材料 | 成分（熔体配方） | 为什么退出科技线 |
| --- | --- | --- |
| 史莱姆钢 slimesteel | 铁 + 天空黏液 + 焦黑石 | 黏液是虚构介质 |
| 紫水晶青铜 amethyst_bronze | 铜 + 熔融紫水晶 | 紫水晶不是合金组元，现实里没有这种青铜 |
| 猪铁 pig_iron | 铁 + 肉汤 + 蜂蜜 | 纯虚构（"猪铁"是匠魂的玩笑材料） |
| 玛玉灵 manyullyn | 钴 + 下界合金碎屑 | 纯虚构 |
| 皇后史莱姆 queens_slime | 钴 + 金 + 岩浆 | 纯虚构 |
| 骑士史莱姆 knightslime | 钴 + 末影黏液 + 黑曜石 | 纯虚构 |
| 凝血史莱姆 cinderslime | 金 + 灵液 + 焦黑石 | 纯虚构 |

**处理方式**：只挂 `era.radiance`（见 §7），配方一条不删——魔法线（星辉 / 光谱 / 水晶工业 / 新生活）
本来就该能用它们。锭、粒、块三种形态都锁，防的是"跳过锭直接浇块"。

`knightmetal`、`soulsteel`、`necronium` 是**兼容材料**（`craftable: false`，靠别的模组的锭标签点亮），
包里没有对应上游，不去锁也不去删；等哪天装了对应模组再按同一张表补。

---

## 4. 统一：金属只有一颗

两层机制照 `ONEENOUGH_POLISH.md` 的分工：tag 层交给 Almost Unified，逐物品精修交给 OneEnough。

**tag 层（已生效，无需改动）**：`config/almostunified/unification/materials.json` 的 `tags` 里已经有
`c:ingots/cobalt` 与 `c:ingots/steel`，`mod_priorities` 里 IU 排第一，所以匠魂的钴锭/钢锭进包后
自动并入 IU 那一条。

**逐物品层（本轮新增 4 条，`kubejs/data/oei/replacements/`）**：

| 规则文件 | 源 | 目标 | loot_table |
| --- | --- | --- | --- |
| `tconstruct_cobalt_ingot.json` | `tconstruct:cobalt_ingot` | `industrialupgrade:itemingots/cobalt_ingot` | retain |
| `tconstruct_cobalt_nugget.json` | `tconstruct:cobalt_nugget` | `industrialupgrade:nugget/cobalt` | retain |
| `tconstruct_raw_cobalt.json` | `tconstruct:raw_cobalt` | `industrialupgrade:raw_ingot/raw_ingot_cobalt` | **replace**（下界钴矿掉落直接换掉） |
| `tconstruct_steel_ingot.json` | `tconstruct:steel_ingot` | `industrialupgrade:itemingots/steel_ingot` | retain |

效果：冶炼炉浇出来的钴锭/钢锭就是包内那一颗，`/give` 与 JEI 里不会出现第二种钴；
匠魂自己的"9 粒 ↔ 1 锭""9 锭 ↔ 1 块"跟着替换后的锭走，不会产生第二条兑换链。
钢粒包内没有对应物，保留匠魂自己的（9 匠魂钢粒 → 1 IU 钢锭，结果仍是同一颗锭）。

**老存档**：`kubejs/server_scripts/misc/ticon_migrate.js` 补三条 1:1 无序合成
（匠魂钴锭/钴粒/钢锭 → IU 对应物），只用来消化换规则之前已经躺在箱子里的旧物品；
新物品不会从这条配方产出。

**不做的事**：不替换 `tconstruct:cobalt_block` / `tconstruct:steel_block`。
包内没有普通钴块，IU 的钢块是 `blockresource/steel_block`，但金属块在包里只是装饰，
替换它等于把匠魂的方块模型一起改掉，收益为零。

---

## 5. 熔体：统一到匠魂，匠魂没有的自己补

口径：**熔融金属只留一个 id，就是匠魂的 `tconstruct:molten_<metal>`**——已经有的用匠魂自带的，
匠魂没有的（钛、镁、锰、镓、砷、稀土、铪钽铌、米哈洛夫，以及 IU 自己的几种中间合金）
由 `kubejs/startup_scripts/metallurgy/ticon_fluids.js` 在**同一个 `tconstruct` 命名空间**里补注册，
命名、贴图方式、标签都照匠魂的规矩来。

**单位一致，数量不用改**：匠魂 90 mB = 1 锭；包内本来就用 90 mB（`iu_plate_routes.js` 的余烬压板、
`embers/gears.js` 的齿轮压印都是 90 mB），所以这是一次纯 id 平移。

**三种来源都指到匠魂**，全部写在 `kubejs/data/oef/replacements/`：

| 来源 | 例子 | 规则文件 |
| --- | --- | --- |
| IU 短名（冶炼厂） | `industrialupgrade:iufluidiron` | `iu_short_*.json`（25 条） |
| IU 长名（迷你冶炼炉 / 反射炉） | `industrialupgrade:iufluidmolteniron` | `iu_internal_molten*.json`（39 条） |
| 其它模组熔体 | `embers:molten_iron` / `nuclearcraftneohaul:iron` / `qmd:nickel` | `embers_molten_*.json`、`nc_molten_*.json`、`qmd_molten_*.json` |

合计 **94 条**规则指向匠魂熔体：`iu_short` 25 + `iu_internal` 39 + Embers 16 + NuclearCraft 11 + QMD 3。

**匠魂自带、直接吃过去的**：铝、镉、铬、钴、铜、金、铁、铅、镍、锇、铂、银、锡、钨、铀、锌，
加上青铜、黄铜、康铜、杜拉铝、琥珀金、殷钢、钢、黑曜石、石英这些匠魂有材料的合金。
顺带把 Embers 那几种以前没并的（铅、锌、铂、铀、黄铜、康铜）也接上了。

**自建 27 种**（`ticon_fluids.js`，标签挂 `c:molten_<metal>`，只注册流体、不带方块与桶）：

| 类 | 熔体 |
| --- | --- |
| 元素 22 种 | 钛、镁、锰、镓、砷、钆、钕、钇、钼、铌、钽、锆、铪、钒、钡、铋、锶、铊、锗、铱、钯、钋 |
| 虚构 / 历史 | 米哈洛夫 |
| IU 中间合金 4 种 | 铝青铜、锰铁、钛铁、镍铬 |

**仍然留在 IU 的**只剩非金属熔体：碳、荧石、尖晶石、砷化镓——它们本来就不该进金属熔体表。

**本轮不排具体流程**：谁熔谁、哪台机器先建、熔体怎么在匠魂与 IU 机台之间倒，这一轮都不定，
只把 id、命名空间与单位统一掉。

**风险与回滚**：

- IU 的冶炼厂配方表在代码里，命中靠 OEF 的 `FluidStack` 构造替换加 `isFluidEqual` 扩展
  （`unify-fluids-review.md` §0 的机制）。启动后最直接的两条验收：IU 冶炼厂能把铁锭熔成
  `tconstruct:molten_iron`；钛锭能熔成 `tconstruct:molten_titanium`。
- 自建熔体走 KubeJS 的 `StartupEvents.registry('fluid')` 注册进别的命名空间，若 KubeJS 拒绝，
  `logs/kubejs/startup.log` 会有 `[匠魂熔体] 跳过 …`。真出问题就删掉 `ticon_fluids.js` 与
  指向自建熔体的那一批 `iu_internal_molten*` / `iu_short_*` 规则，其余不受影响。
- 升级 TiCon 前先核对新版本是否自带同名熔体：撞 id 的那条会被 catch 住并打警告，删掉对应行即可。
- 世界里已经放置的流体方块、已经抽进机器的旧流体不会自动转换，属于一次性历史残留。

### 5.1 浇铸配方为什么要重写（2026-11-30 修）

现象：进存档时 `logs/kubejs/server.log` 打

```
UnknownKubeRecipe.java#64: Error in 'ServerEvents.recipes':
java.lang.IllegalStateException: Cannot get config value before config is loaded
  at …tconstruct.library.recipe.casting.ItemCastingRecipe.getResultItem
  at slimeknights.mantle.recipe.helper.TagPreference$RegistryComparator.compare
```

原因：匠魂的浇铸结果写的是**标签**（`c:ingots/steel` 一类）。KubeJS 执行 `event.remove({ output: … })`
时要遍历所有配方问一遍"你出什么"，匠魂这条路径会用 Mantle 的 TagPreference 从标签里挑一个代表物品；
标签成员多于一个时，比较器要读 Mantle 自己的配置，而这时候配置还没加载 → 抛异常 →
**触发这次扫描的那个脚本整段失效**（`KJS_SCRIPT_RULES.md` §0 的"一行报错后面全不执行"）。

修法：把 49 个多成员标签对应的 **83 条**浇铸配方**整份覆盖**到 `kubejs/data/tconstruct/recipe/smeltery/casting/`
（KubeJS 的数据包排在模组之后，同路径即覆盖），把 `result` 从标签改成包内统一后的那个物品
（工业升级 > 机械动力 > 原版 > 其他），并去掉 `mantle:tag_filled` 条件。单成员标签与空标签的配方不动。

边界：这 83 条从此跟包内的统一口径走，匠魂自己的标签优先级不再参与；匠魂升级若改了配方路径，
覆盖会失效（回到原配方，日志重新报同一句），按新路径补覆盖文件即可。

### 5.2 工具材料配方：标签收成单一物品（2026-11-30 修）

同一句根因还有第二处：`data/tconstruct/recipe/tools/materials/` 下 135 条 `tconstruct:material`
配方里，有 19 条用标签当原料（`c:ingots/steel`、`c:nuggets/silver`、`c:storage_blocks/lead` 等）。
标签里有多少个成员，匠魂的材料页就在"这种材料能做的东西"里列多少个，于是包里明明统一过，
界面里同一个材料还是挂着四五个不同的锭。

修法同上：把这 19 条按原路径覆盖到 `kubejs/data/tconstruct/recipe/tools/materials/`，`ingredient`
从 `{"tag": …}` 改成 `{"item": …}`，取包内统一后的那一个（工业升级 > 机械动力 > 原版 > 其他），
其余字段（`material` / `needed` / `value` / `leftover` / `neoforge:conditions`）逐字照抄。

| 标签 | 收成的物品 |
| --- | --- |
| `c:ingots/{aluminum,bronze,cobalt,lead,osmium,silver,steel}` | 对应 `industrialupgrade:itemingots/…` |
| `c:storage_blocks/{aluminum,bronze,cobalt,lead,osmium,silver,steel}` | 对应 `industrialupgrade:baseblockingot*/…` 或 `blockresource/…` |
| `c:nuggets/{lead,steel}` | `mekanism:nugget_lead` / `mekanism:nugget_steel`（这两样 IU 没有粒） |
| `c:nuggets/{copper,silver,osmium}` | `create:copper_nugget` / `industrialupgrade:nugget/silver` / `industrialupgrade:nugget/osmium` |

单成员标签的 116 条不动。副作用是这些材料的零件只能由收成的那一个锭做——这正是统一想要的；
玩家手里别的模组的钢锭（机械动力、核科学）要靠 §4 的迁移配方换成统一后的那一个。

### 5.3 熔体标签也收到匠魂一家（2026-11-30 修）

`c:molten_*` 这些公共流体标签在装匠魂之前是三家共用：余烬（`embers:molten_*`）、工业升级
（`industrialupgrade:iufluid*`，由 `kubejs/data/c/tags/fluid/` 手工补进去）、以及匠魂自己的
`#tconstruct:molten_*`。标签里挂几个流体，凡是按标签写的配方（匠魂的浇铸、熔化、合金）在 JEI 里
就会**一条配方摊成几条**，选哪个都通向不同的流体 id。

修法：把有匠魂对应物的 **36 个** `c:molten_<x>` 全部覆盖成一家独大——

```json
{ "replace": true, "values": ["#tconstruct:molten_<x>"] }
```

`data/c/tags/fluid/` 下原来那 11 个"往标签里塞 IU 流体"的文件也一并按这个口径改掉，等于把
上一轮的"OEF 接管 + 标签双挂"收成"标签只挂匠魂"。余烬与 IU 的同类流体于是只剩 id，
没有配方再产出它（`kubejs/data/oef/replacements/` 的 94 条规则已经把引用都改指匠魂）。

`c:molten_dawnstone` 与 `c:molten_dwarven_mithril` 匠魂没有对应熔体，标签原样留着。

## 6. 自建材料：属性、特性与配方

27 种熔体都要能在匠魂里用，所以按匠魂自己的数据格式把材料补全，放在
`kubejs/data/tconstruct/`（KubeJS 的 `data/` 会作为数据包并入）：

| 文件 | 作用 |
| --- | --- |
| `tinkering/materials/definition/<m>.json` | 材料登记：`craftable: false`（和匠魂的金属一致，金属件只能浇铸）、`tier` 1–4 |
| `tinkering/materials/stats/<m>.json` | 11 项属性：头、手柄、握把、弓臂、绑扎、链甲、四件护甲板 + 盾板 |
| `tinkering/materials/traits/<m>.json` | 默认特性 + 护甲上的 `melee_protection` |
| `recipe/tools/materials/<m>/ingot.json` | 锭 → 材料（写 IU 锭的 id，25 种有锭的才有） |
| `recipe/tools/materials/casting/<m>.json` | 熔体（`c:molten_<m>`，90 mB）→ 材料，铸造台就靠这条 |
| `recipe/tools/materials/melting/<m>.json` | 材料 → 熔体，回收工具用 |
| `recipe/smeltery/melting/metal/<m>/ingot.json` | 锭 → 熔体，冶炼炉直接熔化 |

**属性口径**（先定锚点，再按物理性质排）：

- **1.12 参考**：DJ2 里 `plustic` 的钛是耐久 560 / 攻击 6.0 / 速度 6.0 / 挖掘等级 3
  （Galacticraft 模块，等级 3 = 1.12 的钴级）。
- **1.21 刻度**：钢 775 / 2.75 / 6.0 / 钻石，钴 800 / 2.25 / 6.5 / 钻石，
  玛玉灵 1250 / 3.5 / 6.5 / 下界合金，王后史莱姆 1650 / 2.0 / 6.0 / 下界合金。
- **换算**：耐久按 1.12→1.21 的比例（铁 204→250 约 ×1.22，高耐久档约 ×1.6）把钛落到 900；
  攻击沿用 1.21 的钻石级区间（2.2–2.8），速度按"轻/重"分三档；
  护甲板耐久取头部的 0.31 / 0.45 / 0.42 / 0.36 / 0.50（头/胸/腿/靴/盾），与玛玉灵的比例一致。

| 材料 | 耐久 | 攻击 | 速度 | 挖掘级 | 材料级 | 特性 | 熔点 |
| --- | ---: | ---: | ---: | --- | ---: | --- | ---: |
| 钛 titanium | 900 | 2.5 | 6.5 | 钻石 | 3 | 轻量 | 1670 |
| 镁 magnesium | 420 | 1.9 | 6.0 | 铁 | 2 | 轻量 | 650 |
| 锰 manganese | 620 | 2.4 | 5.5 | 钻石 | 3 | 坚实 | 1246 |
| 钼 molybdenum | 1050 | 2.6 | 5.5 | 下界合金 | 4 | 坚实 | 2623 |
| 铌 niobium | 950 | 2.5 | 5.5 | 钻石 | 4 | 延展 | 2477 |
| 钽 tantalum | 1000 | 2.5 | 5.0 | 下界合金 | 4 | 致密 | 3017 |
| 锆 zirconium | 780 | 2.2 | 5.5 | 钻石 | 3 | 延展 | 1855 |
| 铪 hafnium | 800 | 2.3 | 5.0 | 钻石 | 3 | 致密 | 2233 |
| 钇 yttrium | 700 | 2.2 | 5.5 | 钻石 | 3 | 坚实 | 1522 |
| 钕 neodymium | 720 | 2.3 | 5.5 | 钻石 | 3 | 磁性 | 1024 |
| 钆 gadolinium | 700 | 2.2 | 5.0 | 钻石 | 3 | 磁性 | 1312 |
| 钒 vanadium | 700 | 2.5 | 6.0 | 钻石 | 3 | 延展 | 1910 |
| 铱 iridium | 1300 | 2.8 | 5.0 | 下界合金 | 4 | 致密 | 2466 |
| 钯 palladium | 640 | 2.2 | 6.0 | 钻石 | 3 | 磁性 | 1555 |
| 钡 barium | 520 | 1.9 | 5.0 | 铁 | 2 | 维护 | 727 |
| 锶 strontium | 480 | 1.8 | 5.0 | 铁 | 2 | 维护 | 777 |
| 铋 bismuth | 380 | 1.7 | 5.5 | 铁 | 2 | 延展 | 271 |
| 铊 thallium | 420 | 1.6 | 5.0 | 铁 | 2 | 剧毒 | 304 |
| 镓 gallium | 260 | 1.2 | 7.0 | 铁 | 1 | 轻量 | 30 |
| 砷 arsenic | 300 | 1.4 | 5.0 | 铁 | 1 | 剧毒 | 817 |
| 钋 polonium | 350 | 1.5 | 5.0 | 铁 | 2 | 剧毒 | 254 |
| 锗 germanium | 520 | 1.9 | 5.5 | 铁 | 2 | 电击 | 938 |
| 米哈洛夫 mikhail | 1150 | 2.7 | 6.0 | 下界合金 | 4 | 强化 | 1800 |
| 铝青铜 aluminium_bronze | 700 | 2.2 | 6.0 | 钻石 | 3 | 维护 | 1050 |
| 锰铁 ferromanganese | 760 | 2.4 | 5.5 | 钻石 | 3 | 坚实 | 1250 |
| 钛铁 iron_titanium | 820 | 2.4 | 6.0 | 钻石 | 3 | 延展 | 1500 |
| 镍铬 nichrome | 720 | 2.3 | 5.5 | 钻石 | 3 | 炽热 | 1400 |

**熔点写在配方里，超过冶炼炉上限的四种（钼 2623、铌 2477、钽 3017、铱 2466）冶炼炉烧不动**：
这四种要走 IU 的高温炉先出熔体，再把熔体拿到铸造台浇。这一轮只把数据写对，产线怎么排按你的要求没动。

**两个合金没有锭**：铝青铜与钛铁在包内只有熔体没有锭，所以没有"锭 → 材料"那条配方，
只能在冶炼炉里配出熔体后直接浇（`craftable: false` 本来就表示金属件不做零件台）。

### 6.1 语言文件

自建 27 种材料和 27 种熔体在模组自带的 `en_us.json` / `zh_cn.json` 里没有键，界面会把
`material.tconstruct.titanium` 这种原始键直接印出来。补在
`kubejs/assets/tconstruct/lang/{zh_cn,en_us}.json`（KubeJS 的资源包排在模组后，同名文件按键合并）：

- `material.tconstruct.<id>` 与 `<id>.flavor`：材料名与书里的风味文本（27 条各一份，中英各写一份）；
- `fluid.tconstruct.molten_<id>` / `flowing_molten_<id>` / `fluid_type.tconstruct.molten_<id>`：
  熔体名（`ticon_fluids.js` 里已经 `.displayName` 过，这三组是兜底，也覆盖 JEI 与提示框的走法）。

改语言文件同样要重启，`/reload` 只重读数据包不重读资源包。

## 7. 门槛清单（`config/astages/simple/astages/item.json`）

本轮新增 47 条，编号分四组，便于回滚：

| 组 | 前缀 | 条数 | stage | 内容 |
| --- | --- | ---: | --- | --- |
| 冶炼炉结构 | `ticon_gate_s*` | 16 | `era.steam` | 焦黑砖浆（黏土球 + 沙子 + 沙砾 → 焦黑砖浆 → 烧成焦黑砖）、焦黑砖、冶炼炉控制器、熔炉、加热器、燃料罐、铸造盆/台、排液口、浇口、流道、铸造罐、零件台、工具台、工匠砧、修饰工台 |
| 焦黑炉（foundry） | `ticon_gate_f*` | 9 | `era.steam` | 下界焦黑砖、焦黑砖、控制器、浇口/盆/台/流道/排液口、焦黑砧 |
| 钴 | `ticon_gate_e*` | 1 | `era.electric` | `tconstruct:cobalt_ore`（下界钴矿） |
| 幻想合金 | `ticon_fantasy_*` | 21 | `era.radiance` | 七种虚构合金的锭 / 粒 / 块 |

AStages 在 `ServerStartingEvent` 读这份文件，**改完要重启**，`/reload` 不生效。
`recipe.json` 保持 `[]`：本轮只锁物品，不锁配方类型（按 `README_RESEARCH.md` §2.3 的教训，
`<配方类型>//<配方 id>` 写错会直接崩服，没有明确收益就不碰）。

---

## 8. 任务挂点（下一轮，进游戏之后做）

本轮**没有动** `config/ftbquests/quests/chapters/*.snbt`。原因是 `QUEST_WORKFLOW.md` §1 的铁律第一条：
新建章节文件会让 FTB 2101.1.38 把 chapter / quest / task id 全部重写成随机值并丢掉依赖，
必须先让空壳章节进游戏 `reload` 一次。匠魂值得单独一章，但不值得用一个没验过的 snbt 去赌。

下一轮的排法（口径已定，直接照做即可）：

| 章节 | 车道 | 格子 | 出口 |
| --- | --- | --- | --- |
| 工业之始（`5fe0048b1a2b6a65`，蒸汽） | 主线支线「匠魂」 | 焦黑砖 → 冶炼炉控制器 → 冶炼炉（结构）→ 铸造台 → 零件台 → 工具台 → 工匠砧 → 第一次浇铸（铜工具头） | 接回「高温气体」章的钢 |
| 电力时代（`e1c0000000000000`） | 支线「钴」 | 下界钴矿 → 粗钴 → 钴锭 → 玛玉灵前置 | 与电解钴并流 |
| 魔法线（`era.radiance` 首章，随星辉章一起开） | 支线「幻想合金」 | 史莱姆钢 → 紫水晶青铜 → 猪铁 → 凝血史莱姆 → 皇后史莱姆 → 骑士史莱姆 → 玛玉灵 | 收口在玛玉灵工具 |

幻想合金那一支**只挂在魔法线上**：科技线章节里不出现，也不作为任何科技配方的门槛。

---

## 9. 验收

1. **启动**：进游戏，`logs/kubejs/startup.log` 无新报错；`latest.log` 里不再出现
   `mantle … MISSING` / `tconstruct … MISSING`。
2. **统一**：`/give @s tconstruct:cobalt_ingot` 与 `/give @s industrialupgrade:itemingots/cobalt_ingot`
   在 JEI 里指向同一条；冶炼炉里熔 IU 钴锭 → 浇铸 → 得到 IU 钴锭。
3. **门槛**：未到蒸汽时，焦黑砖/控制器在 JEI 里是锁的（AStages 提示），零件台造不出来；
   拿到蒸汽研究笔记后全部解锁。
4. **魔法线**：`era.radiance` 未授予时，`tconstruct:manyullyn_ingot` 一类七种锭/粒/块都锁着；
   授予后（拿到星辉研究笔记）解锁，且它们不出现在任何科技章节任务里。
5. **钴不越层**：未到电力时，下界钴矿是锁的；到电力后与 IU 钴矿同代可用。
6. **材料**：匠魂的书与铸造台的 JEI 里能看到钛、镁、稀土这些新材料；
   熔一锭钛（1670 ℃ 以内，冶炼炉烧得动）→ 铸造台能浇出钛工具头。
   用 `/kubejs reload server_scripts` 不行，数据包改动同样要**重启**才重读材料表。
7. **日志干净**：重启后 `server.log` 里搜 `UnknownKubeRecipe` 与 `Cannot get config value`，应为 0 条；
   若仍有，说明还有别的多成员标签被匠魂当成浇铸产物，把那条配方按上一条的办法覆盖一遍。
8. **语言**：材料页与提示框显示「钛」「熔融钛」，不是 `material.tconstruct.titanium`；
   同一种材料（钢/银/铅/铝/青铜/锇/钴）在材料页只列一个锭、一个粒、一个块，不再按标签铺开。
9. **材料配方**：用机械动力的钢锭做零件台/工具，应当**不能**被当成钢材料（只剩统一后的那一个锭）；
   玩家手里的旧锭走 §4 的迁移配方换掉。

---

## 10. 待确认

1. **冶炼炉要不要更早**：现在是 `era.steam`。如果想让匠魂更早介入（比如接在余烬之后当"第一台合金炉"），
   把 §7 的 `ticon_gate_s*` / `ticon_gate_f*` 整组改到 `era.kinetic` 即可，配方侧不用动。
2. **肝红铜与玫瑰金的定位**：按"真实但历史性"留在科技线；若想更强调魔法感，可以把这两样也挪进
   §3.2，代价是科技线少两种可浇铸合金。
3. **高熔点四种的产线**：钼、铌、钽、铱的熔点在 2500–3000，冶炼炉到不了；
   §6 只把配方与温度写对，IU 高温炉 → 铸造台这条路线要不要写进任务，等启动验过再定。
4. **熔体统一后的流程**：§5 只统一了 id，哪台机器熔、哪条产线先建还没排。

---

## 11. 2026-12-04：材料与熔体搬进附属模组

原先写在 `kubejs/` 里的这批内容现在归 **`Sink-Journey-Tinkers`**（modid `sjtinkers`，
jar 已装进 `mods/`），KubeJS 侧已删除，避免同一批材料被注册两次：

| 原先在这里 | 现在在 |
| --- | --- |
| `startup_scripts/metallurgy/ticon_fluids.js`（27 种熔体） | 模组的 `SJTFluids`（Java，`tconstruct:molten_<metal>`，仍不带方块与桶） |
| `data/tconstruct/tinkering/materials/{definition,stats,traits}/<m>.json`（27 种） | 模组 jar 的同名路径 |
| `data/tconstruct/recipe/tools/materials/<m>/{ingot,casting,melting}.json`、`recipe/smeltery/melting/metal/<m>/` | 模组 jar 的同名路径 |
| `assets/tconstruct/lang/{zh_cn,en_us}.json`（135 条） | 模组 jar 的同名路径 |
| —（KubeJS 的 `.tag([...])` 运行时标签） | `data/c/tags/fluid/molten_<m>.json`，单成员、不 replace |

**id 一个都没改**：材料是 `tconstruct:<metal>`、熔体是 `tconstruct:molten_<metal>`，
所以老存档里的工具、机器里的熔体和所有按标签写的配方都不受影响。数值也是原样搬的，没有重算。

附属模组在 DJ2 那一侧另外加了 13 种材料（魔力钢 / 泰拉钢 / 源质钢 / 活木 / 赛特斯石英 /
福鲁伊克斯 / 星辉金属 / 红宝石 / 蓝宝石 / 橄榄石 / 精炼黑曜石 / 精炼萤石 / 戴斯）和
Tinkers' Addons 的两件机制（额外强化位的四件工具箱、改良 auto-repair），
口径见附属仓库的 `docs/PORT_SCOPE.md`。
