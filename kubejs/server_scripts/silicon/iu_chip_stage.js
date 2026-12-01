// ============================================================
// 芯片阶段接线：光刻产物直接就是 IU 的芯片件
// ------------------------------------------------------------
// 光刻线（litho_recipes.js）在切割分选那一步已经出 IU 自己的芯片：
//   QFP  = industrialupgrade:circuit/*_part3   高配封装
//   SOIC = industrialupgrade:circuit/*_part2   标准封装
// 所以这里不再有任何本包自造的裸片，两件事必须照旧处理：
//
// 1) 12 条电路配方不能重写。它们的产物是带 LEVEL_MICROCHIP 组件的电路
//    （getLevelCircuit），而 kubejs_iu 桥接只能用 ItemStack 造普通物品。
//    IU 的原料匹配（InputItemStack.matches → ModUtils.checkItemEquality →
//    areAllDataComponentsEqual）要求「配方原料的组件必须全在物品上」，
//    所以重写出的普通电路匹配不上下游任何 Lv1..Lv12 配方。
//    → 闸门改装在**制程模板**上（普通物品），12 条电路原样不动。
//    它们的 QFP 输入本来就是 IU 芯片件，这一轮不用改。
//
// 2) 处理器 / 内存 / 存储原来吃分级裸片，现在改吃同代 IU 芯片：
//    处理器 标准版吃 SOIC、高性能版吃 QFP；内存与存储吃 SOIC。
//    两者都不再逐代套娃：同一用途里换的只有「哪一代芯片 + 哪一档无源件」。
// ============================================================

// ---------------- 一、闸门：制程模板 ----------------
ServerEvents.recipes(event => {
    const CE = (m) => `industrialupgrade:crafting_elements/crafting_${m}_element`

    const TEMPLATE_IDS = {
        491: 'industrialupgrade:industrialupgrade_1240',
        486: 'industrialupgrade:industrialupgrade_1241',
        485: 'industrialupgrade:industrialupgrade_1243',
        490: 'industrialupgrade:industrialupgrade_1244'
    }

    // 每层：上一级模板 + 两种板 + 该代 QFP 芯片
    const TEMPLATES = [
        { out: 491, prev: 488, plateA: 'barium', plateB: 'gadolinium', chip: 'industrialupgrade:circuit/circuit_part3' },
        { out: 486, prev: 491, plateA: 'duralumin', plateB: 'redbrass', chip: 'industrialupgrade:circuit/advanced_part3' },
        { out: 485, prev: 486, plateA: 'osmiridium', plateB: 'tantalumtungstenhafnium', chip: 'industrialupgrade:circuit/nanocircuit_part3' },
        { out: 490, prev: 485, plateA: 'nitenol', plateB: 'zeliber', chip: 'industrialupgrade:circuit/quantumcircuit_part3' }
    ]

    for (const t of TEMPLATES) {
        event.remove({ id: TEMPLATE_IDS[t.out] })
        event.custom({
            type: 'industrialupgrade:shaped_recipe',
            category: 'misc',
            key: {
                A: { item: CE(t.prev) },
                B: { tag: `c:plates/${t.plateA}` },
                C: { tag: `c:plates/${t.plateB}` },
                D: { item: t.chip }
            },
            pattern: ['C C', 'BAB', ' D '],
            result: { count: 1, id: CE(t.out) },
            show_notification: false
        }).id(TEMPLATE_IDS[t.out])
    }

    console.info('[芯片线] 制程模板已挂接 IU 芯片：491/486/485/490 各收本代 QFP')
})

// ---------------- 二、装配：处理器 / 内存 / 存储 ----------------
ServerEvents.loaded(event => {
    const iu = Java.loadClass('com.kubejsiu.recipe.IURecipeBridge')
    if (!iu.isReady()) {
        console.warn('[芯片线] IU 配方系统未就绪，本轮跳过装配配方重建')
        return
    }

    const CE = (m) => `industrialupgrade:crafting_elements/crafting_${m}_element`

    // IU 六代芯片件：QFP 高配、SOIC 标准
    const QFP = {
        1: 'industrialupgrade:circuit/circuit_part3',
        2: 'industrialupgrade:circuit/advanced_part3',
        3: 'industrialupgrade:circuit/nanocircuit_part3',
        4: 'industrialupgrade:circuit/quantumcircuit_part3',
        5: 'industrialupgrade:circuit/spectralcircuit_part3',
        6: 'industrialupgrade:circuit/photon_part3'
    }
    const SOIC = {
        1: 'industrialupgrade:circuit/circuit_part2',
        2: 'industrialupgrade:circuit/advanced_part2',
        3: 'industrialupgrade:circuit/nanocircuit_part2',
        4: 'industrialupgrade:circuit/quantumcircuit_part2',
        5: 'industrialupgrade:circuit/spectralcircuit_part2',
        6: 'industrialupgrade:circuit/photon_part2'
    }

    // 无源件（IU 现有元件，全是普通物品）
    const DATA_PORT = CE(574)   // 数据接口（金手指/接口）
    const HDD_SHELL = CE(578)   // 硬盘外壳（只给存储用）
    const POWER_CONN = CE(593)  // 电源连接器
    const COOL = { 1: CE(588), 2: CE(588), 3: CE(598), 4: CE(598), 5: CE(592), 6: CE(594) }
    const COIL = { 1: CE(582), 2: CE(582), 3: CE(599), 4: CE(599), 5: CE(583), 6: CE(597) } // 铜扭线/铁氧体/螺线管/坡莫合金
    const DIODE = { 1: CE(568), 2: CE(568), 3: CE(567), 4: CE(567), 5: CE(565), 6: CE(565) } // 二极管/锗/砷化镓
    const WIRE = { 1: CE(580), 2: CE(560), 3: CE(589), 4: CE(596), 5: CE(596), 6: CE(596) }  // 数据线/数据总线
    const BUS = { 1: CE(569), 2: CE(569), 3: CE(591), 4: CE(561), 5: CE(561), 6: CE(561) }   // 寻址总线
    const MODULE = { 1: CE(576), 2: CE(566), 3: CE(584), 4: CE(564), 5: CE(564), 6: CE(564) } // 存储模块
    const CAP = {
        1: 'industrialupgrade:circuit/circuit_part1',
        2: 'industrialupgrade:circuit/advanced_part1',
        3: 'industrialupgrade:circuit/nanocircuit_part1',
        4: 'industrialupgrade:circuit/quantumcircuit_part1',
        5: 'industrialupgrade:circuit/spectralcircuit_part1',
        6: 'industrialupgrade:circuit/photon_part1'
    }

    // 处理器：meta / 芯片代 / 封装（标准版 SOIC，高性能版 QFP）
    const CPU = [
        [533, 1, SOIC[1]], [541, 1, QFP[1]], [543, 2, SOIC[2]], [545, 2, QFP[2]],
        [549, 3, SOIC[3]], [551, 3, QFP[3]], [555, 4, SOIC[4]], [556, 4, QFP[4]],
        [558, 5, SOIC[5]], [534, 6, SOIC[6]]
    ]
    // 内存 / 存储：标准封装就够，四代以后才用 QFP 换容量那一档
    const RAM = [
        [538, 1], [557, 1], [552, 2], [542, 2], [540, 3], [548, 4], [536, 5], [554, 6]
    ]
    const SSD = [
        [539, 1], [547, 1], [535, 2], [544, 3], [553, 4], [550, 5], [537, 6], [546, 6]
    ]

    iu.clearMachine('electronics')

    let n = 0
    const add = (inIds, inCounts, out, energy) => {
        if (iu.addMultiRecipe('electronics', inIds, inCounts, out, 1, energy, 0)) n++
        else console.warn('[芯片线] 配方注册失败：' + out)
    }

    // 处理器 = 本代芯片 + 同代电容×2 + 电感 + 二极管 + 冷却系统
    for (const [meta, gen, chip] of CPU) {
        add([chip, CAP[gen], COIL[gen], DIODE[gen], COOL[gen]], [1, 2, 1, 1, 1], meta, 2000)
    }

    // 内存 = 本代 SOIC + 数据线 + 寻址总线 + 同代电容 + 数据接口
    for (const [meta, gen] of RAM) {
        add([SOIC[gen], WIRE[gen], BUS[gen], CAP[gen], DATA_PORT], [1, 1, 1, 1, 1], meta, 1200)
    }

    // 存储 = 本代 SOIC + 存储模块 + 硬盘外壳 + 电源连接器 + 数据接口
    for (const [meta, gen] of SSD) {
        add([SOIC[gen], MODULE[gen], HDD_SHELL, POWER_CONN, DATA_PORT], [1, 1, 1, 1, 1], meta, 800)
    }

    console.info(`[芯片线] 电子装配机已重建 ${n} 条配方（处理器 SOIC/QFP、内存与存储 SOIC，无逐级升级）`)
})
