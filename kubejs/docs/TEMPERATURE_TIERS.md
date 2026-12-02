# 温度档：对标格雷的电压机制

> 状态：**已实装（第一阶段）**。基线 MC 1.21.1 / NeoForge / MMCR 0.1.7 / IU 3.4.0.11 /
> KubeJS 2101.7.2 / Sink-Journey-Core。
>
> 相关文档：`IU_ALLOY_PLAN.md` §5（温度列与四档合金炉）、`REACTOR_TYPES_PLAN.md` §4（`H` 位）、
> `PERFECT_AGE.md` §2（L4 的落点）、`PRECISION_MACHINING.md`（刀槽等级）、`NUCLEAR_LINE.md`（涡轮叶片）。
>
> **一句话**：电管"多快、多少"，温度管"能不能"。这是两套正交的门槛，
> 格雷把它们捆在电压里，这里把它们拆开。
>
> **落地形态**（与初稿的差别见 §5）：温度档落在**热源内件**上——反应器 / 塔器 / 直拉炉的
> 炉膛槽里放一块热源，槽里的档位就是这台设备的上限；配方用摄氏度写需求，两边比大小。
> 代码面：`Sink-Journey-Core` 的 `heat/HeatTiers.java` 是唯一数值表，KJS 侧
> `startup_scripts/industrial/heat_sources.js`（方块 + 等级）、`server_scripts/industrial/heat_sources.js`
> （配方）、`kubejs/tools/lint_temperature.py`（一致性 + 分布体检）。


---

## 0 为什么拆成两套

格雷的电压机制做三件事：**（a）** 一台机器有固定层级，只能跑该层级及以下的配方；
**（b）** 配方写"需要几伏"；**（c）** 高出需求就可以超频，用更多电换更短时间。

本包的电力已经是 (a)(c) 的载体（IU 的四个档、MMCR 的能量仓），但电力回答不了
"这台设备能不能熔 3422 ℃ 的钨"——IG 的合金炉四档温度区间本来只是标签，
`Sink-Journey-Core` 的 `IuAlloyHeat` 才把它变成真门槛（1500 / 2000 / 3000 / 4000 ℃）。
温度这一套要做的是把同一个数字推广到**全包每一道热工序**：

| 问题 | 谁回答 |
| --- | --- |
| 这台机器跑多快、一批出几个、耗多少电 | 电力（EU/t、能量仓、超频模块、并行） |
| 这台机器能不能处理这种材料 | **温度档** |
| 想更快怎么办 | 电力：升压、并行、超频模块 |
| 想处理更狠的材料怎么办 | **温度：升档，换内件，换设备** |

好处很实在：L3 之后玩家不缺电，缺的是"设备能力"。水星的钨钼钽铌、L4 的硼化铪碳化铪、
聚变的第一壁，缺的都不是电，是"烧得到那么高"。

---

## 1 格雷的电压机制怎么对过来

| 格雷 | 本包（温度） | 说明 |
| --- | --- | --- |
| 电压层级 ULV / LV / MV / HV / EV / IV | **温度档 T1–T5** | 五档够用；比电压少的档，因为热工序没有十几级 |
| 机器有 `tier`，配方写 `voltage` | 设备有**上限**，配方写 `temperature`（℃） | 配方用现实熔点，不用档名，JEI 里直接读 |
| 电压不够 → 配方拒绝、机器闪红 | 温度不够 → 配方拒绝、控制器红字 + JEI 标红 | 拒绝必须**可见**，静默失败是最坏的设计 |
| 能源仓（Energy Hatch）决定机器能吃多少伏 | **热输入舱**（`mmcr:heat_input_hatch`）决定机器能拿到多少热 | 热输入舱有自己的档，低于配方需求就阻塞 |
| 线圈等级决定 EBF 的炉温（Cu → Fe → Kanthal → Nichrome → HSS…） | **内件等级**决定设备上限：炉管 / 卡盘 / 砂轮 / 炉衬 | 本包已经有"内件决定档位"的范式（`ASSEMBLY_LINE.md` 的工艺卡、`PRECISION_MACHINING.md` 的刀槽） |
| 超频：高一级 = 4× 能量、2× 速度 | **过温运行**：设备上限高于配方需求时，每超一档时间 ×0.7，能耗 ×1.5 | 见 §4，数值按本包的能耗曲调过 |
| 变压器升压 / 母线 | 换热器、蓄热砖、热载体回路 | 只在中后期出现，不给早期加管道复杂度 |

**关键差别**：格雷的电压既是"能力"又是"速度"，所以后期永远在追更高电压。
这里温度只给能力，速度仍然由电决定——于是"温度"不会变成第二条无限膨胀的数值线，
它到 T5（6000 ℃）就封顶，之后只有材料与工艺的变化。

---

## 2 档位表

| 档 | 名 | 上限 | 热源内件 | 现实锚点 | 设备 | 时代 |
| --- | --- | ---: | --- | --- | --- | --- |
| T0 | 保温 | 0 ℃ | `kubejs:heat_source_insulation` 保温层 | 不加热，冷工艺 | 反应器 / 塔器（吸收、精馏、歧化） | L1+ |
| T1 | 低温 | 1500 ℃ | `heat_source_ceramic` 陶瓷发热体 | 铜 1085、铁 1538、单晶硅 1414 | 基础合金炉、直拉炉 / 磁控直拉炉 | L1–L2 |
| T2 | 中温 | 2000 ℃ | `heat_source_graphite` 石墨发热体 | 钢 1425、镍基 1450、氧化铝陶瓷 2050 | 改良合金炉、改良煅烧 | L2 |
| T3 | 高温 | 3000 ℃ | `heat_source_molybdenum` 钼发热体 | 锇 3033、碳化钨 2870 | 高级合金炉、电弧炉 | L3（水星） |
| T4 | 难熔 | 4000 ℃ | `heat_source_tungsten` 钨发热体 | 硼化铪 3387、碳化铪 3900、钨 3422 | 完美合金炉、真空感应炉 | L4（冰星） |
| T5 | 等离子 | 6000 ℃ | `heat_source_plasma` 等离子炬 | 烧结与涂层（不是熔化） | 等离子炉、区熔、第一壁涂层 | L4 末–聚变 |

数值只有一处定义：`Sink-Journey-Core` 的 `heat/HeatTiers.java`（T0–T5 = 0 / 1500 / 2000 / 3000 / 4000 / 6000）。
KJS 的两张表（`heat_sources.js` 的 `SOURCES`、`reactors_v2.js` 的 `HEAT_SOURCES`）是它的镜像，
`lint_temperature.py` 会核对三处是否逐项一致——改档必须三处一起改。

**不要重排 T1–T4**：合金炉的四个配方池已经按这四条线下发（`alloysmelter` / `advalloysmelter` /
`impalloysmelter` / `peralloysmelter`），`IuAlloyHeat` 的 `BASIC / IMPROVED / ADVANCED / PERFECT`
直接取自 `HeatTiers`，改一个数就会让 `lint_iu_alloys.py` 全线报警。

**T0 是实装时补的一档**：初稿把 0 ℃ 也算作"要一块热源"，但吸收、精馏、歧化这些工序本身是冷的，
让它们也占一块 1500 ℃ 的陶瓷发热体不合理。保温层让冷工艺有一块明确的"不加热"内件，
反应器结构因此不必为冷热两种用途分两种形状。

---

## 3 两个判定点（实装后）

一道热配方跑不跑得动，取决于两样同时成立：

1. **配方的温度需求**：写成摄氏度。IU 侧在配方 NBT 的 `temperature`（合金炉，标记 `sj_heat`）；
   MMCR 侧由 `heat(℃)` 换算出"需要哪一档热源内件"，作为 `mmcr:level` 需求写进配方。
2. **设备的上限**：IU 侧是配方池的档（`IuAlloyHeat.capOf(pool)`）；MMCR 侧是炉膛槽里那块热源内件
   ——槽里放什么，这台机器就到多少度。

初稿把"热输入的存在性"单列成第三点（热输入舱 + 档位）。实装时它并进了第二点：热源内件本身
就是热输入，没放热源机器组不起来；放了但不够热，配方判"等级不足"。理由见 §5.2。

**为什么分开**：这是格雷"机器层级 + 能源仓"的直译。设备上限是"这台机器天生能到多少度"，
热输入是"你现在给它供了多少热"——两条不同的成长路径；在本包里它们合成同一件内件，
换一块更热的发热体同时改两边。

---

## 4 过温运行（设计保留，**未实装**）

| 设备上限 − 配方需求 | 时间 | 能耗 |
| --- | --- | --- |
| 0 档（刚好够） | ×1.0 | ×1.0 |
| 超 1 档 | ×0.7 | ×1.5 |
| 超 2 档 | ×0.5 | ×2.2 |
| 超 3 档及以上 | ×0.35 | ×3.0 |

口径照格雷的思路但数值压低：格雷是 4× 能量换 2× 速度，收益很猛；
这里 1.5× 能量换 1.43× 速度，目的是"设备升级有回报，但不至于让旧产线全部推倒重建"。

**为什么这一版没做**：MMCR 的等级乘数是"装上哪一级就按哪一级算"，不看配方需求，
所以直接给各档热源挂 `duration / energy` 乘数会变成"全局加速器"——
把等离子炬插进一台跑 40 ℃ 吸收的塔里，吸收也会变快。要按上表做，只能在 Java 侧
按 (设备档 − 配方档) 改 tick 与能耗，等产线平衡定下来再动。
**现在六档热源的乘数一律 1.0**（`heat_sources.js` 里写死），温度只给能力，不给速度。

**不许做成平方**。温度是离散的六档，超频再猛一点，L4 一台炉子就能替掉 L3 整条线，
中期后半的内容会被自己的设备吃掉。这条写在这里，是为了以后别手滑。

---

## 5 落地方式（已实装）

### 5.1 数值表：`HeatTiers.java`

`Sink-Journey-Core` 的 `heat/HeatTiers.java` 是全包唯一的温度表：`T0…T5` 六个常量、
`capOf(tier)`、`tierOf(celsius)`、`supports(tier, celsius)`。
`IuAlloyHeat` 的 `BASIC / IMPROVED / ADVANCED / PERFECT` 直接引用它，所以合金炉与 MMCR 侧
永远是同一组数。

### 5.2 热源内件（取代初稿的"热输入舱"）

初稿打算沿用 `mmcr:heat_input_hatch`，把它声明的档位接到自建需求类型上。实装时改了，理由：

- MMCR 的热量仓是 Mekanism 热，`HeatViewFacet.temperature()` 读的是热容器的实时温度。
  本包没有稳定热源（`REACTOR_TYPES_PLAN.md` §6 至今未验），空着就是环境温度，
  接了就得让玩家去拉热管——正是初稿 §5.2 自己反对的那件事。
- 自建一条"带档位的热输入仓"要给 MMCR 注册端口种类 + 方块实体 + 自定义能力，
  成本远大于收益；而 MMCR 的等级槽本来就是"priority ≥ 需求"的判定，语义与温度档完全一致。

所以温度档落在**热源内件**上：

```
sinkjourney:heat_source           等级类型
  保温层     priority 0    kubejs:heat_source_insulation   0 ℃
  陶瓷发热体  priority 1    kubejs:heat_source_ceramic      1500 ℃
  石墨发热体  priority 2    kubejs:heat_source_graphite     2000 ℃
  钼发热体    priority 3    kubejs:heat_source_molybdenum   3000 ℃
  钨发热体    priority 4    kubejs:heat_source_tungsten     4000 ℃
  等离子炬    priority 5    kubejs:heat_source_plasma       6000 ℃
```

结构里就是一行：`H: api.levelSlot('sinkjourney:heat_source')`（塔器的 `W`、直拉炉的 `R` 同理）。

| 机器 | 槽位 | 说明 |
| --- | --- | --- |
| 通用反应器（标准 3×3×6 / 大型 5×5×7~10） | `H` | 原来的"热量仓（可留机壳）"改成内件槽 |
| 通用塔器（标准 3×3×8 / 大型 5×5×9~12） | `H` / 塔顶 `W` | 吸收、精馏多是冷工艺，保温层即可 |
| 单晶反应釜 `cz_reactor` | `R` | 熔硅 1414 ℃ → 陶瓷发热体 |
| 磁控直拉炉 `mcz_puller` | `R` | 同上 |
| 化学反应釜（六档 3×3×4~7） | 釜顶 `H` | 液相工艺放保温层；氯回收 500–600 ℃ 要陶瓷 |
| 热处理炉 `sinkjourney:heat_treatment_furnace` | 炉顶 `H` | 去应力 600 / 调质 850 / 渗碳 930 / 氮化 560 ℃ |

### 5.3 配方：`heat(℃)`

`server_scripts/industrial/reactors_v2.js` 顶部有一张 `HEAT_SOURCES` 表和一个 `heat(℃)` 助手：
传入现实温度，返回"能跑到这个温度的最低热源档"的 `mmcr:level` 需求。配方里就一行 `heat(900),`。

```js
requirements: [
    heat(900),                                                   // 蒸汽重整 850–900 ℃
    { type: 'mmcr:level', io: 'input', level_type: 'sinkjourney:catalyst', level: '…' },
    …
]
```

**300 ℃ 以下不加这条**：吸收（40–180 ℃）、精馏与歧化（70 ℃）、甲醇合成（250–260 ℃）、
釜上的浸出与聚合（150–300 ℃）用保温层就够。
写℃比写档名好——JEI 与控制器文案里显示的是那块热源方块的图标与名字（名字里带摄氏度），
玩家不用背"T3 是什么"。

### 5.4 反馈

- MMCR 侧被判"等级不足"时，控制器红字走 `LEVEL_INSUFFICIENT`，details 里带
  `level_type / required_level / actual_level`；JEI 配方页的需求格里直接画那块热源方块。
  拒绝是可见的——静默失败是最坏的设计。
- IU 侧不变：`IuAlloyHeatGateMixin` 在 `InventoryRecipes#getOutputFor` 返回 `null`，
  炉子不吐产物、不耗电，JEI 里那条配方仍带温度。

### 5.5 `lint_temperature.py`

```bash
python kubejs/tools/lint_temperature.py
```

查四件事，不进游戏就能跑：

1. `HeatTiers.java` / `heat_sources.js` 的 `SOURCES` / `reactors_v2.js` 的 `HEAT_SOURCES`
   三处逐项一致（档位、摄氏度、内件 id）；
2. 每个 `heat(℃)` 不超过 6000 ℃、换算得出档位；
3. 配方里写死的 `sinkjourney:heat_source_*` 都注册过；
4. 输出"档位 × 配方数"分布表——哪一档一条配方都没有，说明那一档在游戏里还没有存在意义。

当前分布：20 条配方全部落在陶瓷发热体（1500 ℃），最高需求 1414 ℃（拉晶）。
石墨以上的档位是给 L3/L4 的难熔材料与陶瓷线留的——这不是遗漏，是这一阶段的真实状态。

### 5.6 行为验证（不进游戏）

`kubejs/tools/stub_prelude.js` 把 MMCR / KubeJS 的事件对象桩掉，让脚本直接在 Rhino 里跑：

```bash
RH=$(ls mods/*rhino*.jar | tail -1)
java -cp "$RH" kubejs/tools/kjs_parse/KjsRun.java kubejs/tools/stub_prelude.js      kubejs/server_scripts/industrial/reactors_v2.js
```

输出里除配方 id，还有 `HEAT <配方> -> <等级>`：能直接看出哪几条配方上了温度门槛、
换算成了哪一档。反应器 / 釜 / 热处理炉三个脚本现在都是 `thrown=none`，
换算结果与设计表一致（反应器 10 条、釜 1 条、热处理 6 条）。

### 5.7 还没做的（第二阶段）

| 项 | 卡在哪 |
| --- | --- |
| 过温运行（§4） | 要在 Java 侧按 (设备档 − 配方档) 改 tick/能耗，等产线平衡 |
| 任务书每档一格 | 等 JEI 与实体都进游戏验过再写 |
| 难熔材料线的温度配方 | T3–T5 现在没有配方；等 L3/L4 的陶瓷与难熔金属落地 |

## 6 与三条线的接缝

| 线 | 温度给它的东西 | 文档 |
| --- | --- | --- |
| 铂族 / 稀土 / 锇 | 煅烧 900、氢还原 700–900、钙热还原 1000–1500 从"能耗数字"变成"设备门槛" | `PGM_LINE.md` §9、`RARE_EARTH_LINE.md` §9、`MIDGAME_PGM.md` §6 |
| 核电线 | 涡轮叶片与堆内件的材料上限（QMD 的 super alloy 叶片） | `NUCLEAR_LINE.md` §1 |
| 精密加工 | 刀槽等级：碳化钨（T3）、陶瓷/CBN（T5）决定能加工多硬的材料 | `PRECISION_MACHINING.md` |

---

## 7 风险与边界（写清楚，免得以后返工）

1. **MMCR 原生的 `mekanism:temperature` 不采用**，也不假装它能用：本包没有稳定热源，
   接上去温度就变成"拉热管"问题。温度档改由内件承担（§5.2）。
2. **温度不是热流守恒**。本方案不模拟"热从哪来、剩多少"，只做"档位够不够"。
   真要仿真热流，得给热源定义 kW 与 ℃ 的二元参数，那是另一个量级的工程，不做。
3. **档位一旦下发就不能随便动**。四条合金炉线、`lint_iu_alloys.py`、已实装的所有配方温度
   都绑在这几个数上；调档等于重排全包配方，而且三个文件要一起改。
4. **超频不许平方**（§4），否则中后期内容会被设备吃掉。
5. **不让温度变成第二条无限线**：到 T5 封顶，之后只靠材料与工艺，不靠数字。
6. **换结构要重启，旧存档要补一块热源**。反应器 / 塔器 / 直拉炉的炉膛位从"可留机壳"
   变成内件槽，已经摆好的机器要拆掉那块壳、放上热源才能重新组成（冷工艺放保温层）。
   这跟六档釜改南墙是同一类改动：改了形状就重启，别指望 `/reload`。

---

## 8 落地清单

| # | 改什么 | 文件 | 状态 |
| ---: | --- | --- | --- |
| 1 | 全包温度表 T0–T5 | `Sink-Journey-Core/.../heat/HeatTiers.java`（`IuAlloyHeat` 引用它） | ✅ 已实装 |
| 2 | 热源内件六档（方块 + 等级 + 配方） | `kubejs/startup_scripts/industrial/heat_sources.js`、`kubejs/server_scripts/industrial/heat_sources.js` | ✅ 已实装 |
| 3 | 炉膛槽改内件槽 | `server_scripts/industrial/reactors_v2.js`、`silicon/cz_recipes.js`、`silicon/mcz_recipes.js` | ✅ 已实装（**重启生效**） |
| 4 | 配方温度标记 `heat(℃)` | `server_scripts/industrial/reactors_v2.js`（10 条）、直拉炉 3 条 | ✅ 已实装（`/reload`） |
| 5 | `lint_temperature.py`（三处一致性 + 分布表） | `kubejs/tools/lint_temperature.py` | ✅ 已实装 |
| 6 | JEI 文案（炉膛槽怎么用） | `client_scripts/industrial/reactors_v2_info.js` + lang | ✅ 已实装 |
| 7 | 过温运行 | Java 侧按 (设备档 − 配方档) 改 tick/能耗 | ⬜ 未做（§4） |
| 8 | 釜 / 热处理炉的热源槽 | `chemical_reactor.js`、`machining.js` | ✅ 已实装（**重启生效**） |
| 9 | 任务书每档一格 | `config/ftbquests/quests/chapters/*` | ⬜ 未做（等实测） |

**验收**（进游戏走一遍）：

1. 通用反应器炉膛放**保温层**：蒸汽重整（900 ℃）报"等级不足"，`required_level`
   是陶瓷发热体；换**陶瓷发热体**后开始跑，吸收类配方两种都跑得动。
2. 直拉炉炉膛放陶瓷发热体，西门子棒 → 9N 单晶能拉；放保温层则不认配方。
3. 热处理炉炉顶放保温层：调质（850 ℃）与渗碳（930 ℃）阻塞；换陶瓷发热体两道路通。
   化学反应釜釜顶放陶瓷后氯回收（600 ℃）可跑。
3. `python kubejs/tools/lint_temperature.py`：三处表一致、没有越上限的配方，分布表如上。
4. JEI 里通用反应器 / 塔器 / 直拉炉的说明页都能看到"炉膛槽放热源、档位怎么选"。

