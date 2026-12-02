# 化学反应釜（六档：两个早期时代 + IU 四档机器）

> 版本基线：MC 1.21.1 / NeoForge / MMCR 0.1.7 / IU 3.4.0.11 / KubeJS 2101.7.2 / Sink Journey Core 0.1.0
> 机器注册：`startup_scripts/industrial/chemical_reactor.js`（改完**完全重启**）
> 结构与配方：`server_scripts/industrial/chemical_reactor.js`（`/reload` 生效）
> IU 反应釜迁移：`server_scripts/industrial/iu_chem_migration.js` + `kubejs/sjcore/iu_chem.json`（整池封禁）
> 分级仓：`docs/PORT_TIERS.md`、`Sink-Journey-Core` 的 `SinkPorts`
> 仓配方：`server_scripts/ports/era_hatches.js`

---

## 1. 六档是怎么排出来的

化学侧的升级在别的模组里只有「再做一台」：核科技 化学反应釜是单方块，没有升级槽、
没有并联，产能只能靠堆数量。这里给的是另一条曲线——**同一套配方，换更大的釜就是更大批量**。

阶梯先走两个早期时代（机动 → 蒸汽），之后接**IU 自己的四档机器等级**
（`basemachine` → `basemachine1/adv` → `basemachine2/imp` → `basemachine3/per`，
中文顺序 基础 → 改良 → 高级 → 完美）。IU 的机器本来就按这四档出，电力时代的化学段直接用这四档当家。

| # | 档位 | 中文 | 结构 | 物品 / 流体仓（槽 / mB） | 能量仓（FE/t 上限） | 并行 |
| ---: | --- | --- | --- | --- | --- | ---: |
| 1 | `chemical_reactor_kinetic` | 化学反应釜（机动） | 3×3×4 本档机壳（黄铜） | 机动（9 / 16,000） | 小型（1,000） | 1 |
| 2 | `chemical_reactor_steam` | 化学反应釜（蒸汽） | 3×3×4 本档机壳（锅炉钢） | 蒸汽（12 / 32,000） | 普通（2,000） | 2 |
| 3 | `chemical_reactor_basic` | 化学反应釜（IU 基础） | 3×3×5 本档机壳（不锈钢） | 基础（12 / 32,000） | 强化（4,000） | 2 |
| 4 | `chemical_reactor_improved` | 化学反应釜（IU 改良） | 3×3×5 本档机壳（因科镍） | 改良（16 / 64,000） | 大型（8,000） | 4 |
| 5 | `chemical_reactor_advanced` | 化学反应釜（IU 高级） | 3×3×6 本档机壳（钛） | 高级（32 / 128,000） | 巨型（64,000） | 6 |
| 6 | `chemical_reactor_perfect` | 化学反应釜（IU 完美） | 3×3×7 本档机壳（钴铬） | 完美（32 / 256,000） | 超级（256,000） | 8 |

> **仓是锁死的**：结构里端口位的符号直接写成方块 id（`mmcr:item_input_bus_steam` 这种），
> 放别的档的仓（原版普通仓、别的时代、别的 IU 档）**组不起来**，控制器会报结构不匹配。
>
> 机动 / 蒸汽两档是原本那套时代仓；后四档是照 IU 机器等级另注册的一套（`SinkPorts.GRADES`），
> 容量接在蒸汽之后继续往上：32k → 64k → 128k → 256k。
>
> 原始档（铜壳矮罐）已按设计取舍删掉：那一段没有真实的气液反应可用，
> 摆一台只能靠 FE 才转的釜没有意义，化学从机动时代开始。

### 并行与仓容量（这套分级的实际意义）

六台共用同一组配方池（按工艺类别分七个页签，见 §3），差别全在并行与仓。氯回收一次吃 3000 mB
四氯化硅 + 3000 mB 氢：

| 档位 | 并行 | 单轮四氯化硅 | 该档仓容量 |
| --- | ---: | ---: | ---: |
| 机动 | 1 | 3,000 mB | 16,000 |
| 蒸汽 | 2 | 6,000 mB | 32,000 |
| IU 基础 | 2 | 6,000 mB | 32,000 |
| IU 改良 | 4 | 12,000 mB | 64,000 |
| IU 高级 | 6 | 18,000 mB | 128,000 |
| IU 完美 | 8 | 24,000 mB | 256,000 |

所以「升级釜」不是纯数值：并行开到 8 就一定要完美仓，仓的档位把机器的档位卡死了。

---

## 2. 结构

六台都是「控制器在下、进料在中、出料在上、能量封顶」。下图是四层那两档（机动 / 蒸汽）
的剖面，y 从地面往上数；更高的档在 y1 与 y2 之间多垫机壳层，出料层与能量层随之抬高：

```
y0  XCX      C = 控制器（北墙中层）
    XXX
    XXX
y1  XFX      F/J = 本档流体输入仓（北墙、东墙）
    IXJ      I   = 本档物品输入总线（西墙）
    XAX      A   = 气压输入接口（南墙，加压液相反应用）
y2  XGX      G/K = 本档流体输出仓（北墙、东墙）
    OXK      O   = 本档物品输出总线（西墙）
    XRX      R   = 搅拌槽（南墙，桨式 / 涡轮 / 螺带）
y3  XEX      E   = 本档能量输入仓
    XXX
    XLX      L   = 衬里槽（南墙，搪玻璃 / 不锈钢 / 钛）
```

蒸汽之后依次在进料层与出料层之间多垫 **0 / 1 / 1 / 2 / 3** 层机壳（对应 IU 基础到完美），
体积就是它们的材料成本。控制器朝南时，进料面在北墙与东西两侧，出料在上一层，管路不用绕。
所以六档实际高度是 **4 / 4 / 5 / 5 / 6 / 7**，剖开都是 3×3。

> 物品输出总线（O）是迁入 IU 固体反应釜那批配方之后加的：固体反应釜、三重固态反应釜、
> 液体固化反应釜都会出物品，没有这个口就没法出料。
>
> **轴向坑（v3 已修）**：MMCR 的 `pattern(...)` 一次是一面**竖直切面**——每行是 Y
> （自下而上），调用顺序沿 Z 推进。之前把 3×3 的一整层塞进一次 `pattern`，
> 等于把釜按层「叠到 Z 轴上」，摆出来的釜是横躺的 3 高 × 4~7 长。
> 现在 `server_scripts/industrial/chemical_reactor.js` 里按 `levels[y][z]`（y 从上往下）
> 写形状，由 `registerGrade` 转成三面切面再 `pattern`。改了形状必须**重启**游戏。
>
> 机壳 X 是 `sinkjourneycore:reactor_casing_<档>`（六档各一种，手画的 Athena 连通纹理；
> 配色照原模组：机动 = Create 黄铜壳，蒸汽 = IU 蒸汽机器的暖黄褐，IU 四档 = IU 机器外壳的
> 钢体 + 等级色灰/蓝/金/紫），
> 控制器与仓的 appearance 都指到同一个方块：成型后整台釜是一张连续钢板，拆开散着的仓
> 还是自己的原版外观。别档的壳结构不认。
>
> 南墙三个口（A / R / L）是釜的机制层加的：A 放 `mmcr:pneumaticcraft_air_input_interface`，
> R 与 L 放元件方块（R：桨式 → 涡轮 → 螺带搅拌器；L：搪玻璃 → 不锈钢 → 钛衬里）。
> 没这三个方块组不起来；已摆好的釜要往南墙补上，然后**重启**一次让新形状注册。

---

## 3. 配方：液相釜式 + IU 迁入的 82 条 + 稀土湿法 25 条

釜的配方按**工艺类别**拆成七个池，JEI 一池一个页签（控制器里也按池选）：

| 池 | 页签名 | 条数 | 内容 |
| --- | --- | ---: | --- |
| `chemical_reactor_polymer` | 反应釜 · 聚合与固化 | 11 | 乙烯/丙烯/丁二烯/丙烯腈/乙炔聚合、液体加氧固化 |
| `chemical_reactor_leach` | 反应釜 · 浸出与腐蚀 | 22 | 固液酸解、硫与钠的水解、固体浸渍腐蚀（硫酸铜、玻纤、沥青） |
| `chemical_reactor_gas` | 反应釜 · 气体合成 | 30 | 工业油调配、汽油/柴油添加剂、卤化氢、硝酸酯 |
| `chemical_reactor_liquid` | 反应釜 · 液相反应 | 15 | 苯系、苯胺氯化、肼与偏二甲肼、甲乙酮类 |
| `chemical_reactor_solid` | 反应釜 · 固相合成 | 4 | 固体反应釜、三重固态合成（白磷、石墨烯、铀处理） |
| `chemical_reactor_recycle` | 反应釜 · 氯循环 | 1 | 氯回收（四氯化硅 + 氢） |
| `chemical_reactor_hydromet` | 反应釜 · 稀土湿法 | 25 | 稀土浮选、碱分解、优溶分铈、P204/P507 萃取、草酸沉淀、氟化、钙热还原（`RARE_EARTH_LINE.md`） |

七个池由六档釜同时认领，所以每一档的控制器在 JEI 里都能看到这七个页签；换档只换并行与仓，不动分页。

气固催化、流化床、高压合成、气液吸收、反应精馏这五类已经搬到通用反应器上
（`startup_scripts/industrial/reactors_v2.js` + `server_scripts/industrial/reactors_v2.js`）：

| 反应 | 现实装置 | 现在的机器 | 门槛 |
| --- | --- | --- | --- |
| 氯化 `Si+3HCl` | 沸腾氯化炉 | 通用反应器 · 流化床 | 3 bar + 硅粉 |
| 冷氢化 `Si+2H₂+3SiCl₄` | 冷氢化炉 | 通用反应器 · 流化床 | 20 bar 上限 |
| 蒸汽重整 `CH₄+H₂O` | 一段转化炉 | 通用反应器 · 固定床 | 镍催化剂 + 3 bar |
| 变换 `CO+H₂O` | 绝热变换炉 | 通用反应器 · 固定床 | 铁铬催化剂 |
| SO₂ 氧化 | 四段转化器 | 通用反应器 · 固定床 | 钒催化剂（催化剂槽放钒块） |
| 氨氧化 `4NH₃+5O₂` | 铂网氧化炉 | 通用反应器 · 固定床 | 铂铑网 |
| 甲醇合成 | 管壳等温塔 | 通用反应器 · 高压 | 铜锌 + 多层包扎 + 20 bar |
| 氨合成 `N₂+3H₂` | 哈伯-博施塔 | 通用反应器 · 高压 | 铁系 + 绕带式 + 20 bar |
| 歧化 `4SiHCl₃` | 催化精馏塔 | 塔器 · 反应精馏 | 离子交换树脂 |
| SO₃ 吸收 | 发烟硫酸吸收塔 | 塔器 · 气液吸收 | 不锈钢塔板 |
| 硝酸吸收 `3NO₂+H₂O` | 硝酸吸收塔 | 塔器 · 气液吸收 | 钢塔板 |
| HCl 吸收 | 盐酸吸收塔 | 塔器 · 气液吸收 | 钢塔板 |
| 石脑油加氢精制 | 固定床加氢精制 | 通用反应器 · 固定床 | 硅铝催化剂床 + 2 bar |
| 石脑油蒸汽裂解 | 蒸汽裂解炉（外热列管） | 通用反应器 · 管式裂解 | 炉管槽 + 2 bar |

留在釜里、单独成一页的那一条，料耗与门槛没有变：

| 反应 | 机器动作 | 现实 | tick_time | FE/t |
| --- | --- | --- | ---: | ---: |
| 氯回收 | 四氯化硅 3000 + 氢 3000 → 三氯硅烷 3000 + 盐酸 3000 | SiCl₄ + H₂ → SiHCl₃ + HCl，催化加氢 500~600 ℃ | 300 | 256 |

另有一整套**铂族湿法精炼**（16 条，见 `PGM_LINE.md`）：镍精矿加压氧浸 → 王水溶解 →
赶硝 → 氯化铵沉铂 → 煅烧；母液通氯沉钯 → 肼还原；铱锇渣氧化蒸馏 → 氯压浸出 → 铵盐 →
氢还原。它把釜的三种机制全用上了：

| 段 | 气压 | 搅拌 | 衬里 |
| --- | ---: | --- | --- |
| 镍精矿加压氧浸 | 5 bar | 桨式 | 钛（热硫酸 + 氯离子） |
| 硫酸镍氢还原 | 10 bar | 涡轮 | 不锈钢 |
| 王水配制 / 溶解 / 赶硝 | — | 桨式 | 搪玻璃（王水不咬玻璃） |
| 氯铂酸铵煅烧 | — | — | 搪玻璃（石英/陶瓷炉衬） |
| 氯化铵沉铂 / 沉铱 | — | 桨式 | 钛（热的浓氯化物溶液） |
| 氯气氧化沉钯 / 氯压浸铱 | 10 bar（后者） | 桨式 / 涡轮 | 钛 |
| 氧化蒸馏锇 / 吸收 / 沉锇 | — | 桨式 | 搪玻璃（玻璃蒸馏器） |
| 氢还原锇 / 铱 | — | — | 不锈钢 |

流体全部用本包已经统一的 id：`industrialupgrade:iufluid*`（见 `ONEENOUGH_POLISH.md`）、
`kubejs:trichlorosilane` / `silane` / `silicon_tetrachloride`（晶圆线）、
`qmd:hydrochloric_acid`（硅烷线一直用的盐酸）。

### 釜的三个机制：加压 / 搅拌 / 衬里

档位只决定并行与仓容量，釜自身还有三条机制，都挂在南墙的三个口上：

| 机制 | 槽位 | 等级 | 现实含义 |
| --- | --- | --- | --- |
| 加压 | A 气压接口 | 配方写 `pneumaticcraft:air` + `min_pressure` | 液相加压反应：浆液聚合 0.5~1 MPa、加氢 1~3 MPa |
| 搅拌 | R 搅拌槽 | 桨式搅拌器 → 涡轮搅拌器 → 螺带搅拌器（`kubejs:agitator_*`） | 传质：高黏聚合要涡轮，稀相浸出桨式够用，螺带留给膏状体系 |
| 衬里 | L 衬里槽 | 搪玻璃 / 不锈钢 / 钛衬里（`kubejs:lining_*`） | 耐蚀：稀硫酸与王水用搪玻璃，高压加氢与聚合用不锈钢，氯气、氯压与热的浓氯化物溶液用钛 |

哪些反应被门槛挡住（料耗不变，只加条件）：

| 反应 | 气压 | 搅拌 | 衬里 |
| --- | ---: | --- | --- |
| 聚乙烯 / 聚丙烯 / 聚丁二烯 / 聚丙烯腈 | 5 bar | 涡轮 | 不锈钢 |
| 乙烯加氢、丁二烯加氢、醛加氢、苯加氢 | 10 bar | — | 不锈钢 |
| 氯回收（四氯化硅 + 氢） | 10 bar | — | — |
| TNT 混酸硝化 | — | 涡轮 | 不锈钢 |
| 铜 + 稀硫酸 → 硫酸铜 | — | 桨式 | 搪玻璃 |
| 苯 + 氯化铁 → 氯苯 | — | — | 钛 |
| 苯胺氯化 → 三氯苯胺 | — | — | 钛 |
| 萤石 + 硫酸 → 氟化氢 | — | — | 不锈钢（妥协） |

氟化氢那一步要说清：现实里萤石加浓硫酸在蒙乃尔合金或铅衬转炉里做，搪玻璃会被 HF 吃掉，
钛遇 HF 是剧烈反应（放氢、点得着），三种衬里没有一种真耐它。配方挂不锈钢只是「三种里最
不坏的那个」，别指望它是正确材料。反过来说，两种错得更狠的组合——搪玻璃釜做 HF、钛釜做 HF——
在现实里是要炸的，包里靠错配门槛把它们挡在配方门槛外。

搅拌等级还带时长/能耗/并行加成（桨式 ×1.00 → 涡轮 ×0.85 / 并行 +2 → 螺带 ×0.72 / +4），
衬里只做门槛不改动力学——换壁厚不会让反应变快。

搅拌器与衬里都是**专用元件方块**（`startup_scripts/industrial/reactor_parts.js` 注册，
贴图 `tools/gen_reactor_parts.py` 生成）。槽里放的是零件，不是原材料：`钛块` 只表示一坨钛，
`钛衬里` 才是能挂在釜壁上的东西。制造只在装配线上做（`ASSEMBLY_LINE.md` §4.2）：
8 块合金 + 两路工艺液体 → 16 件；合成格里只剩「元件拆回合金块」的回收边。
反应器的催化剂 / 耐压容器 / 炉管 / 塔板 / 催化床 / 树脂走同一套，见 `REACTOR_TYPES_PLAN.md` §1.1。

### 高中温 / 高压 / 催化剂：谁管哪一段

釜管的是「液相 + 加压 + 机械搅拌」这一段，气压、搅拌、衬里都写进了配方门槛（见上）。
更高温的气固催化、流化床、15 MPa 级的合成与气液逆流吸收归通用反应器：
催化剂与内件走 `sinkjourney:catalyst` / `pressure_vessel` / `resin` / `tray` 等级槽。

**温度门槛已启用，两台装置都走同一套**：釜顶（`H`）与反应器的热量仓位是**热源内件槽**，
槽里的热源决定这台设备能到多少度（保温层 0 ℃ → 陶瓷 1500 → 石墨 2000 → 钼 3000 → 钨 4000 →
等离子 6000）。釜上的工艺多半是液相反应，300 ℃ 以下放保温层就够；氯回收那类 500–600 ℃ 的
催化加氢才要求陶瓷发热体。配方写 `heat(℃)`，判定由 MMCR 的等级槽做，不够热时控制器报
「等级不足」并点名所需内件。设计说明见 `TEMPERATURE_TIERS.md` §5。

## 4. 核电工艺（NuclearCraft）的热室处理槽怎么处理

**结论：那台槽只做核燃料循环，化工反应全部搬到本包的六档釜上。** 理由是现实里这两件事
根本不是一个设备类别：

| | 核电工艺那台「热室处理槽」 | 本包的化学反应釜 |
| --- | --- | --- |
| 现实原型 | 后处理厂里的**溶解器 / 氟化反应器**：把燃料溶进硝酸或氟化挥发，容器要耐蚀、耐辐射，几乎不追求通量 | **釜式反应器（CSTR）**：带搅拌、夹套换热、可串联，工业上靠放大与并联提产 |
| 处理对象 | 铀/钚/锕系，强辐射、批式、小料量 | 硅烷、硫酸、甲醇，常压到中压、连续、大料量 |
| 升级方式 | 没有，单方块 | 六档，换壳与仓就是扩产 |
| 在本包的位置 | `深入原子`（核电）章节 | `电力时代` 起 |

#### 4.0.0 单方块怎么写进设定

设定上不解释成"缩水版反应器"，而是**另一类设备**：热室（hot cell）里那台密闭的批式处理槽。
玩家通过手套箱/遥控操作它，人不在旁边，所以它不需要主线釜那套可换的壳、仓与内件——**单方块是
这类设备的形态，不是没做完的机器**。三条自洽：

| 设定 | 在游戏里怎么表达 |
| --- | --- |
| 密闭、遥控、强辐射 | NC 配方自带 `radiation` 值；JEI 说明与描述写明"强辐射"，不讲"通量" |
| 批式、小料量 | 配方 `timeModifier` 拉长、单批产出小；没有并行槽、没有升级槽 |
| 提产靠多摆几台，不靠放大 | 机器只有一档，不存在"换壳扩产"；主线反应器才是换壳/换仓/提并行的那一类 |

命名也一起落定：本包 lang 把 NC 的 `Chemical Reactor` 改名为「**热室处理槽**」
（en: `Hot-Cell Processing Cell`），方块描述与 GUI 标题同步。**"两台反应器"的困惑本质是同名**，
这一条比删配方更早生效。

数值旋钮只有三个值得用：逐条配方的 `timeModifier` / `powerModifier` / `radiation`
（NC 配方 JSON 原生字段，要更慢就重挂该条配方）。全局 `processor_time_multiplier`
在 `config/nuclearcraftneohaul-common.toml`，会波及其它 NC 处理器，不建议为这一台机器去动。
时代顺序还可以再加一道：机器整机合成挂到 `深入原子` 之后（astages / 研究节点），
保证它出现时主线反应器已经在场。

具体改动：

- 硅线的**歧化**与**氯回收**两条已经从 `wafer_line.js` 里删掉（原来挂在
  `nuclearcraftneohaul:chemical_reactor_recipe` 上），只留在本包的釜里；
  核科技那台槽保留它自带的核燃料配方，另外挂一条说明（`jei.kubejs.nc_chem_reactor.info`）；
  方块名在本包里已改为「热室处理槽」（见 §4.0.0），不再和主线叫同一个名字。
- 副产品：硅线的化工段只剩一台机器类（MMCR 釜）。原来挂在 IU 蒸馏器与 IU 气体混合器上的
  两条备选（精馏、歧化）已经撤掉，JEI 里不会再有「同一反应两台机器、数值还不一样」的歧义。
- 想给核电补真实感，下一步可以给它加**辐射门槛**（NC 自己的辐射值已经写在配方里）
  与**硝酸/氟化氢**耗材（`iufluidnitricacid`、`iufluidfluorhyd` 都在包里），
  让后处理段变成真正的高门槛工序，而不是又一台万用釜。

#### 4.0.1 与主线重复的大化工：删 5 条（`server_scripts/bans/nc_chem_duplicates.js`）

OEF 把 NC 的化工流体并到 IU，所以同一反应在 NC 釜上产出的就是主线那份流体，
只是少了内件、气压与并行——这不是备选路线，是绕开阶梯的捷径。删的是输出全在主线量产清单里的几条：

| NC 配方 id（`nuclearcraftneohaul:chemical_reactor/…`） | 反应 | 主线替代 |
| --- | --- | --- |
| `carbon_monoxide_water_from_carbon_dioxide_hydrogen` | CO₂ + H₂ → CO + H₂O | 通用反应器 · 变换（正向）+ 蒸汽重整出 CO |
| `methanol_from_carbon_monoxide_hydrogen` | CO + H₂ → 甲醇 | 通用反应器 · 高压合成（20 bar / 铜锌 / 多层包扎） |
| `sulfur_trioxide_from_sulfur_dioxide_oxygen` | 2SO₂ + O₂ → 2SO₃ | 通用反应器 · 气固固定床（V₂O₅，420~450 ℃） |
| `sulfuric_acid_from_sulfur_trioxide_water` | SO₃ + H₂O → H₂SO₄ | 塔器 · 气液吸收 |
| `ethanol_sulfur_trioxide_from_ethene_sulfuric_acid` | 乙烯 + 硫酸 → 乙醇 + SO₃ | 同上两条；SO₃ 侧门必须一并关 |

**留下的**：`*_fluoride` / `lif` / `bef2` / 重水（燃料与熔盐溶剂）、CO / SO₂ / 乙炔的
冷—热—乏冷却剂循环、氟系与硼钡系材料链。这些是 NC 自己的工艺，与主线的量产权不冲突；
CO、SO₂、SO₃ 仍可由主线反应器产出来喂 NC 的冷却剂支路（同一份流体，OEF 已统一）。

### 4.1 IU（工业升级）的反应釜类机器：整池封禁 + 全量迁移

IU 自己有七台「反应釜」和一台蒸馏器在跑化学，本包把这些池子**整池清空**
（`kubejs/sjcore/iu_chem.json` 的 `op=clear`），配方一条不丢地搬到六档釜上
（`server_scripts/industrial/iu_chem_migration.js`）：

| IU 池子 | 中文名 | 池内 | 迁入 | 说明 |
| --- | --- | ---: | ---: | --- |
| `gas_combiner` | 气体混合器 | 37 | 30 | 跳过的 5 条见下；氨合成与硝酸吸收转去通用反应器 |
| `gas_chamber` | 气体混合室（原始时代） | 5 | 0 | 两条塑料捷径 + 两条与反应釜同式 + 一条蒸汽版硫酸 |
| `fluid_mixer` | 流体反应釜 | 16 | 15 | 氮/硫/苯系与燃料添加剂；氨氧化转去通用反应器 |
| `solid_fluid_mixer` | 固液反应釜（蒸汽版同池） | 7 | 7 | 浸出与酸解 |
| `polymerizer` | 高分子聚合器 | 6 | 6 | 乙烯/丙烯/丁二烯/丙烯腈/乙炔 |
| `solid_fluid_integrator` | 液体固化反应釜 | 5 | 5 | 液体加氧出固体（塑料粒、冷却混合物） |
| `solid_mixer` | 固体反应釜 | 1 | 1 | 氯化银 + 硝酸银 |
| `triple_solid_mixer` | 三重固态反应釜 | 3 | 3 | 三料固相合成（白磷、石墨烯等） |
| `fluid_integrator` | 流式腐蚀釜 | 16 | 15 | 固体浸渍腐蚀（硫酸铜、玻纤、沥青等） |
| `distiller` | 太阳能蒸馏器 | 0 | 0 | 池内本来没有配方：水→蒸馏水写死在机器里，不封禁也不迁移 |

**跳过哪几条**

1. 乙炔 + 氢 → 乙烯、丙烷 + 溴 → 二溴丙烷：石油线刻意删掉的塑料捷径（见 `OIL_LINE.md`）。
2. CO + 氢 → 甲醇、SO₂ + 氧 → SO₃、SO₃ + 水 → 硫酸：与通用反应器上的那几条同化学式，
   同一反应不摆两遍，产量交给并行。
3. 流式腐蚀釜里的二溴丙烷 + 锌 → 丙烯：与上面两条塑料捷径同源。
4. 气体混合室的 SO₃ + 蒸汽 → 硫酸：和反应釜的三氧化硫吸收是同一反应，只是吸收剂从水换成蒸汽。

**能耗口径**：IU 那几台都是 1 EU/t × 100 tick（三重固态 200 tick）。迁过来统一成
192 FE/t × 100 tick，固体反应釜 128 FE/t，三重固态 192 FE/t × 200 tick。料耗比例、
产物数量一个不动——迁移只换机器和门槛，不改化学。

**物品输出**：固体反应釜、三重固态、液体固化三条会出物品，所以六档结构的出料层西墙
加了物品输出总线（`mmcr:item_output_bus_<档位>`）。改完要**重启**一次结构才生效。

**机器本体也一起废止**：这十台已经不能合成、在 JEI 里隐藏
（`server_scripts/bans/iu_useless_chem_machines.js` / `client_scripts/bans/iu_useless_chem_machines_jei.js`），
只留 `primal_fluid_integrator`（原型流式腐蚀釜）——那是原始章的手工浸渍机，
「工业之始」整章的入口任务挂在它身上，禁掉会把主线断在还没法造釜的年代。

气体混合室（`gas_chamber`）是这轮补上的：它池子里还留着「乙炔 + 氢 → 乙烯」，
等于给石油线开了后门，封掉之后塑料只能走石脑油裂解。

**为什么不是留着 IU 那几台**：那几台是单方块、1 EU/t、无并行，和本包给化学定的
「换壳换仓换并行」的曲线不兼容；留着它们等于所有化工都能绕开釜，釜就白做了。

---

## 5. 控制器与仓

控制器只有装配线能做（片 1 壳 ×8 / 片 2 板 ×4 / 片 3 精密构件 / 片 4 衬里
——机动到改良用不锈钢、高级与完美用钛，搪玻璃是釜自己产的不能当启动件
/ [改良起加末片电路] + 焊料 720–4320 mB、工业油 640–3000 mB，高级起加氮气；
见 `ASSEMBLY_LINE.md` §4.1）。合成格里已经没有釜控制器了：

| 档位 | 机壳 | 板 |
| --- | --- | --- |
| 机动 | `sinkjourneycore:reactor_casing_kinetic` | `create:brass_sheet` |
| 蒸汽 | `sinkjourneycore:reactor_casing_steam` | `industrialupgrade:itemplates/iron_plate` |
| IU 基础 | `sinkjourneycore:reactor_casing_basic` | `c:plates/steel` |
| IU 改良 | `sinkjourneycore:reactor_casing_improved` | `industrialupgrade:itemplates/nickel_plate` |
| IU 高级 | `sinkjourneycore:reactor_casing_advanced` | `industrialupgrade:itemplates/titanium_plate` |
| IU 完美 | `sinkjourneycore:reactor_casing_perfect` | `c:plates/niobiumtitanium` |

机壳自己的配方在 `server_scripts/industrial/casings.js`（反应器与釜共用同一张六档表，
四张本档板压四块壳）；机壳方块由 Sink-Journey-Core 的 `SJReactorCasings` 注册，
贴图生成器是它仓库里的 `tools/gen_reactor_casing.py`。

仓本身不另画配方：沿用 `era_hatches.js` 的「普通仓 + 8 块本档板」形状，IU 四档那一半在
同一个脚本的 `GRADES` 表里（板：钢 → 镍 → 钛 → 铌钛）。

---

## 6. 加反应 / 加档

- **加一条反应**：在 `server_scripts/industrial/chemical_reactor.js` 里照现有的
  `event.custom({ type: 'mmcr:machine_recipe', ... })` 再来一段，`recipe_pool` 保持
  对应类别的池（`chemical_reactor_gas` / `_liquid` / `_leach` / `_polymer` / `_solid` / `_recycle`）。六台立刻都能跑，不需要动机器注册。
- **加一档**：四处同时改
  1. `startup_scripts/industrial/chemical_reactor.js` 的 `GRADES`（机器 + 并行 + 外观）；
     外加一档机壳：`SJReactorCasings.Tier`、`gen_reactor_casing.py` 的 `TIERS`、
     `casings.js` 的配方、lang 里的方块名，少一样这台机器就没壳摆；
  2. `server_scripts/industrial/chemical_reactor.js` 的 `GRADES`（机壳、仓后缀、能量仓、垫层数）；
  3. `client_scripts/industrial/chemical_reactor_info.js` 的 `GRADES`（JEI 说明）；
  4. 语言文件补 `machine.sinkjourney.*` 与 `block.mmcr.*_controller`。
- **加一个新档位的仓**：改 `Sink-Journey-Core` 的 `SinkPorts.GRADES` + `era_hatches.js` 的
  `GRADES` + core mod 的 8 个方块标签文件，重编 core mod 并重启。

---

## 7. 验证清单

进游戏后（core mod 已重编，第一次要**完全重启**）：

1. `F3+H` 打开高级提示框，确认控制器显示「化学反应釜控制器（机动）」而不是 `block.mmcr.…`。
2. 摆一台机动的（3×3×4，`reactor_casing_kinetic` + `mmcr:*_kinetic` 仓 + 小型能量仓）；
   放**原版**普通输入仓 → 应报结构不匹配。
3. 摆一台 IU 基础的（3×3×5，`reactor_casing_basic` + `mmcr:*_basic` 仓 + 强化能量仓），确认它不认蒸汽仓。
4. JEI 里反应釜应出现七个页签（聚合与固化 11 / 浸出与腐蚀 22 / 气体合成 30 / 液相反应 15 /
   固相合成 4 / 氯循环 1 / 稀土湿法 25），六个控制器都能打开，页签标题是中文池名；
   再搜核电工艺的化学反应釜，说明应只剩核燃料定位那一条。
5. 氯回收跑一轮：3000 mB 四氯化硅 + 3000 mB 氢进，3000 三氯硅烷 + 3000 盐酸出，300 tick；
   歧化已经搬到塔器，在 `REACTOR_TYPES_PLAN.md` 的验收清单里查。
6. 物品输出跑一轮：液体固化那条（250 mB 聚乙烯 + 100 氧 → 1 个聚乙烯固体），
   物品应出现在出料层西墙的 `mmcr:item_output_bus_<档位>` 里。
6b. 釜的机制：聚合那几条没接气压时应阻塞在那个要求上；把搅拌槽换成涡轮、接 5 bar 气压后能跑。
    TNT 硝化在不锈钢衬里 + 涡轮下可跑，换回搪玻璃应被挡。
7. `/sjcore iu reload`，日志里应看到 `clear gas_combiner / gas_chamber / fluid_mixer / solid_fluid_mixer /
   polymerizer / solid_fluid_integrator / solid_mixer / triple_solid_mixer / fluid_integrator`；
   再用 `/sjcore iu recipes gas_combiner`（或 `/kubejs_iu recipes gas_combiner`）确认池子是 0 条。
8. JEI 搜不到那十台废止机器（气体混合器、气体混合室、流体反应釜、固液反应釜、蒸汽固液反应釜、固体反应釜、
   三重固态反应釜、液体固化反应釜、高分子聚合器、流式腐蚀釜），`/give` 也还给得出来但合不出来；
   原型流式腐蚀釜应当还能正常合成、还有 8 条配方。
9. 日志里搜 `[SJCore] 分级仓已注册`，应为「8 个时代 + 4 个 IU 机器档 / 48 个方块」。

> **改结构必须重启**：MMCR 0.1.7 在同一次会话里不允许同一个结构 id 注册第二次，
> 热重载会抛 `Dynamic structure already registered: sinkjourney:chemical_reactor_*`。
> 脚本已经按「每台单独 try/catch」写，所以现在最多只会在日志里留一条警告，
> 不会再把后面几档一起中断；但新形状仍然要重启才生效。`/reload` 只刷新配方。
