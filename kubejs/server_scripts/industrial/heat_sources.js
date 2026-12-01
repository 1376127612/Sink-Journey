// ============================================================
// 热源内件 —— 配方
// ------------------------------------------------------------
// 六档热源是温度门槛的唯一载体（方块与等级：startup_scripts/industrial/heat_sources.js，
// 数值表：Sink-Journey-Core 的 heat/HeatTiers.java）。造法沿内件那一套：
// 一块本档材料 + 上一档的发热体，越往上越难，但每一步都是"换更好的炉膛"，
// 不是"再造一台机器"。
//
//   T0 保温层     玻璃棉 + 钢板（冷工艺用，最便宜）
//   T1 陶瓷发热体 耐火砖 + 镍铬丝
//   T2 石墨发热体 石墨锭 + 陶瓷发热体
//   T3 钼发热体   钼板 + 石墨发热体
//   T4 钨发热体   钨锭 + 钼发热体
//   T5 等离子炬   钨锭 + 精密构件 + 钨发热体
//
// 设计文档：kubejs/docs/TEMPERATURE_TIERS.md
// ============================================================

ServerEvents.recipes(event => {
    // T0 保温层：一块钢板夹一层玻璃棉，冷工艺的反应器放它就能组成
    event.shaped('4x kubejs:heat_source_insulation', [
        'GLG',
        'L L',
        'GLG'
    ], {
        G: 'minecraft:glass',
        L: '#c:plates/steel'
    }).id('kubejs:heat_sources/insulation')

    // T1 陶瓷发热体：耐火砖里穿一根镍铬丝（现实里的电炉丝就是镍铬合金）
    event.shaped('kubejs:heat_source_ceramic', [
        'BBB',
        'BNB',
        'BBB'
    ], {
        B: 'minecraft:brick',
        N: '#c:plates/nichrome'
    }).id('kubejs:heat_sources/ceramic')

    // T2 石墨发热体：石墨锭把陶瓷发热体包起来，耐温从 1500 抬到 2000
    event.shaped('kubejs:heat_source_graphite', [
        'GGG',
        'GEG',
        'GGG'
    ], {
        G: 'nuclearcraftneohaul:graphite_ingot',
        E: 'kubejs:heat_source_ceramic'
    }).id('kubejs:heat_sources/graphite')

    // T3 钼发热体：钼板做反射屏，包着石墨发热体
    event.shaped('kubejs:heat_source_molybdenum', [
        'MMM',
        'MHM',
        'MMM'
    ], {
        M: '#c:plates/molybdenum',
        H: 'kubejs:heat_source_graphite'
    }).id('kubejs:heat_sources/molybdenum')

    // T4 钨发热体：钨是这条线的天花板，3422 ℃ 才熔，配钼发热体就够到 4000
    event.shaped('kubejs:heat_source_tungsten', [
        'TTT',
        'THT',
        'TTT'
    ], {
        T: 'industrialupgrade:itemingots/tungsten_ingot',
        H: 'kubejs:heat_source_molybdenum'
    }).id('kubejs:heat_sources/tungsten')

    // T5 等离子炬：钨丝网 + 精密构件——到这一档已经不是"烧"，是电离
    event.shaped('kubejs:heat_source_plasma', [
        'TPT',
        'PWP',
        'TPT'
    ], {
        T: 'industrialupgrade:itemingots/tungsten_ingot',
        P: 'create:precision_mechanism',
        W: 'kubejs:heat_source_tungsten'
    }).id('kubejs:heat_sources/plasma')

    console.info('[温度] 热源配方已装载：保温层 / 陶瓷 / 石墨 / 钼 / 钨 / 等离子炬 六档')
})
