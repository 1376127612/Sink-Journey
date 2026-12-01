# 通用反应器（反应器 + 塔器 + 六个能力池）

> 状态：**已实现（v2，石油线并入）**。基线 MC 1.21.1 / NeoForge / MMCR 0.1.7 / IU 3.4.0.11 /
> KubeJS 2101.7.2 / PneumaticCraft:R 8.2.24 / Mekanism 10.7.19 / Sink Journey Core 0.1.0
> 机器与内件：`startup_scripts/industrial/reactors_v2.js`（**改完完全重启**）
> 结构与配方：`server_scripts/industrial/reactors_v2.js`（`/reload` 生效）
> 内件等级：`startup_scripts/oil/g1_machines.js`（炉管 / 塔板 / 催化剂床）+ 本文件机器脚本（催化剂 / 耐压 / 树脂）
> 机壳：Sink Journey Core 的 `SJReactorCasings`（`sinkjourneycore:reactor_casing_*` 六档，Athena 连通纹理；配方 `server_scripts/industrial/casings.js`）
> JEI 说明：`client_scripts/industrial/reactors_v2_info.js`
> 釜的分工：`CHEMICAL_REACTOR.md`；石油线：`OIL_LINE_V2.md`

---

## 0.5 机壳与朝向（两个坑）

**机壳不是随便贴个 texture。** MMCR 的控制器和成型后的仓都会去读 `appearance` 指向的方块模型
（`AppearanceStateResolver`），所以壳必须是真方块。六档各注册一个满方块
（`sinkjourneycore:reactor_casing_kinetic / _steam / _basic / _improved / _advanced / _perfect`）。
配色是照原模组取色的：机动对 Create 的 `brass_casing`（暗褐底 + 亮奶金钉），蒸汽对 IU 的
`steam_machine/*`（暖黄褐 + 奶白高光），IU 四档对 IU 自己的 `gas_reactor/casing/*_casing_side`
（钢体 + 等级色：灰 / 蓝 / 金 / 紫）。前两档给六档釜用，反应器与塔器只走 IU 四档。blockstate 走
`athena:loader: athena:ctm`，贴图是一张 8×8 的重复单元——一块机加工钢板：左上倒角受光、右下落影、板缝是一道浅凹槽、
沿 Y 有一层细拉丝、板中一道极细的机加工槽（槽底染档位色，档位色只在那里露面）。
没有铆钉和压筋，高级感靠倒角与拉丝，档位辨识靠那道槽。五张 sprite 是
center / vertical / horizontal / particle / empty，外露的一边再加一道更深的包边缝。结构和 `appearance` 指同一个方块 →
整面墙、控制器、仓拼起来接缝被消掉，只在轮廓留一道边。换档就换壳色，配方是四张本档板压四块壳（六档同一张表在 `industrial/casings.js`）。
仓和控制器不用另算：MMCR 成型后会去读机器的 appearance，所以它们本来就跟着壳体走连通纹理，
只有没组进机器的散仓才是原版外观。

**MMCR 的 `pattern(...)` 是竖直切面，不是叠层。** 一次调用 = 一个 Z 位置上的整面墙，行是 Y，
切面沿 Z 推进。按「一层一层往上叠」写，3×3×8 会变成一个 3 高 × 8 长的横躺结构——塔器当初就是
这么躺下的。脚本里结构按 `levels[y][z]` 写（和图上同一顺序），`registerStructure` 负责转置成切面。

---

## 0. 判定权在谁手里

一台机器能做多少配方不是通用性，**谁来判定能不能做**才是。现在的判定是三层：

| 层 | 决定什么 | 机制 | 状态 |
| --- | --- | --- | --- |
| 能力池 | 这台机器属于哪类接触方式 | `recipePool(A, B, C, D)` 多池 + 控制器界面选池 | 已用 |
| 内件 | 装的是催化床、耐压筒、炉管还是塔板 | `api.levelSlot()` + 配方 `mmcr:level` | 已用 |
| 条件 | 这条反应此刻跑不跑得动 | 气压 / 料比 / 温度 | 气压与温度都已用（温度走热源内件，见 `TEMPERATURE_TIERS.md`） |

所以：加一条反应只加配方；加一类工艺只要它落进已有池；加一台机器只声明它入哪个池。

---

## 1. 通用反应器 `sinkjourney:universal_reactor`

3×3×6，与大型机型同为四档（基础 → 改良 → 高级 → 完美，壳与仓锁本档，并行 2 / 3 / 4 / 6），入四个池：

| 池 | 中文 | 承接 |
| --- | --- | --- |
| `sinkjourney:reactor_gas_solid` | 气固固定床 | 蒸汽重整、变换、SO₂ 氧化、氨氧化、石脑油加氢精制 |
| `sinkjourney:reactor_fluidized` | 流化床 | 沸腾氯化、冷氢化 |
| `sinkjourney:reactor_high_pressure` | 高压合成 | 甲醇（CO / CO₂）、氨合成 |
| `sinkjourney:reactor_cracking` | 管式裂解 | 石脑油蒸汽裂解（钢 → 钼钢 → 因科镍 → 钛 炉管） |

```
y5  XHX      F/J = 流体输入（北/东）   I = 物品输入（西）
    XXX      G/K = 流体输出（北/东）   O = 物品输出（西）
    XXX      R = 催化剂槽（北）        T = 炉管槽（南）
y4  XPX      P = 耐压容器槽（北）      E = 能量输入（南）
    X X      H = 热源内件槽（北，保温层 … 等离子炬）
    XEX      C = 控制器（北墙底层）
y3  XGX
    O K
    XXX
y2  XRX
    X X
    XTX
y1  XFX
    I J
    XXX
y0  XCX
    XXX
    XXX
```

层序按 MMCR 的写法：一次 `pattern(...)` 是一张竖直切面（行是 Y，切面沿 Z 推进），
不是「一层一层往上叠」。图上每层三行 = Z 由北到南，注册时脚本把 y 分层转置成切面。

三个内件槽，放等级定义里的合金块就是换工艺；**三个槽都要有方块才能组成**，
不用的那个放本类型最低级（催化剂放镍转化催化剂、耐压放锻钢耐压筒、炉管放钢炉管）：

| 槽 | 等级 | 元件 | 用途 |
| --- | --- | --- | --- |
| 催化剂 | `catalyst_nickel_alumina` → `iron_chromia` → `copper_zinc` → `vanadia` → `iron_promoted` → `platinum_rhodium` | 镍转化 / 铁铬变换 / 铜锌合成 / 钒氧化 / 熔铁合成 / 铂铑网 | 重整、变换、甲醇、SO₂ 氧化、氨合成、氨氧化 |
| 耐压容器 | `forged_steel` → `multilayer` → `wire_wound` | 锻钢整体 / 多层包扎 / 绕带式 | 甲醇（多层包扎）、氨合成（绕带式） |
| 炉管 | `furnace_tube_steel` → `molybdenum` → `inconel` → `titanium` | 钢 / 钼钢 / 因科镍 / 钛 | 石脑油裂解深度与结焦 |

催化剂还带活性加成（×1.00 → ×0.85 / 并行 +2 → ×0.72 / +4）；炉管决定裂解产物分布；
耐压容器只做门槛，不改动力学。

### 1.1 内件是专用元件，不再是合金块

每个内件都是自己的方块（`kubejs:catalyst_nickel_alumina`、`kubejs:pressure_vessel_wire_wound`、
`kubejs:furnace_tube_titanium`…），有自己的名字、贴图和配方：

- **注册**：`startup_scripts/industrial/reactor_parts.js`（28 种，八族：催化剂 / 耐压容器 / 炉管 /
  塔板 / 催化床 / 树脂 / 搅拌器 / 衬里）；
- **制造**：只在装配线上做（`ASSEMBLY_LINE.md` §4.2）——8 块合金 + 两路工艺液体 → 16 件，
  比合成格省一半料；`server_scripts/industrial/reactor_parts.js` 只留「元件拆回合金块」这一边，
  换档、拆机器不掉材料；
- **贴图**：`kubejs/assets/kubejs/textures/block/reactor_part/<id>.png`，生成脚本
  `kubejs/tools/gen_reactor_parts.py`。底板按材料上色（钢灰 / 不锈钢 / 因科镍 / 钛 / 钒 / 钴铬 / 金银），
  再叠一个族的符号（催化剂是颗粒、耐压是厚壁环、炉管是竖管束、塔板是筛板、树脂是圆珠、搅拌是叶轮、
  衬里是砌砖），一眼能看出「这是哪种零件 + 哪种金属」。

这么做的理由：以前「钛块」同时能当炉管、塔板、衬里和耐压筒，槽里放的是原材料；
现在槽里放的是零件，`钛块` 只表示一坨钛，`钛炉管` / `钛塔板` / `钛衬里` 是三件不同的东西。
等级判定、时长能耗、并行加成全部不变——变的只是槽里那个方块的身份。

> **元件只能在装配线上做**（`ASSEMBLY_LINE.md` §4.2）：八族八个池，8 块合金 + 两路工艺液体 → 16 件，
> 比合成格省一半料。同一种合金块能做六种元件，所以「做哪一件」由选哪个池 + 灌哪种液体决定。
>
> **控制器也只有装配线能做**：片 1 本档机壳 ×8 → 片 2 本档板 ×4 → 片 3 精密构件
> → 片 4 本族的工艺内件 → [大型两族的第 5 片第二件内件] → [改良起的末片电路]，
> 同时吃焊料 1440–4320 mB + 工业油 1000–3000 mB，高级起加氮气。
> 片数就是工序段数：基础 4 片、其余 5 片、大型两族 6 片——线造多长决定能造多高的机器。
> 合成格里已经没有控制器了。
> 四条反应器线 × 四档 + 反应釜六档，共 22 条线配方。
>
> **催化床（`catalyst_bed`）没有槽位，但有用途**：反应器的固定床槽（R）认的是
> `sinkjourney:catalyst`，所以石脑油加氢精制用镍转化催化剂（Al2O3 载镍本来就是温和加氢的常用催化剂）；
> 硅铝 / 分子筛 / 铂铼三块催化床现在当大型反应器控制器的第 4 片（工艺内件）用，
> 等加氢裂化那台机组落地再给它们开槽。

## 2. 通用塔器 `sinkjourney:column_reactor`

3×3×8，同样四档（并行 1 / 2 / 3 / 4），入两个池：`reactor_gas_liquid`（SO₃ 吸收、硝酸吸收、HCl 吸收）
与 `reactor_reactive_distillation`（三氯硅烷歧化）。塔板复用 `sinkjourney:tray`（钢 → 不锈钢 →
因科镍 → 钛），树脂槽两级（凝胶 / 大孔）。

```
y7  XEX      F = 气体输入（北，塔底进气）   O = 液体输出（南，塔底釜液）
    XXX      A = 液体输入（北，塔顶回流/吸收剂）  K = 气体输出（南，尾气）
    XHX      T = 塔板槽（北）        R = 树脂槽（北）
y6  XAX      E = 能量输入（北）      H = 热量仓（南，可选）
    X X      C = 控制器（北墙底层）
    XKX
y5  XRX
    X X
    XXX
y4  XXX
    X X
    XXX
y3  XTX
    X X
    XXX
y2  XXX
    X X
    XXX
y1  XFX
    X X
    XOX
y0  XCX
    XXX
    XXX
```

---

## 3. 四档阶梯（标准 + 大型）

两族反应器都分四档，档名跟仓、跟 IU 机器等级、跟六档釜完全一致：
**基础 → 改良 → 高级 → 完美**。每档两台：标准机型（3×3×6 / 3×3×8）与大型机型（5×5×7~10 / 5×5×9~12），
大型是标准的放大升级版。同一套规则：**换壳、换仓、换并行，三个一起抬**，
大型机型中间再多垫机壳层当材料成本。它们入同样的池、跑同样的配方，
所以以后加新工艺只加配方，要放大就换机型和档位。

| 档 | 反应器 | 塔器 | 仓 | 反应器并行 / 塔器并行 |
| --- | --- | --- | --- | --- |
| 基础 | `large_reactor_basic` 5×5×7 不锈钢壳 | `large_column_basic` 5×5×9 不锈钢壳 | 基础仓 + 强化能量仓 | 6 / 2 |
| 改良 | `large_reactor_improved` 5×5×8 因科镍壳 | `large_column_improved` 5×5×10 因科镍壳 | 改良仓 + 大型能量仓 | 8 / 3 |
| 高级 | `large_reactor_advanced` 5×5×9 钛壳 | `large_column_advanced` 5×5×11 钛壳 | 高级仓 + 巨型能量仓 | 10 / 4 |
| 完美 | `large_reactor_perfect` 5×5×10 钴铬壳 | `large_column_perfect` 5×5×12 钴铬壳 | 完美仓 + 超级能量仓 | 12 / 6 |

端口数按"大型"这一级定死，四档一致，放别的档的仓组不起来（和六档釜一个规矩）：

| | 标准机型 | 大型机型（四档同） |
| --- | --- | --- |
| 反应器 | 3×3×6，2 流体进 / 2 流体出 / 1 物品对 | 5×5×7~10，**4 流体进 / 5 流体出 / 1 物品对**，2 能量仓，热源内件槽 + 热量出口 |
| 塔器 | 3×3×8，2 进 / 2 出，1 塔板槽 | 5×5×9~12，**5 进 / 4 出，2 塔板槽（上下两段）** |

大型反应器（C 控制器在地板北侧，内件三槽规则不变；中间垫层数随档 +0/+1/+2/+3）：

```
y6  XXXXX（封顶）
y5  XXEXX …  H   W  …  XXEXX
y4  XGOGX …  M   N  …  XXSXX
    ┄┄┄ 垫层（0~3 层，随档） ┄┄┄
y3  XXPXX …  XXTXX
y2  XXRXX
y1  XFIFX …  J   K  …  XXAXX
y0  XXCXX（地板 + 控制器）

F/J/K = 流体输入（本档流体仓）  I = 物品输入（本档总线）
G/M/N/S = 流体输出（本档仓）    O = 物品输出（本档总线）
R = 催化剂槽   P = 耐压容器槽   T = 炉管槽
A = 气压输入   E = 能量（本档仓，两路）
H = 热源内件槽  W = 热量输出（可留机壳）
```

大型塔器（塔顶能量 + 热量出口，往下依次是回流液/侧线、树脂槽、两段塔板、塔底进料与三路出料）：

```
y8  XXEXX …  XXWXX      E = 能量（本档仓）      W = 热源内件槽
y7  XXAXX …  XXQXX      A = 液体输入（塔顶回流） Q = 侧线出料
y6  XXRXX               R = 树脂槽
y5  XXXXX（垫层，随档 0~2 层）
y4  XXTXX               T = 上段塔板
y3  XXXXX（垫层）
y2  XXTXX               T = 下段塔板
y1  XFFXX …  J   K  …  XOOOX   F = 气体两路进，J/K = 液体两路进，O = 塔底三路出
y0  XXCXX（地板 + 控制器）
```

大型塔器：气体两路（北墙）、液体三路（西/东墙 + 塔顶回流），塔底三路出料（釜液、循环液、侧线）、
塔顶尾气一路；两个塔板槽分别在中间两段，树脂槽在其上，能量与热量出口在塔顶。

> 大型塔器的两个塔板槽放同一等级，避免等级要求在两个槽之间判定歧义。

**为什么要"端口冗余"而不是"再来一条产线"**：裂解一台机器出五股馏分，标准机型只有两个流体出口，
玩家得在外面搭分流器；大型机型五股各占一口，管线一眼能看懂。同样地，大型塔器的两段塔板让
"吸收 + 精馏"在同一壳体内接起来，而不是两台塔串着摆。

## 4. 配方与门槛（19 条）

| 配方 | 池 | 内件门槛 | 气压 | tick / FE |
| --- | --- | --- | --- | --- |
| 蒸汽重整 `CH₄+H₂O→CO+3H₂` | gas_solid | 镍催化剂 | 3 bar | 200 / 320 |
| 变换 `CO+H₂O→CO₂+H₂` | gas_solid | 铁铬催化剂 | — | 120 / 160 |
| SO₂ 氧化 `2SO₂+O₂→2SO₃` | gas_solid | 钒催化剂 | — | 150 / 256 |
| 氨氧化 `4NH₃+5O₂→4NO+6H₂O` | gas_solid | 铂铑网 | — | 120 / 224 |
| 石脑油加氢精制（甜油） | gas_solid | 镍转化催化剂 | 2 bar | 300 / 200 |
| 石脑油加氢精制（酸油） | gas_solid | 镍转化催化剂 | 2 bar | 360 / 200 |
| 氯化 `Si+3HCl→SiHCl₃+H₂` | fluidized | 硅粉物品 | 3 bar | 120 / 192 |
| 冷氢化 `Si+2H₂+3SiCl₄→4SiHCl₃` | fluidized | 硅粉物品 | 20 bar | 240 / 320 |
| 甲醇（CO） | high_pressure | 铜锌 + 多层包扎 | 20 bar | 160 / 256 |
| 甲醇（CO₂） | high_pressure | 铜锌 + 多层包扎 | 20 bar | 180 / 224 |
| 氨合成 `N₂+3H₂→2NH₃` | high_pressure | 铁系 + 绕带式 | 20 bar | 200 / 320 |
| 裂解 · 钢炉管 | cracking | 钢 | 2 bar | 400 / 480 |
| 裂解 · 钼钢炉管 | cracking | 钼钢 | 2 bar | 400 / 480 |
| 裂解 · 因科镍炉管 | cracking | 因科镍 | 2 bar | 400 / 480 |
| 裂解 · 钛炉管 | cracking | 钛 | 2 bar | 400 / 480 |
| SO₃ 吸收 | gas_liquid | 不锈钢塔板 | — | 120 / 160 |
| 硝酸吸收 `3NO₂+H₂O→2HNO₃+NO` | gas_liquid | 钢塔板 | — | 140 / 160 |
| HCl 吸收 | gas_liquid | 钢塔板 | — | 100 / 96 |
| 歧化 `4SiHCl₃→SiH₄+3SiCl₄` | reactive_distillation | 凝胶树脂 | — | 300 / 256 |

裂解四条共用同一配方表（`CRACK`），炉管等级决定乙烯/丙烯/丁烯/裂解汽油/甲烷的分配与结焦概率：
钢 1920 → 钼钢 2240 → 因科镍 2560 → 钛 2880（乙烯 mB），石油焦概率 0.50 → 0.05。

**压力上限 20 bar（2 MPa）**：气动工艺压缩机的顶格。甲醇 5~10 MPa、氨合成 15~30 MPa、
冷氢化 3 MPa 都超出，高压段用耐压容器等级表达（锻钢 → 多层包扎 → 绕带式），气压只当
"压缩段实际可达压力"。这是抽象取舍，写进 JEI，不假装能到 30 MPa。

**温度门槛没启用**：`H` 位留着，配方里没有 `mekanism:temperature` 要求。原因是本包没有热输入来源，
热源（热力锅炉 / 裂变堆余热）在中期的可达性没验证。

---

## 5. 迁移

| 反应 | 原来 | 现在 |
| --- | --- | --- |
| 石脑油加氢精制（甜 / 酸） | `sinkjourney:naphtha_hydrotreater`（3×3×4 专机） | `reactor_gas_solid` 池 + 镍转化催化剂 + 2 bar |
| 蒸汽裂解（四级炉管） | `sinkjourney:steam_cracker`（3×3×6 专机） | `reactor_cracking` 池 + 炉管槽 |
| 氯化、歧化、重整、变换、甲醇 ×2、SO₂ 氧化、SO₃ 吸收 | 六档釜 | 反应器 / 塔器（上表） |
| 氨合成、硝酸吸收、氨氧化 | IU 气体混合器 → 釜池 | 高压池 / 塔器池 |
| 氯回收、IU 迁入的聚合/固化/浸出/硝化（82 条） | 六档釜 | **不动** |

两台石油专机已经从注册表与配方里移除：`server_scripts/oil/g1_recipes.js` 删除、
`startup_scripts/oil/g1_machines.js` 只留等级体系。**旧的 `mmcr:naphtha_hydrotreater_controller` 与
`mmcr:steam_cracker_controller` 不再存在**，存档里已摆的两台装置要拆掉，改摆通用反应器；
电力时代任务线的两格已经改指通用反应器与钼钢炉管。

---

## 6. 还没验的三项（进游戏实测）

1. **多池 + 选池**：一台机器入四个池时，控制器界面的池选择是否列出全部、切过去后 JEI 是否只出该池。
   实测不符就把反应器按池拆成薄机器，配方要求照旧。
2. **温度门槛**：已改成热源内件（不接 Mekanism 热），进游戏验一遍——炉膛放保温层时
   蒸汽重整应报 `LEVEL_INSUFFICIENT` 且点名陶瓷发热体，换陶瓷后开始跑；细节见
   `TEMPERATURE_TIERS.md` §5 与 §8 的验收项。
3. **槽位判定**：三个内件槽同时存在时，配方只认自己那一类的等级块（例如裂解配方只匹配炉管槽），
   换错槽的方块应被判为不匹配。

---

## 7. 验收

1. JEI 搜「通用反应器」，控制器说明里能看到四个池与三槽内件的用法。
2. 摆一台：因科镍壳 3×3×6；R 镍转化催化剂、P 锻钢耐压筒、T 钢炉管 → 组成后选 `reactor_gas_solid`，
   蒸汽重整可跑（气压 ≥ 3 bar）。
3. 切到 `reactor_cracking`：T 放钢炉管跑钢炉管那条（乙烯 1920 + 石油焦），换钛炉管后乙烯 2880、焦炭概率降。
4. 切到 `reactor_high_pressure`：R 换熔铁合成催化剂、P 换绕带式耐压筒 → 氨合成可跑；甲醇因缺多层包扎耐压筒应阻塞。
5. 塔器：SO₃ 吸收与歧化分别在自己的池里可跑；换错塔板元件（例如钢塔板做 SO₃ 吸收）应阻塞。
6. 六档釜：聚合要 5 bar + 涡轮搅拌器，加氢要 10 bar，混酸硝化要涡轮搅拌器 + 不锈钢衬里（见 `CHEMICAL_REACTOR.md`）。
7. JEI 页签：反应釜六个（聚合与固化 / 浸出与腐蚀 / 气体合成 / 液相反应 / 固相合成 / 氯循环）、
   通用反应器四个、塔器两个，一共十二个池页签；同一台机器的控制器会作为多个页签的催化剂图标出现。
8. 老存档：已摆的两台石油专机拆掉改建通用反应器；六档釜结构变了（南墙三块），补齐后重启。
9. 大型机型分级：摆 `large_reactor_basic`（5×5×7，不锈钢壳 + 基础仓），三槽放镍转化催化剂 / 锻钢耐压筒 / 钢炉管，
   切到管式裂解池后五股产物各走一口；放蒸汽档的仓应组不起来。换 `large_reactor_perfect`（钴铬档）
   后并行上限从 8 抬到 12。
10. 日志：`[化工] 通用反应器已注册：反应器 4 池 / 塔器 2 池，标准与大型各一台`、
   `[化工] 通用反应器就绪：反应器 15 条（固定床 6 / 流化床 2 / 高压 3 / 管式裂解 4）、塔器 4 条`。

---

## 8. 报错速查（都踩过）

| 日志 | 原因 | 处理 |
| --- | --- | --- |
| `InternalError: TypeError: redeclaration of var structure`（每台机器一条） | 结构函数体里用了 `const`/`let`。Rhino 把函数体里的声明提到外层作用域，函数第二次被调用就是「重复声明」，于是六档一台都注册不上 | 结构函数里的局部变量一律 `var`，派发循环也用带下标的 `var` 循环。反应釜与通用反应器都已按这个改过 |
| `Dynamic structure already registered: <id>` | 同一次游戏会话里第二次注册同一个结构（改了形状后热重载） | 结构只认第一次注册；改了形状要**重启**。脚本里每台单独 try，所以只留一条警告，不影响其它机器 |
| `Failed to read ingredient from mmcr:<id>: Item with ID ... does not exist!` | JEI 说明脚本引用了不存在的控制器（档位改名、机器没注册上）。这个异常会**中断整个 addInformation 回调**，后面所有说明页一起消失 | 说明页按 id 表格化，每个 id 单独 try/catch；改档位时只改表格 |
| JEI 里搜不到「通用反应器」的配方页 | ①结构没注册成功（看上面第一条）；②该池一条配方都没有 | 先看日志里有没有 `[化工] 通用反应器就绪：反应器 15 条`，再确认控制器能组起来 |

### JEI 是怎么分页的

MMCR 在 JEI 里给**每个配方池**建一个独立分类（`JeiMachineRecipeTypes.forPool`），分类标题就是
`recipe_pool.<命名空间>.<池名>` 这个 lang key——所以我们补的那些 `recipe_pool.sinkjourney.*` 直接变成
JEI 页签名字：

| 页签 | 来自 |
| --- | --- |
| 通用反应器 · 气固固定床 / 流化床 / 高压合成 / 管式裂解 | `reactor_gas_solid` / `reactor_fluidized` / `reactor_high_pressure` / `reactor_cracking` |
| 塔器 · 气液吸收 / 反应精馏 | `reactor_gas_liquid` / `reactor_reactive_distillation` |
| 反应釜 · 聚合与固化 / 浸出与腐蚀 / 气体合成 / 液相反应 / 固相合成 / 氯循环 / 稀土湿法 | `chemical_reactor_<类别>` 七个池 |

三个要点：

1. 页签按池，不按机器。一台机器挂四个池，就是四个页签，页签里 catalyst 图标是这台机器的控制器。
2. 池子必须有机器认领，否则配方被跳过，日志里会出现
   `Skipping JEI recipe <配方> for unknown recipe pool <池>`。
3. 另有**结构预览**分类（`jei.mmcr.multiblock_structure`），列出每台机器的分层蓝图。
   它读的是结构注册：结构注册失败时机器还在、配方页签也在，但结构预览页里是空的——
   「机器做出来了、JEI 里却找不到它的结构」就是这个原因。

### 写新机器/新池时的三条规矩

1. 结构脚本里的局部变量用 `var`，别在会被调用多次的函数里写 `const`。
2. 每个结构各自 try/catch，一台失败不影响其它台。
3. JEI 说明按 id 名册挂，别在循环里解构 `const`。
