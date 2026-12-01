// ============================================================
// 热源内件 —— 温度档的"线圈"
// ------------------------------------------------------------
// 本包的电力回答"多快、多少"，温度回答"能不能"。温度档落在热源内件上：
// 反应器 / 塔器 / 直拉炉的炉膛位放一块热源，档位决定这台设备最高能到多少度，
// 配方写现实温度，跑不跑得动由两边比大小。数值表在
// Sink-Journey-Core 的 heat/HeatTiers.java，两边同一张表，不各写一套。
//
//   档  内件           上限      用途
//   T0  保温层          0 ℃      冷工艺（吸收、精馏、歧化）：只要不加热就行
//   T1  陶瓷发热体    1500 ℃      重整、裂解、加氢、甲醇、氨合成；单晶硅 1414
//   T2  石墨发热体    2000 ℃      陶瓷烧结、钛与钢的熔炼段
//   T3  钼发热体      3000 ℃      碳化钨、锇铱
//   T4  钨发热体      4000 ℃      钨、碳化铪、硼化铪
//   T5  等离子炬      6000 ℃      烧结与涂层（不是熔化）：区熔、第一壁
//
// 贴图：kubejs/assets/kubejs/textures/block/heat_source/<id>.png
//       生成脚本 kubejs/tools/gen_heat_sources.py
// 结构里怎么摆：server_scripts 的 .set('H', api.levelSlot('sinkjourney:heat_source'))
// 设计文档：kubejs/docs/TEMPERATURE_TIERS.md
// ============================================================

StartupEvents.registry('block', event => {
    // 六档热源：底板按材料上色，发热体按温度画（贴图脚本里有同一张表）
    event.create('heat_source_insulation')
        .soundType('wool').hardness(1).resistance(1)
        .texture('kubejs:block/heat_source/heat_source_insulation')
        .item(item => item)
    event.create('heat_source_ceramic')
        .soundType('stone').hardness(2).resistance(3).requiresTool()
        .tag('minecraft:mineable/pickaxe')
        .texture('kubejs:block/heat_source/heat_source_ceramic')
        .item(item => item)
    event.create('heat_source_graphite')
        .soundType('stone').hardness(3).resistance(6).requiresTool()
        .tag('minecraft:mineable/pickaxe')
        .texture('kubejs:block/heat_source/heat_source_graphite')
        .item(item => item)
    event.create('heat_source_molybdenum')
        .soundType('metal').hardness(4).resistance(8).requiresTool()
        .tag('minecraft:mineable/pickaxe')
        .texture('kubejs:block/heat_source/heat_source_molybdenum')
        .item(item => item)
    event.create('heat_source_tungsten')
        .soundType('metal').hardness(5).resistance(10).requiresTool()
        .tag('minecraft:mineable/pickaxe')
        .texture('kubejs:block/heat_source/heat_source_tungsten')
        .item(item => item)
    event.create('heat_source_plasma')
        .soundType('metal').hardness(5).resistance(12).requiresTool()
        .tag('minecraft:mineable/pickaxe')
        .texture('kubejs:block/heat_source/heat_source_plasma')
        .item(item => item)
})

MMCREvents.startup(event => {
    const api = event.getAPI()

    event.createLevelType('sinkjourney:heat_source')
        .displayNameKey('level.sinkjourney.heat_source')
        .register()

    // [id, priority, 方块, ℃]——priority 就是档位，上限只在这里写一遍
    const SOURCES = [
        ['insulation', 0, 'kubejs:heat_source_insulation', 0],
        ['ceramic', 1, 'kubejs:heat_source_ceramic', 1500],
        ['graphite', 2, 'kubejs:heat_source_graphite', 2000],
        ['molybdenum', 3, 'kubejs:heat_source_molybdenum', 3000],
        ['tungsten', 4, 'kubejs:heat_source_tungsten', 4000],
        ['plasma', 5, 'kubejs:heat_source_plasma', 6000]
    ]

    // 温度只给能力、不给速度（TU 曲线只在配方一侧由电力决定），
    // 所以每一档的时长 / 能耗乘数都是 1.0——换热源不会让产线变快。
    for (const [name, priority, state] of SOURCES) {
        event.createLevel('sinkjourney:heat_source_' + name)
            .type('sinkjourney:heat_source')
            .priority(priority)
            .state(state)
            .modifier(api.modifierDefinition([
                api.modifier('duration', 'input', 1.0, 'multiply', false),
                api.modifier('energy', 'input', 1.0, 'multiply', false)
            ]))
            .register()
    }

    console.info('[温度] 热源内件已注册：保温层 → 陶瓷 → 石墨 → 钼 → 钨 → 等离子，上限 0 / 1500 / 2000 / 3000 / 4000 / 6000 ℃')
})
