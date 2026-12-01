# 核电线：NuclearCraft 的堆 + QMD 的束流（深入原子）

> 状态：**全部实装**：燃料表、加工章、四段门槛、自建燃料制备、捷径封禁、任务章「深入原子」14 格。基线 MC 1.21.1 / NeoForge / KubeJS 2101.7.2 /
> NuclearCraft(neohaul) 0.10.10 / QMD 1.0.1 / MMCR 0.1.7 / IU 3.4.0.11。
>
> 相关文档：`MIDGAME_PLAN.md` §4（核电骨架与 P5）、`ELECTROLYSIS_LINE.md`（NC 电解池已接入）、
> `CHEMICAL_REACTOR.md`（NC 化工删重）、`ORE_GENERATION.md` §6.4（铀放主世界、钍放末地）、
> `METAL_ALLOY_TIERS.md`（T7/T8 与铀钍的档位）、`IU_L1_BASIC_ELECTRIC.md`（IU 铀线四台的归属）。
>
> **一句话**：NC 是唯一的堆、热交换与涡轮，QMD 是它的上游同位素厂与高阶内件供应商；
> 两家不存在两套核电路线，只有一条链上的三段。

---

## 0. 现在是什么样（盘点，全部有据）

| 事实 | 证据 |
| --- | --- |
| QMD 是 NC 的**附属**，不是平行模组 | `META-INF/neoforge.mods.toml`：`required nuclearcraftneohaul [0.10.10]`，`ordering AFTER`；描述自述 "A Nuclearcraft addon that brings particle accelerators" |
| QMD 的燃料直接写进 **NC 的配方类型** | `data/qmd/recipe/solid_fission/*.json` 的 `"type": "nuclearcraftneohaul:solid_fission_recipe"`，只有 `mix_291` 一族（solid 4 条 + pebble 1 条） |
| QMD **不注册**自己的堆/涡轮方块 | blockstates 里只有 `rtg_strontium`、`turbine_blade_super_alloy`、真空加热器与加速器/腔室件；`QMDFissionPartType / QMDTurbinePartType / QMDRtgPartType` 是给 NC 机器用的内件 |
| NC 有三类堆 | SFR 固态燃料（`overhaul_sfr`，`solid_fission` 81 条燃料）、PBR 球床（`pebble_fission` 27 条，官方仍标 WIP）、MSR 熔盐（`overhaul_msr`，`salt_fission` 27 条） |
| NC 自己的热交换器是半成品，靠 QMD 补 | NC 指南 `heat_exchanger.json` / `condenser.json` 都写着 "not been fully implemented yet"；QMD 的 `qmd.mixins.json` 里只有一条 `HeatExchangerLogicMixin`，把这段逻辑补上了，QMD 指南因此能给出 SFR / PBR / MSR / NSC 的整套循环 |
| 循环效率有个可信区间（默认配方） | QMD 指南《Turbine Cycles》：简单开式 1.0 RF/H、再热 1.5、汞顶 2.0–2.75；MSR 的 NaK 换热 200% → 5.0；核合成腔 5.5 |
| NC 的燃料经济是「同能量、换功率」 | 全族 LE 均为 0.58 MH/锭、HE 均为 1.73 MH/锭；差别只在 `heat`（单芯 H/t）、`time` 与 `efficiency`（1.0 → 1.85） |
| NC 的堆壳现在是零门槛 | `fission_reactor_casing` = `basic_plating` + `steel_chassis` ×8；控制器、涡轮壳同级别 |
| NC 自带两条绕过本包金属线的碎石配方 | `rock_crusher`：闪长岩 → 锆粉 ×2（50%）、安山岩 → 铍粉 ×2（40%）——锆是本包电解锆的产品、铍是 T8 |
| 本包已经把 NC 用进三处 | 水溶液电解池（`ELECTROLYSIS_LINE.md`）、化工删重（`bans/nc_chem_duplicates.js`）、铍粉/铝 tag（`alloy_blends.js`）——它已经半嵌入，不是新模组 |
| 挡路的三件事 | 车/铣/磨（精密件）未做；`REACTOR_TYPES_PLAN.md` §4 的温度门槛因为没有热源一直没启用；IU 铀线四台（`1169 / 1174 / 1465 / 991`）还没阶段锁 |

结论：**不需要"选一个模组"，需要的是给这条已有的单链补上前后的门槛。**

---

## 1. 站位与分工

```
铀矿(主世界 10/区块) ─┐
钍矿(末地 2/区块) ────┤→ 湿法/氟化 → UF6 → 离心浓缩 → 燃料件
稀土浸渣(钍) ────────┘                                   │
                                                          ▼
[QMD] 加速器 → 靶室/辐照器 ── Li-6 / T / Sr-90 / Pu-238 / Cf-252
                                   │                 │
                                   ▼                 ▼
                       三代燃料 / 熔盐 / 聚变     RTG(边远小功率)
                                                          │
[NC] SFR 固态 → PBR 球床 → MSR 熔盐 裂变堆 → 热 → 热交换器 → 涡轮 → FE ─→ 全包 MMCR 产线
                          │
                          └→ 乏燃料 → 后处理 → 钚/锕系 → MOX 闭环
```

- **NC 负责热与电**：堆、热交换器、涡轮、燃料循环、辐照器。全包唯一的裂变发电载体。
- **QMD 负责束流与同位素**：加速器、靶室、核合成、辐照器、液化器、质谱。它产出的东西只去三个地方——
  三代燃料的活化组分、熔盐溶剂（LiF-BeF2 要 Li-6）、以及 RTG/聚变的燃料。
- **不并行**：QMD 没有第二套堆与涡轮，所以不必封；要封的是它顺手带来的**矿石捷径**（§4）。

**章节位置**：T7「深入原子」，接在「汇流（T6）」之后、L3 高级电力之前。
入口是 `era.nuclear`，出口是三件东西：三代燃料跑通、聚变门票（T+D）、边远 RTG 供电。
不用等冰星——铀矿本来就在主世界，钍在末地，`METAL_ALLOY_TIERS.md` 把「铀金属」记到 T8 是按旧口径推的，
本章把**金属铀与锆合金**提前到 T7 是刻意的（见 §9 决策 1）。

前置（都已存在或已排期）：
铀/钍矿（`ORE_GENERATION.md` §6.4）、锆（`electrolysis.js` 的 ZrCl₄ 熔盐电解）、
铪/硼/铅/石墨、硫酸与氟（`REACTOR_TYPES_PLAN.md` 的化工线）、
精密件（车/铣/磨，`MIDGAME_PLAN.md` §3，未做）、IU 铀线四台（作为燃料制备机器并入本章）。

---

## 2. 数值口径

三个全局旋钮在 `config/nuclearcraftneohaul-common.toml`：`fission_fuel_heat_multiplier`、
`fission_fuel_time_multiplier`、`turbine_power_bonus_multiplier`。
单燃料的最终值走 datapack 覆盖：`kubejs/data/nuclearcraftneohaul/recipe/solid_fission/<id>.json`
（本包已经在用同一手法覆盖 NC 的电解池与化工，见 `kubejs/data/nuclearcraftneohaul/`）。
三个全局旋钮**保持 1.0**：燃料值已经写进 datapack，再乘一遍会把后代放大成天文数字。

**只改「烧多久」，不改「多猛」**：单锭能量按代钉死（12 / 36 / 100 MH），
功率沿用 NC 原版给每种形态的 `heat`，`time = 能量 / (heat × efficiency)`。
形态之间的功率关系与 NC 一致（锆合金最猛、氧化物居中、氮化物最耐久），
代差由玩家用浓缩与后处理去换。

| 代 | 代表燃料 | 单芯 H/t | 单锭能量 | 换料周期 | 20 芯净输出（按 1 RF/H） | 每锭成本 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| I 低浓铀 | `leu_235_ni / ox / za` | 96 / 120 / 150 | 12 MH | 104 / 83 / 67 min | 1.9–3 kFE/t | 8 铀锭 + 氟化 + 低浓浓缩 |
| II 高浓铀 / 钚 | `heu_235_*`、`mix_239_*` | 288–450 | 36 MH | 63–99 min | 5.8–9 kFE/t | 8 铀锭（高浓，分离功 ×5）或 6 乏燃料 + 2 铀锭 |
| III 锕系 / QMD 燃料 | `hea_242_*`、`hecf_*`、`mix_291_*` | 690–2028 | 100 MH | 22–65 min | 14–40 kFE/t | 后处理 + QMD 束流产物 |

口径说明：

1. **形态 = 功率与换料周期，代 = 总能量。** `za` 锆合金最猛（H/t 最高、烧得最短），
   `ni` 氮化物最耐久，`ox` 氧化物居中；同代三种形态能量完全相同，所以「用哪种形态」
   是堆型设计的选择，不是数值强弱的选择。
2. **循环效率按 1.0 RF/H 保守估**（QMD 指南《Turbine Cycles》的默认配方区间是
   1.0 → 2.75，MSR 5.0，核合成腔 5.5）。玩家把汞顶与再热搭出来就是收益，不用改燃料表。
3. **RTG 不进主力**：NC `rtg_power [1, 40, 10, 200]`、QMD `strontium_rtg_power 50`。
   它只负责「边远小功率」和「乏燃料里的 Sr-90 有去处」，不参与 2 kFE/t 以上的任何计算。
4. **散热与熔毁保持原样**：`fission_overheat = true`、`fission_heat_damage = false`、
   `fission_meltdown_radiation_multiplier = 1.0`；辐射总开关 `radiation_enabled = true`。

燃料表由脚本生成，**不要手改这些 JSON**：

```
python kubejs/tools/gen_nuclear_fuels.py     # 读 NC jar，写 kubejs/data/nuclearcraftneohaul/recipe/solid_fission/
```

生成的单条长这样（`depleted_hea_242_ni.json`，第三代氮化物，单锭 100 MH / 63 分钟）。
配方 JSON 里不写注释（配方解析器只认字段），全表见 [`NUCLEAR_FUELS.md`](NUCLEAR_FUELS.md)：

```json
{
  "type": "nuclearcraftneohaul:solid_fission_recipe",
  "criticality": 40, "decayFactor": 0.08, "efficiency": 1.4,
  "heat": 936, "time": 76313,
  "itemIngredient": { "count": 1, "ingredient": { "item": "nuclearcraftneohaul:hea_242_ni" } },
  "itemProduct":    { "count": 1, "ingredient": { "item": "nuclearcraftneohaul:depleted_hea_242_ni" } },
  "radiation": 5.96E-4, "selfPriming": false
}
```

QMD 的 `mix_291` 原本就是 2000 H/t × 10,000 t × 5.0 = 100 MH，与第三代口径天然一致，**不改它**。

---

## 3. 结构与机器：把 NC 从零门槛挪到本包材料上（12 类）

> **已实装**：`server_scripts/industrial/nuclear.js` 重写了 22 类配方（壳 / 玻璃 / 三种燃料件 /
> 三台控制器 / 涡轮壳与叶片 / 热交换器壳与三种管束 / 后处理机 / 辐照器 / 三种屏蔽与反射 / SiC 叶片）。
> NC 自己的散热片、冷却器、慢化剂矩阵**没有动**——那些是堆芯设计的一部分，不是结构件。
> 三台控制器都要 `kubejs:machined_precision_part`（加工中心产物），所以核电天然排在精密加工之后。

原则：**壳用本包的结构材料，内件用本包的精密件，线圈材料直接对应本包的金属档**。
NC 原配方全是 `basic_plating / steel_chassis / NC 自家合金`，这一段不重写，整章就没有工程感。

| NC 方块 | 现在 | 改为 | 门槛 |
| --- | --- | --- | --- |
| `fission_reactor_casing` | 基础板 ×4 + 钢机架 | 304 板 ×4 + 石墨隔层 ×2 + 钢机架（×8 出） | T7 入口 |
| `fission_glass` | 玻璃 + 铅板 | 硼硅玻璃 + 铅板 ×2 | T7 |
| `solid_fuel_fission_controller` | 钢底盘 + 电路 | 精密件（车/铣/磨）×2 + 铅屏蔽 + 电路板 | T7 主线 |
| `pebble_bed_/molten_salt_fission_controller` | 同上 + NC 合金 | 第 II / III 代入口，吃 316L + 因科镍 | II / III |
| 端口（cell / coolant / item / redstone） | NC 板 | 不锈钢法兰 + 石墨/PTFE 垫 | T7 |
| 散热片 / 气体冷却器 / 加热器（水、氦、NaK、CO₂…） | 对应金属块 | 保留材料对应关系，但金属要来自本包（水冷=铜/钢、氦冷=因科镍、NaK=不锈钢） | T7 |
| 中子屏蔽（铅、硼银、铪） | NC 硼/银 | 铅屏蔽 → 硼钢 → **QMD 铪屏蔽**（三代） | I / II / III |
| 反射器（铍、碳化钨） | NC 铍 | 铍反射器（T8 提前）→ **QMD 碳化钨**（三代） | II / III |
| 涡轮壳 / 转子 / 叶片 | NC 钢 + 自家合金 | 因科镍壳；**叶片走装配线的钛/因科镍精密件**；`qmd:turbine_blade_super_alloy` 作三代件 | T7 → III |
| 涡轮线圈（镁/铝/铍/金铜） | 对应金属 | 保留阶梯，`conductivity 0.88 → 1.12` 就是材料档的回报 | T7 起 |
| `heat_exchanger_*` | NC 板 + 管 | 钼钢 → 因科镍管束（`furnace_tube_*` 同族） | T7 后段 |
| `fuel_reprocessor` / `fission_irradiator` | 钢 + NC 件 | 铅衬里 + 因科镍 + 精密件；辐照器吃 `qmd` 靶件 | T7 后段 |

> 精密件仍按 `MIDGAME_PLAN.md` §3 的三层规则来：粗（Create）→ 中（IU）→ 精（MMCR 车/铣/磨）。
> **车/铣/磨没做之前，本章只能停在 P1–P2**，这是本章唯一的外部依赖，不要用 NC 钢材绕过它。

---

## 4. 燃料制备与后处理（三代 × 三形态）

| 环节 | 载体 | 改法 |
| --- | --- | --- |
| 铀浓缩 | IU 离心机（`1465` 浓缩机）/ NC 离心机（143 条全是同位素分离与 NaK，不动） | 浓缩机加 `era.nuclear` 锁 |
| 氟化 | 主线氟化工（萤石 → HF → F₂）+ NC 的 `UF6` 链 | 两条只留一条：**用主线的 F₂ 产 UF6**，NC 那条若撞车按 `nc_chem_duplicates.js` 的手法删 |
| `ox` 陶瓷 | 六档釜 / 烧结炉 | UO₂ 粉 → 压制 → 1500 ℃ 烧结；最便宜，功率居中 |
| `ni` 氮化物 | 通用反应器（高压 20 bar + 氨/氮） | 成本最高，功率最低、烧得最久（`efficiency` 最高） |
| `za` 锆合金 | 锆线（`ZrCl₄` 电解 → 海绵锆 → 拉管） | 包壳管 + 芯块；单芯功率最高，换料最频繁 |
| 后处理 | `fuel_reprocessor` + 湿法段 | 乏燃料 → 硝酸溶解 → 萃取 → Pu/锕系；闭环进 MOX，不新开矿 |

铀钍的来路已经定了（`ORE_GENERATION.md` §6.4）：铀在主世界、钍在末地与稀土同层；
稀土线的 `kubejs:iron_thorium_residue`（`RARE_EARTH_LINE.md`）就是钍的第二个来源。
**这一章不新增任何矿**。

---

## 5. 束流：QMD 的正确用法

QMD 的价值不在发电，在于**它能把一种元素变成另一种**。三个用途，按代排：

| 产物 | 怎么来 | 去哪 |
| --- | --- | --- |
| Li-6 | 质子束打铍靶（`target_chamber/001_proton.json`） | 熔盐溶剂 LiF-BeF₂（NC 的 MSR）、三代燃料 |
| 氚 T | 靶室/辐照器；也可从重水堆副产 | 聚变（D+T）、中子源 |
| Sr-90 / Pu-238 | 乏燃料离心 + 辐照器 | `qmd:rtg_strontium`、NC 的 RTG（边远供电） |
| Cf-252 | 锕系嬗变链 | SFR 启动中子源、`nuclearcraftneohaul:californium_source` |

门槛（不放宽）：加速器要吃**液氦/液氮**（QMD 液化器 + 本包空分）、**超导磁体**（NbTi → Nb₃Sn，铌钛来自本包）、
RF 腔（铜/铝）。所以 QMD 段天然排在三代燃料之后，也天然把「超导 / 低温」这条工艺接进主线。
靶室一次循环按 **10 分钟**计（`qmd` 配方时间参数统一覆盖），产出按「每循环若干单位」写进 JEI，
**不引入第二套发电数值**。

---

## 6. 阶段锁与研究节点：一条链，四个门

核电线不再是一个门，而是四段，每段一张笔记、一把阶段锁。
笔记只能按顺序刻（后一张的成本里带着前一段的材料），链条被拉成串：

| 段 | 笔记 | 研究站成本 | 授予 | 这一段的机器（AStages 锁） |
| --- | --- | --- | --- | --- |
| ① 燃料 | `research_notes_nuclear` | 铀 4 + 锆粉 4 + 铅板 8 + 演算 16（8000 FE / 900 s / 算力 2 / tier 2） | `era.nuclear.fuel` | IU 浓缩机、辐射矿处理机、工业选矿机 |
| ② 热工 | `research_notes_nuclear_thermal` | 精密加工件 1 + 石墨板 8 + 因科镍 2 + 演算 24（10000 / 1200 / 3） | `era.nuclear.thermal` | NC 三种堆控制器、涡轮、热交换器、辐照器 |
| ③ 后处理 | `research_notes_nuclear_reprocess` | 铅板 12 + 不锈钢 4 + 精密构件组 2 + 演算 24（12000 / 1500 / 3 / tier 3） | `era.nuclear.reprocess` | 燃料后处理机、NC 衰变发电机、IU 核废料再循环机、锶 RTG |
| ④ 束流 | `research_notes_nuclear_beam` | 铌钛 4 + 钛板 8 + 精密加工件 2 + 演算 32（16000 / 1800 / 4 / tier 3） | `era.nuclear.beam` | QMD 线形/环形加速器、靶室、核合成腔、液化器 |

三段设计意图：

1. **每段的成本就是上一段的产物**。热工笔记要石墨与因科镍（燃料段的屏蔽与结构），
   后处理笔记要铅与不锈钢（热工段的堆材料），束流笔记要铌钛与钛（后处理段的耐蚀件）。
   这不是为了让玩家刷材料，是让"跳段"在配方上做不到。
2. **① 不给电**。燃料段只产燃料件与浓缩铀，没有任何发电能力；玩家必须先证明燃料链跑通。
3. **③ 才闭环**。没有后处理就没有钚与 MOX，第二代燃料只能靠①的高浓铀，产率差一个数量级；
   ④ 才谈三代燃料与聚变。RTG 放在③，因为它吃的是乏燃料里的 Sr-90。

> **一条口径要写清楚**：AStages 的 `recipe.json` 是空的，所以这四把锁拦的是**机器**，
> 不是**工序**。玩家在解锁①之前照样能在六档釜上跑浸出——但那条链在②之前不产生任何电力，
> 提前备料是允许的（现实里也是先造燃料再造堆）。真要拦工序，得给 `recipe.json` 补条目，那会波及全包，不在本章范围。

研究站配方由 `kubejs/config/sinkresearch/nodes/nuclear_era.json` 生成，
`python kubejs/tools/check_research_nodes.py` 通过（29 节点 / 30 unlock key）。

### 6.1 自建燃料链（已实装：十一族，铀/钍/钚三路）

现在 81 条燃料件还是 NC 的默认配方（铀粉 + 氧/氮/锆直接压），燃料段因此偏薄。
P6 把这一段换成自己的化学链，让①真正有内容。

**P6a 已实装**（`startup_scripts/industrial/nuclear_items.js` + `server_scripts/industrial/nuclear_fuel_line.js`）：

| 步 | 反应 | 载体 | 比例 |
| --- | --- | --- | --- |
| ① 浸出 | 碎铀 2 + 硫酸 1000 + 水 500 → 黄饼 2 + 尾矿浆 500 | 六档釜 · 浸出池 | 240 t / 96 FE/t |
| | **黄饼就是 `mekanism:yellow_cake_uranium`**，不另造物品：Mek 的铀处理链也用同一块饼，两条路在 JEI 里能对上 |
| ② 制 HF | 萤石粉 1 + 硫酸 1000 → 氢氟酸 2000（**Mek 的 `mekanism:hydrofluoric_acid`**） | 通用反应器 · 流化床 | 200 t / 128 FE/t |
| ③ 氟化 | 黄饼 1 + 氢氟酸 1000 + 氟 500 → UF6 1000（**Mek 的 `mekanism:uranium_hexafluoride`**） | 通用反应器 · 流化床 | 300 t / 192 FE/t |
| ④ 浓缩 | UF6 1000 → 低浓 UF6 120 + 贫化 UF6 800 | NC 离心机（`centrifuge/uf6_enrich.json`） | 分离功 2.0，80 mB 级联滞留 |

物流口径：**1 份碎铀 → 1 份黄饼 → 1 份 UF6 → 0.12 份低浓 UF6 → 0.24 份低浓铀**。
也就是说一颗低浓燃料锭背后是 ~4 份碎铀和两级氟化，而不是"铀粉 + 氧"。
氢氟酸在②产出、在③与⑤消耗并回收一部分，形成小循环。

**P6b 已实装的部分**：

| 步 | 反应 | 载体 | 比例 |
| --- | --- | --- | --- |
| ⑥ 二级级联 | 低浓 UF6 1000 → 高浓 UF6 220 + 贫化 700 | NC 离心机（`centrifuge/uf6_enrich_high.json`，分离功 3.0） | 220/1000 |
| ⑦ 还原高浓 | 高浓 UF6 1000 + 氢 1500 → 高浓铀 1 + 氢氟酸 1200 | 通用反应器 · 流化床 | 300 t / 224 FE/t |
| ⑧ 芯块 | 低浓铀 2 + 氧 500 → 氧化芯块 4；+ 氨 500 → 氮化芯块 4；+ 锆粉 1 → 合金芯块 4 | 热处理炉 · 烧结池（新池 `ht_sinter`） | 600 / 480 t |
| ⑨ 包壳管 | 锆块 1 → 包壳管 4 | 车床（硬质合金池，镗孔） | 240 t / 192 FE/t |
| ⑩ 燃料棒 | 片 1 芯块 8 + 片 2 包壳 1 → 燃料棒 1 | 装配线（新池 `assembly_line_fuel`） | 200 t / 256 FE/t |

**已经接上堆的部分**：`leu_235` 的三种形态（`ox / ni / za`）不再是 NC 默认配方，
改成 `燃料棒 → 燃料件`；也就是一颗低浓燃料锭现在要走
**碎铀 ×4 → 黄饼 → UF6 → 两级离心 → 金属 → 芯块 → 包壳 → 装配 → 燃料件** 九个工序。

**总表**（27 族燃料件的归属）：

| 族 | 现状 | 说明 |
| --- | --- | --- |
| `leu_235`、`leu_233`、`tbu` | **自建链** | 低浓铀棒 / U-233 棒 / 钍棒 |
| `heu_235`、`heu_233`、`lep/hep/mix` | **自建链** | 高浓棒 / U-233 棒 / 钚棒 / MOX 棒 |
| `len/lea/leb/lecm/lecf`（16 族） | 保留 NC 默认 | 这 16 族的配方本来就吃离心/后处理产出的同位素化合物，再加芯块只是多一道工序、不多一个门槛；门槛在"同位素从哪来"，由 ③④ 管 |
| 组件（8 棒一束） | 不做 | NC 逐格烧燃料件，组件没有消耗端 |

## 6.1b 与 Mek 的分工

Mek 负责"矿到黄饼"，本包负责"黄饼到燃料件"。

| 环节 | 谁做 | 说明 |
| --- | --- | --- |
| 矿 → 黄饼 | Mek | 5 倍铀处理链的产物就是 `mekanism:yellow_cake_uranium`，本包不另造黄饼 |
| 黄饼 → UF6 | 本包 | 反应釜：黄饼 + 氢氟酸 + 氟 → `mekanism:uranium_hexafluoride`（用 Mek 的流体形态） |
| UF6 → 同位素 | 本包（基础）/ Mek（高级） | NC 离心机出 `uranium_235` + `uranium_238`；Mek 的同位素离心机是后期的高产机器 |
| 同位素 → 芯块 → 棒 → NC 燃料 | 本包 | 热处理炉烧结、车床镗包壳、装配线装棒 |

**流体只借 Mek 的**：氢氟酸和 UF6 都直接用 `mekanism:hydrofluoric_acid` / `mekanism:uranium_hexafluoride`。
Mek 的化学品本来就有流体形态，蒸发器与冷凝器两头都能转，所以不用再注册一份同样的流体。
现在全包只剩一个自建流体：`kubejs:thorium_nitrate`（Mek 没有硝酸盐溶液）。

**离心直接出金属，不再有还原步**：离心机按 1000 份 UF6 分开两股同位素，
常规档 1 × `uranium_235` + 8 × `uranium_238`，高档 4 + 5。省掉的还原步在现实里是 UF6 加氢还原成金属，
游戏里这一步没有决策空间，删掉不影响玩法。

**任务章已写**（P6e）：「深入原子」那 14 格由 `kubejs/tools/gen_nuclear_quests.py` 生成，
挂在原有 5 格铀钍矿脉后面（`7C4E0000000000C4` 往右接）：

| 格 | 内容 | 门槛 |
| --- | --- | --- |
| D1 | 研究笔记·核燃料 | ① fuel |
| D2–D5 | 黄饼 → 氢氟酸 → 六氟化铀 → 低浓铀 | 湿法与氟化 |
| D6–D9 | 精密加工件 → 烧结芯块 → 包壳管 → 装棒 | 加工章 |
| DA、DB | 研究笔记·热工 → 固体燃料反应堆 | ② thermal |
| DC、DD | 研究笔记·后处理 → 钚与 MOX | ③ reprocess |
| DE | 研究笔记·束流 | ④ beam |

id 写死在脚本常量里（`7C4E0000000000D1..DE`），跑一遍是「有就替换、没有就追加」，
不改已有的 quest / task id，存档进度不动。坐标也是算的：D1–D8 在 y=0 往右，
D9 折到 y=−4，D10–D14 往左回来，折角是竖线，不穿格。

流体那几格交的是**桶**：FTB 的任务不认流体，所以氢氟酸与 UF6 各交一桶
（`mekanism:hydrofluoric_acid_bucket` / `mekanism:uranium_hexafluoride_bucket`）。

校验：`check_quests.py 7c4e2f5cb393c0ae` 结构通过（26 格、id 唯一、无重叠、无交叉），
`check_snbt.py` 通过，本批 14 格文案 `check_quest_text.py` 无违规。
这一章原有 5 格铀钍矿脉的文案是上一轮写的，仍带着旧的长句与分号，
`check_quest_text.py` 会照报——那是既有债，不在这批里改。

## 7. 实施顺序

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| P1 ✔ | 燃料表 datapack（81 条，`kubejs/tools/gen_nuclear_fuels.py` 生成）+ JEI 文案（`client_scripts/industrial/nuclear_info.js` + 两条 lang） | 生成脚本产出 81 条、JSON 全部可解析；单堆标定待进游戏 |
| P2 ✔ | 22 类配方重写（`server_scripts/industrial/nuclear.js`）；阶段锁顺延到 P5 | 所有引用的 NC/IU 方块 id 全部对上注册表；控制器吃精密加工件 |
| P3 ✔ | 燃料制备（三形态、UF6、浓缩、后处理闭环）已由 P6a–P6d 落地 | 乏燃料能回到 MOX；三种形态同能量、成本不同 |
| P4 | 束流输出（Li-6 / T / Sr-90 / Cf-252 四条产物链）——机器与阶段锁已就位，产物链未做 | 四条产物各有一条可用链 |
| P5 ✔ | 四段研究链与四把阶段锁（3 / 6 / 4 / 5 台机器）；任务章待 P6 | `check_research_nodes.py` 通过；每段成本都吃上一段的产物 |
| P6a ✔ | 黄饼 → 氢氟酸 → UF6 → 离心浓缩 → 低浓铀 五步（4 物品 + 4 流体 + 5 条反应） | 1 份碎铀 → 0.24 份低浓铀，氟化与还原自洽 |
| P6b ✔ | 二级级联与高浓铀、三种芯块（烧结池）、包壳管（车床）、燃料棒（装配线新池）、`leu_235` 三形态接上棒 | 低浓燃料件全链九个工序；`leu_235_*` 的原配方已删 |
| P6c ✔ | 钍基（tbu）与 U-233（leu_233）两族接芯块与棒：铁钍渣/钍粉 + 硝酸 → 硝酸钍 → ThO₂ 芯块 → 棒；乏钍棒后处理回收 U-233 | 6 条燃料件原配方已删；钍链自洽闭环 |
| P6d ✔ | 高浓铀、钚与 MOX 三路芯块与棒；第二代 8 族 24 条燃料件改写；`bans/nuclear_shortcuts.js` 封掉 NC 碎石机锆/铍与 QMD 浸出机 | 11 族 33 条燃料件走自建链；锕系 16 族保留 NC 配方并写明理由 |
| P6e ✔ | 任务章「深入原子」14 格（`tools/gen_nuclear_quests.py`） | `check_quests.py` 结构通过；14 格文案过 `check_quest_text.py`；实机未看形状 |

---

## 8. 防止绕开阶梯（要删/要锁的）

| 对象 | 处理 | 理由 |
| --- | --- | --- |
| NC `rock_crusher` 的 `zirconium_dust`（闪长岩 50% → 锆粉 ×2）与 `beryllium_dust`（安山岩 40% → 铍粉 ×2） | **已删**（`bans/nuclear_shortcuts.js`） | 绕过本包锆的 `ZrCl₄` 熔盐电解与 T8 的铍；同配方副产的萤石粉不再可得，HF 已改吃 `c:dusts/fluorite`（Mek 萤石） |
| NC `rock_crusher` 其余 3 条（重晶石 / 菱锰矿 / 无魂砂岩） | 保留 | 不与主线冲突，留着当小产线 |
| QMD `ore_leacher`（400 t / 50 FE/t） | **已删**（按 recipe type 清空） | 与本包浸出段重复，且是零门槛矿石倍增 |
| IU 铀线四台 `1169 / 1174 / 1465 / 991` | 锁 `era.nuclear` | `IU_L1_BASIC_ELECTRIC.md` §4 已经这样定，这一章就是它们的落点 |
| NC 被动电（RTG / 太阳能板） | 不封，压低 | 数值上不进主力，留着做边远供电 |
| Mek 裂变/聚变/反物质 | 已封 | `bans/mek_nuclear.js`，无需再动 |
| NC 化工重复配方 | 已删 5 条 | `bans/nc_chem_duplicates.js`；新增氟化工若撞车照此办理 |

---

## 9. 需要拍板的三件事（本文默认按"建议"写）

1. **铀金属 / 锆合金从 T8 提前到 T7。** 不提前，本章就要等冰星（四阶火箭、未计划），
   等于整章不存在。建议：`METAL_ALLOY_TIERS.md` 里铀钍那一行改注「T7 核电章，不随行星」。
2. **三代燃料必须过 QMD 束流。** 这是让 QMD 有存在意义的唯一设计；不这样，QMD 只是一个可选的玩具。
3. **堆余热暂不接 MMCR 温度门槛。** 直觉上很配（`REACTOR_TYPES_PLAN.md` §4 的温度判定一直缺热源），
   但温度判定本身没验证过，先不做；等 P4 之后单独测一次再接。

---

## 10. 未验证 / 风险

1. **H/t → FE/t 的实测**：指南给的是循环效率（1.0–2.75 RF/H），但本包这套堆+涡轮的实测还没做；
   偏差大就动 `turbine_power_bonus_multiplier` 一次，别改燃料表。
2. **液氦的可获得性**：本包空分目前只有 N₂/O₂，氦要么走 QMD 的大气收集器，要么走 NC 的氦（聚变/离心副产）。
   拿不到液氦，加速器就停在 P4 之前。
3. **堆尺寸上限**：`fission_max_size = 24` 与服务器性能；一个满尺寸堆的方块实体开销要在服务器上量一次。
4. **辐射与防护的可得性**：`radiation_enabled = true` 之后，`IU` 的 hazmat 与 NC 的屏蔽能不能在 T7 拿到，
   决定玩家是「穿防护服进厂房」还是「整章劝退」。
5. **`mix_291` 在 NC 堆里的实际表现**：QMD 的燃料配方类型是 NC 的，但它自己的 `fission_heating`
   也参与换热，两套数值第一次跑起来要对照一次。
