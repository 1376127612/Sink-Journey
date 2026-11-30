// ============================================================
// 溯洄研究系统 —— 计算中心结构与配方（P7）
// 位置：kubejs/server_scripts/research_core/computation_structure.js
// ------------------------------------------------------------
// 三档计算中心都是多方块：机壳 + 计算核心 + 控制器。
// 朝向同研究站：z0 是背面，控制器放在最后一层（正面）正中，控制器的正面朝玩家。
//   T1 3x3x3  4 块黄铜机壳/面 + 1 个基础核心
//   T2 5x3x5  4 个进阶核心嵌在四角
//   T3 5x5x5  8 个精英核心嵌在上下两层的四角
// 没有任何新增贴图：机壳按 docs/PORT_TIERS.md 的时代阶梯取现有方块，控制器外观由 appearance 决定。
//
// 结构支持 /reload；机器定义在 computation_startup.js（要重启）。
// ============================================================

MMCREvents.server(event => {
    var api = event.getAPI()

    // 每台单独 try：机器没注册成功时只跳过这一台，不要连累 /reload
    var buildStructure = (id, fn) => {
        try {
            fn()
            console.info('[SRC] 结构已注册 ' + id)
        } catch (e) {
            console.error('[SRC] 结构注册失败 ' + id + ': ' + e)
        }
    }

    // ---- T1：3x3x3，核心在正中间 ----
    buildStructure('sinkjourney:computation_center_t1', () => event.createStructure('sinkjourney:computation_center_t1')
        .pattern(['XXX', 'XXX', 'XXX'])
        .pattern(['X X', 'XBX', 'X X'])
        .pattern(['XXX', 'XCX', 'XXX'])
        .set('X', api.block('mmcr:basic_casing'))
        .set('B', api.block('kubejs:research_computer_basic'))
        .controller('C')
        .build())

    // ---- T2：5x3x5，四个进阶核心在内层四角 ----
    buildStructure('sinkjourney:computation_center_t2', () => event.createStructure('sinkjourney:computation_center_t2')
        .pattern(['XXXXX', 'XXXXX', 'XXXXX'])
        .pattern(['X   X', 'XA AX', 'X   X'])
        .pattern(['XXXXX', 'X   X', 'XXXXX'])
        .pattern(['X   X', 'XA AX', 'X   X'])
        .pattern(['XXXXX', 'XXCXX', 'XXXXX'])
        .set('X', api.block('industrialupgrade:blockresource/steel_block'))
        .set('A', api.block('kubejs:research_computer_advanced'))
        .controller('C')
        .build())

    // ---- T3：5x5x5，八个精英核心嵌在上下两层四角 ----
    buildStructure('sinkjourney:computation_center_t3', () => event.createStructure('sinkjourney:computation_center_t3')
        .pattern(['XXXXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXXXX'])
        .pattern(['XXXXX', 'XA AX', 'X   X', 'XA AX', 'XXXXX'])
        .pattern(['XXXXX', 'X   X', 'X   X', 'X   X', 'XXXXX'])
        .pattern(['XXXXX', 'XA AX', 'X   X', 'XA AX', 'XXXXX'])
        .pattern(['XXXXX', 'XXXXX', 'XXCXX', 'XXXXX', 'XXXXX'])
        .set('X', api.block('industrialupgrade:blockresource/advanced_machine'))
        .set('A', api.block('kubejs:research_computer_elite'))
        .controller('C')
        .build())
})

// ---- 控制器配方 -------------------------------------------------
// 核心方块本身就是成本的大头（基础/进阶/精英），控制器再收一层机壳与精密件。
ServerEvents.recipes(event => {
    var addRecipe = (id, fn) => {
        try { fn() } catch (e) { console.warn('[SRC] 控制器配方跳过 ' + id + '（机器未注册？）: ' + e) }
    }

    addRecipe('computation_center_t1', () => event.shaped('mmcr:computation_center_t1_controller', [
        'BSB',
        'SCS',
        'BSB'
    ], {
        B: 'mmcr:basic_casing',
        S: 'kubejs:research_computer_basic',
        C: 'create:precision_mechanism'
    }).id('kubejs:sink_research/computation_center_t1'))

    addRecipe('computation_center_t2', () => event.shaped('mmcr:computation_center_t2_controller', [
        'BSB',
        'SCS',
        'BSB'
    ], {
        B: 'industrialupgrade:blockresource/steel_block',
        S: 'kubejs:research_computer_advanced',
        C: 'kubejs:research_data'
    }).id('kubejs:sink_research/computation_center_t2'))

    addRecipe('computation_center_t3', () => event.shaped('mmcr:computation_center_t3_controller', [
        'BSB',
        'SES',
        'BSB'
    ], {
        B: 'industrialupgrade:blockresource/advanced_machine',
        S: 'kubejs:research_computer_elite',
        E: 'industrialupgrade:itemplates/steel_plate'
    }).id('kubejs:sink_research/computation_center_t3'))
})
