// ============================================================
// 通用反应器 —— 机器与内件注册
// ------------------------------------------------------------
//   pools: reactor_gas_solid / reactor_fluidized / reactor_high_pressure / reactor_cracking  （反应器）
//          reactor_gas_liquid / reactor_reactive_distillation                              （塔器）
//
// 四档 × 两条线 × 大小两端 = 16 台，档名跟仓、跟 IU 机器等级、跟六档釜同一套
// （基础 → 改良 → 高级 → 完美）：
//
//   标准反应器   universal_reactor_<档>   3×3×6   并行 2 / 3 / 4 / 6
//   大型反应器   large_reactor_<档>       5×5×7~10   并行 6 / 8 / 10 / 12
//   标准塔器     column_reactor_<档>      3×3×8   并行 1 / 2 / 3 / 4
//   大型塔器     large_column_<档>        5×5×9~12   并行 2 / 3 / 4 / 6
//
//   每档的端口位锁在本档（基础位只认 mmcr:*_basic 那套仓），能量仓同档：
//   强化 → 大型 → 巨型 → 超级。
//
//   四档机壳：sinkjourneycore:reactor_casing_<基础/改良/高级/完美>，
//   贴图分别是 不锈钢 / 因科镍 / 钛 / 钴铬 的金属色。
//
// 通用性靠三层判定，不靠机器名：
//   能力池   机器入几个池，配方面向池；控制器界面里选池
//   内件     等级槽（催化剂 / 耐压容器 / 塔板 / 树脂）决定能跑哪条配方
//   条件     配方自己写气压、排热、料比
//
// 所以加一条反应只加配方，加一台机器只声明它入哪个池。
//
// 外观：机壳统一用 sinkjourneycore:reactor_casing_<档>（四档各一种方块，
// Athena 连通纹理，见 Sink-Journey-Core 的 SJReactorCasings）；结构和 appearance
// 都指到同一个方块，成型后控制器、仓、壳体是一张连续钢板——仓和控制器在 MMCR 里
// 本来就读机器的 appearance，所以它们天生跟着壳体走连通纹理。
//
// 结构 / 配方：server_scripts/industrial/reactors_v2.js
// 设计文档：kubejs/docs/REACTOR_TYPES_PLAN.md
// ============================================================

MMCREvents.startup(event => {
    const api = event.getAPI()

    // 机壳四档与 IU 机器等级同序（基础 / 改良 / 高级 / 完美），
    // 方块见 Sink-Journey-Core 的 SJReactorCasings。
    const CASING = {
        basic: 'sinkjourneycore:reactor_casing_basic',
        improved: 'sinkjourneycore:reactor_casing_improved',
        advanced: 'sinkjourneycore:reactor_casing_advanced',
        perfect: 'sinkjourneycore:reactor_casing_perfect'
    }

    // ---- 机器：四档 × 两条线 × 大小两端 ----
    // [档名, 本档机壳, 标准反应器并行, 标准塔器并行, 大型反应器并行, 大型塔器并行]
    // 档位与仓、与 IU 机器等级、与化学反应釜同一套：基础 → 改良 → 高级 → 完美。
    const GRADES = [
        ['basic', CASING.basic, 2, 1, 6, 2],
        ['improved', CASING.improved, 3, 2, 8, 3],
        ['advanced', CASING.advanced, 4, 3, 10, 4],
        ['perfect', CASING.perfect, 6, 4, 12, 6]
    ]

    const REACTOR_POOLS = [
        'sinkjourney:reactor_gas_solid',
        'sinkjourney:reactor_fluidized',
        'sinkjourney:reactor_high_pressure',
        'sinkjourney:reactor_cracking'
    ]

    const COLUMN_POOLS = [
        'sinkjourney:reactor_gas_liquid',
        'sinkjourney:reactor_reactive_distillation'
    ]

    for (var gi = 0; gi < GRADES.length; gi++) {
        var grade = GRADES[gi][0]
        var casing = GRADES[gi][1]

        event.createMachine('sinkjourney:universal_reactor_' + grade)
            .displayNameKey('machine.sinkjourney.universal_reactor_' + grade)
            .recipePool(REACTOR_POOLS[0], REACTOR_POOLS[1], REACTOR_POOLS[2], REACTOR_POOLS[3])
            .appearance(casing)
            .allowModifiers()
            .allowParallelism()
            .maxParallelAmount(GRADES[gi][2])
            .register()

        event.createMachine('sinkjourney:large_reactor_' + grade)
            .displayNameKey('machine.sinkjourney.large_reactor_' + grade)
            .recipePool(REACTOR_POOLS[0], REACTOR_POOLS[1], REACTOR_POOLS[2], REACTOR_POOLS[3])
            .appearance(casing)
            .allowModifiers()
            .allowParallelism()
            .maxParallelAmount(GRADES[gi][4])
            .register()

        event.createMachine('sinkjourney:column_reactor_' + grade)
            .displayNameKey('machine.sinkjourney.column_reactor_' + grade)
            .recipePool(COLUMN_POOLS[0], COLUMN_POOLS[1])
            .appearance(casing)
            .allowModifiers()
            .allowParallelism()
            .maxParallelAmount(GRADES[gi][3])
            .register()

        event.createMachine('sinkjourney:large_column_' + grade)
            .displayNameKey('machine.sinkjourney.large_column_' + grade)
            .recipePool(COLUMN_POOLS[0], COLUMN_POOLS[1])
            .appearance(casing)
            .allowModifiers()
            .allowParallelism()
            .maxParallelAmount(GRADES[gi][5])
            .register()
    }

    // ---- 内件类型 ----
    const TYPES = [
        ['catalyst', 'level.sinkjourney.catalyst'],
        ['pressure_vessel', 'level.sinkjourney.pressure_vessel'],
        ['resin', 'level.sinkjourney.resin']
    ]

    for (const [type, key] of TYPES) {
        event.createLevelType('sinkjourney:' + type)
            .displayNameKey(key)
            .register()
    }

    // ---- 内件等级 ----
    // [等级名, priority, 方块, 时长乘数, 能耗乘数, 并行加成]
    // 催化剂按现实活性排：镍转化 → 铁铬变换 → 铜锌/钒 → 铁系合成 → 铂铑网
    const LEVELS = {
        catalyst: [
            ['nickel_alumina', 0, 'industrialupgrade:baseblockalloy/inconel', 1.00, 1.00, 0],
            ['iron_chromia', 1, 'industrialupgrade:blockresource/steel_block', 1.00, 1.00, 0],
            ['copper_zinc', 2, 'industrialupgrade:baseblockalloy/stainless_steel', 0.85, 0.85, 2],
            ['vanadia', 3, 'industrialupgrade:baseblockingot/vanadium', 0.85, 0.85, 2],
            ['iron_promoted', 4, 'industrialupgrade:baseblockalloy1/cobalt_chrome', 0.72, 0.72, 4],
            ['platinum_rhodium', 5, 'industrialupgrade:baseblockingot/electrum', 0.72, 0.72, 4]
        ],
        // 耐压容器：只做门槛，不改速度——换壁厚不会让反应变快
        pressure_vessel: [
            ['forged_steel', 0, 'industrialupgrade:blockresource/steel_block', 1.00, 1.00, 0],
            ['multilayer', 1, 'industrialupgrade:baseblockalloy/stainless_steel', 1.00, 1.00, 0],
            ['wire_wound', 2, 'industrialupgrade:baseblockingot/titanium', 1.00, 1.00, 0]
        ],
        // 离子交换树脂：催化精馏用，交联度越高活性越好
        resin: [
            ['gel', 0, 'industrialupgrade:blockresource/tempered_glass', 1.00, 1.00, 0],
            ['macroporous', 1, 'industrialupgrade:baseblockalloy/stainless_steel', 0.85, 0.85, 2]
        ]
    }

    for (const type in LEVELS) {
        for (const [name, priority, state, duration, energy, parallel] of LEVELS[type]) {
            event.createLevel('sinkjourney:' + type + '_' + name)
                .type('sinkjourney:' + type)
                .priority(priority)
                .state(state)
                .modifier(api.modifierDefinition([
                    api.modifier('duration', 'input', duration, 'multiply', false),
                    api.modifier('energy', 'input', energy, 'multiply', false),
                    api.modifier('parallelism', 'machine', parallel, 'add', false)
                ]))
                .register()
        }
    }

    console.info('[化工] 通用反应器已注册：反应器 / 塔器 × 四档 × 标准与大型共 16 台；催化剂 6 级 / 耐压 3 级 / 树脂 2 级')
})
