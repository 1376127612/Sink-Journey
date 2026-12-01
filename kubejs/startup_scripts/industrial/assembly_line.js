// ============================================================
// 装配线 —— 机器与装配工位（片号进料仓在 Sink-Journey-Core 里注册）
// ------------------------------------------------------------
//   sinkjourney:assembly_line            3×4×5..16（宽×高×片，长度可加长）   并行上限 8
//   sinkjourney:advanced_assembly_line   同一套切片摆法，换控制器            并行上限 16
//
// GTNH 装配线那类多方块：一串切片，每片底下一个进料仓，料按片的顺序码进去。
// 「第 N 片进料」需求类型在 Sink-Journey-Core（recipe/SliceItemRequirement），
// 片号按仓离控制器的远近算，所以进料仓只要普通的那种，线加长也不用换方块。
//
// 十个配方池 = 十条工序，控制器界面的池按钮切换：
//
//   sinkjourney:assembly_line           整机装配（控制器，片 1–6 + 焊料 / 工业油 / 惰性气）
//   sinkjourney:assembly_line_casing    机壳批量（反应器六档壳：8 板 + 焊料 → 16 块）
//   sinkjourney:assembly_line_parts_*   内件批量（八族八池：8 合金 + 2 路液 → 16 件）
//
// 门禁与电压（照 GT 的「配方不隐含 + 电压档」翻译到本包的研究系统）：
//
//   工艺     每个池要先在研究站研究出对应工艺，才肯开工：
//            al.assembly（整机装配）、al.casing（机壳批量）、al.parts（内件批量）
//   电压     配方按 FE/t 分四档（基础 ≤256 / 改良 ≤512 / 高级 ≤768 / 完美 更高），
//            要跑某档，既要研究出 al.volt.<档>，又要结构里装到足够高的能量仓。
//            GT 的「只能跳一级」在这里是 skip=1：能量仓档 + 1 必须够到配方档。
//   先进线   需要 al.advanced 才肯开工，且允许跳两级（GT 的先进装配线能吃激光仓）。
//
// 门禁在 recipeBehavior 的 beforeStart 里判：读 server.persistentData 的研究解锁表
// （sinkresearch.unlocks，由 research_core 写入），不满足就 cancel 并把原因写进控制器屏幕。
//
// 升级走装配工位（槽位 U，屋顶中间）：
//
//   手动装配工位   kubejs:assembly_cell_manual       ×1.00 时长 / ×1.00 能耗
//   半自动装配单元 kubejs:assembly_cell_semi_auto    ×0.85 / ×0.85 / 并行 +2
//   全自动装配单元 kubejs:assembly_cell_auto         ×0.70 / ×0.70 / 并行 +4
//
// 三个工位和反应器内件同一套做法：自己的方块、自己的贴图、与本档合金块 1:1 互换。
//
// 结构 / 配方：server_scripts/industrial/assembly_line.js
// 研究节点：config/sinkresearch/nodes/assembly_gate.json
// 设计说明：kubejs/docs/ASSEMBLY_LINE.md
// ============================================================

StartupEvents.registry('block', event => {
    const CELLS = [
        'assembly_cell_manual',
        'assembly_cell_semi_auto',
        'assembly_cell_auto'
    ]

    for (const id of CELLS) {
        event.create(id)
            .soundType('metal')
            .hardness(3)
            .resistance(6)
            .requiresTool()
            .tag('minecraft:mineable/pickaxe')
            .texture('kubejs:block/reactor_part/' + id)
            .item(item => item)
    }
})

// ============================================================
// 门禁：工艺解锁 + 电压档
// ------------------------------------------------------------
// 研究解锁表由 research_core 写在 server.persistentData，键名逗号分隔。
// 机器这边只读不写，所以研究站的 /reload 一跑，装配线的门禁立刻跟着变。
// ============================================================
var AL_UNLOCK_KEY = 'sinkresearch.unlocks'

// 池 → 工艺 key。内件八池共用 al.parts：它们是同一道工序的八个族。
var AL_POOL_KEYS = [
    ['sinkjourney:assembly_line_casing', 'al.casing'],
    ['sinkjourney:assembly_line_parts_', 'al.parts'],
    ['sinkjourney:assembly_line', 'al.assembly']
]

var AL_POOL_LABEL = {
    'al.assembly': '整机装配',
    'al.casing': '机壳批量',
    'al.parts': '内件批量'
}

// 电压档：配方按 FE/t 分段，档位 0 是基础，不需要研究。
var AL_VOLT_FE = [256, 512, 768]
var AL_VOLT_KEYS = [null, 'al.volt.1', 'al.volt.2', 'al.volt.3']
var AL_VOLT_LABEL = ['基础', '改良', '高级', '完美']

// 能量仓阶梯（档位与 PORT_TIERS 里的机械等级对齐）
var AL_HATCHES = [
    ['mmcr:energy_input_hatch_small', 0],
    ['mmcr:energy_input_hatch', 1],
    ['mmcr:energy_input_hatch_reinforced', 2],
    ['mmcr:energy_input_hatch_big', 3],
    ['mmcr:energy_input_hatch_huge', 4],
    ['mmcr:energy_input_hatch_ludicrous', 5]
]

var alPoolKey = (pool) => {
    var name = String(pool)
    for (var i = 0; i < AL_POOL_KEYS.length; i++) {
        if (name.indexOf(AL_POOL_KEYS[i][0]) === 0) return AL_POOL_KEYS[i][1]
    }
    return null
}

var alVoltTier = (fe) => {
    var tier = 0
    for (var i = 0; i < AL_VOLT_FE.length; i++) {
        if (Number(fe) > AL_VOLT_FE[i]) tier = i + 1
    }
    return tier
}

var alUnlocks = (level) => {
    var set = {}
    try {
        var server = level.getServer()
        var raw = String(server.persistentData.getString(AL_UNLOCK_KEY) || '')
        var parts = raw.split(',')
        for (var i = 0; i < parts.length; i++) {
            if (parts[i].length > 0) set[parts[i]] = true
        }
    } catch (e) { }
    return set
}

var alHatchTier = (ctx) => {
    var best = -1
    for (var i = 0; i < AL_HATCHES.length; i++) {
        var count = 0
        try { count = Number(ctx.countStructureBlocks(AL_HATCHES[i][0])) } catch (e) { count = 0 }
        if (count > 0 && AL_HATCHES[i][1] > best) best = AL_HATCHES[i][1]
    }
    return best
}

var alRecipeVolt = (ctx) => {
    var reqs = ctx.requirements()
    var tier = 0
    for (var i = 0; i < reqs.length; i++) {
        var typeId = ''
        try { typeId = String(reqs[i].type().id()) } catch (e) { typeId = '' }
        if (typeId === 'neoforge:energy') {
            try { tier = alVoltTier(reqs[i].fePerTick()) } catch (e) { }
        }
    }
    return tier
}

// 判定顺序：工艺 → 电压研究 → 能量仓档位。任何一条不过就 cancel 并写屏幕。
var alGate = (ctx, api, skip, extraKey, extraLabel) => {
    var machine = ctx.machineContext()
    var unlocks = alUnlocks(machine.level())
    var reason = null

    var pool = ''
    try { pool = String(ctx.recipe().recipePoolId()) } catch (e) { pool = '' }
    var poolKey = alPoolKey(pool)
    if (poolKey && !unlocks[poolKey]) {
        reason = '§c工艺未解锁：' + AL_POOL_LABEL[poolKey] + '（研究站「装配线」页）'
    }

    if (!reason && extraKey && !unlocks[extraKey]) {
        reason = '§c未研究：' + extraLabel
    }

    var tier = alRecipeVolt(ctx)
    if (!reason && tier > 0 && !unlocks[AL_VOLT_KEYS[tier]]) {
        reason = '§c电压档未解锁：' + AL_VOLT_LABEL[tier] + '（研究站「装配线」页）'
    }

    if (!reason) {
        var hatch = alHatchTier(machine)
        if (hatch + skip < tier) {
            reason = '§c电压不足：配方要' + AL_VOLT_LABEL[tier] + '档，'
                + '能量仓最多只允许低 ' + skip + ' 档'
        }
    }

    if (!reason) {
        try { machine.screenText().remove(api.screenScope().CONTROLLER, 'sinkjourney:al_gate') } catch (e) { }
        return
    }

    ctx.cancel()
    try {
        machine.screenText().replace(api.screenScope().CONTROLLER, 'sinkjourney:al_gate', Text.literal(reason))
    } catch (e) { }
}

MMCREvents.startup(event => {
    const api = event.getAPI()

    // 十个池，控制器界面的池按钮切换（和化学反应釜七池一个做法）：
    // 池内匹配只看"仓里有多少料"，同一种合金块能做六种元件、同一张钢板能做两种壳，
    // 机器分不出来，所以内件按族分池——选池就是选这道工序，片序与液体再决定档位。
    event.createMachine('sinkjourney:assembly_line')
        .displayNameKey('machine.sinkjourney.assembly_line')
        .recipePool(
            // 整机装配：控制器（片 1–6 + 焊料 / 工业油 / 惰性气）
            'sinkjourney:assembly_line',
            // 机壳批量：反应器六档壳
            'sinkjourney:assembly_line_casing',
            // 内件批量：八族八个池
            'sinkjourney:assembly_line_parts_catalyst',
            'sinkjourney:assembly_line_parts_vessel',
            'sinkjourney:assembly_line_parts_tube',
            'sinkjourney:assembly_line_parts_tray',
            'sinkjourney:assembly_line_parts_bed',
            'sinkjourney:assembly_line_parts_resin',
            'sinkjourney:assembly_line_parts_agitator',
            'sinkjourney:assembly_line_parts_lining',
            // 燃料棒装配：片 1 芯块 / 片 2 包壳
            'sinkjourney:assembly_line_fuel'
        )
        .appearance('sinkjourneycore:reactor_casing_basic')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(8)
        // 多段结构（5..16 片）必须在这里声明，否则 MMCR 提交结构时直接抛
        // "declares multiple structure stages but is not marked expandableStructure"（客户端会崩）
        .expandableStructure()
        .recipeBehavior(function (behavior) {
            behavior.beforeStart(function (ctx) {
                try {
                    alGate(ctx, api, 1, null, null)
                } catch (err) {
                    console.warn('[装配] 门禁判定异常: ' + err)
                }
            })
        })
        .register()

    // 先进装配线：同一套切片摆法、同一个控制器位置，换的是控制器方块本身。
    // 并行 16、允许跳两级电压，代价是要先研究 al.advanced，且它自己的控制器只能在
    // 普通装配线上装出来（见 server_scripts/industrial/assembly_line.js）。
    event.createMachine('sinkjourney:advanced_assembly_line')
        .displayNameKey('machine.sinkjourney.advanced_assembly_line')
        .recipePool(
            'sinkjourney:assembly_line',
            'sinkjourney:assembly_line_casing',
            'sinkjourney:assembly_line_parts_catalyst',
            'sinkjourney:assembly_line_parts_vessel',
            'sinkjourney:assembly_line_parts_tube',
            'sinkjourney:assembly_line_parts_tray',
            'sinkjourney:assembly_line_parts_bed',
            'sinkjourney:assembly_line_parts_resin',
            'sinkjourney:assembly_line_parts_agitator',
            'sinkjourney:assembly_line_parts_lining'
        )
        .appearance('sinkjourneycore:reactor_casing_advanced')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(16)
        .expandableStructure()
        .recipeBehavior(function (behavior) {
            behavior.beforeStart(function (ctx) {
                try {
                    alGate(ctx, api, 2, 'al.advanced', '先进装配线（研究站「装配线」页）')
                } catch (err) {
                    console.warn('[装配] 先进线门禁判定异常: ' + err)
                }
            })
        })
        .register()

    // ---- 装配工位 ----
    event.createLevelType('sinkjourney:assembly_cell')
        .displayNameKey('level.sinkjourney.assembly_cell')
        .register()

    // [等级名, priority, 方块, 时长乘数, 能耗乘数, 并行加成]
    const CELLS = [
        ['manual', 0, 'kubejs:assembly_cell_manual', 1.00, 1.00, 0],
        ['semi_auto', 1, 'kubejs:assembly_cell_semi_auto', 0.85, 0.85, 2],
        ['auto', 2, 'kubejs:assembly_cell_auto', 0.70, 0.70, 4]
    ]

    for (const [name, priority, state, duration, energy, parallel] of CELLS) {
        event.createLevel('sinkjourney:assembly_cell_' + name)
            .type('sinkjourney:assembly_cell')
            .priority(priority)
            .state(state)
            .modifier(api.modifierDefinition([
                api.modifier('duration', 'input', duration, 'multiply', false),
                api.modifier('energy', 'input', energy, 'multiply', false),
                api.modifier('parallelism', 'machine', parallel, 'add', false)
            ]))
            .register()
    }

    console.info('[装配] 装配线已注册：3×4×5..16，并行 8 / 先进线 16；'
        + '门禁：工艺 al.assembly/al.casing/al.parts + 电压 al.volt.1..3 + 先进线 al.advanced')
})
