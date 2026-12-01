// ============================================================
// 三阶火箭（水星 / 金星）—— 每阶吃上一阶的核心件
// ------------------------------------------------------------
// Ad Astra 原配方是六块 ostrom（火星层金属）加常规件，等于"矿够了就能走"。
// 这里照 DJ2 的魔改手法改一处：**本阶的箭要含上一阶的关键件**，
// 所以三阶不再是"六块戴斯换六块 ostrom"，而是
//
//   二阶的核心件（元件：航天器 crafting_679）×1  +  139 高级机壳 ×2
//   +  ostrom 块 ×2  +  钨 ×4（喷管与尾段，熔点 3422 ℃）
//
// 六块 ostrom 压到两块：材料门槛从"矿量"换成"你能不能造出高级机壳"。
// 139 机壳本身由 era.advanced 锁着（astages），所以这一阶的门就是 L3 的门。
//
// 三阶到水星与金星；四阶（冰星）另写，见 ad_astra_l4.js。
// ============================================================

ServerEvents.recipes(event => {
    event.remove({ id: 'ad_astra:nasa_workbench/tier_3_rocket_from_nasa_workbench' })

    event.custom({
        type: 'ad_astra:nasa_workbench',
        ingredients: [
            { item: 'ad_astra:rocket_nose_cone' },
            { tag: 'ad_astra:ostrum_blocks' },
            { tag: 'ad_astra:ostrum_blocks' },
            { item: 'industrialupgrade:crafting_elements/crafting_139_element' },
            { item: 'industrialupgrade:crafting_elements/crafting_139_element' },
            { item: 'industrialupgrade:crafting_elements/crafting_679_element' },
            { item: 'industrialupgrade:itemingots/tungsten_ingot' },
            { item: 'ad_astra:rocket_fin' },
            { item: 'ad_astra:ostrum_tank' },
            { item: 'ad_astra:ostrum_tank' },
            { item: 'ad_astra:rocket_fin' },
            { item: 'ad_astra:rocket_fin' },
            { item: 'ad_astra:ostrum_engine' },
            { item: 'ad_astra:rocket_fin' }
        ],
        result: { count: 1, id: 'ad_astra:tier_3_rocket' }
    }).id('ad_astra:nasa_workbench/tier_3_rocket_from_nasa_workbench')

    console.info('[火箭] 三阶火箭改吃 139 机壳 + 航天器元件 + 钨：L3 的门就是这一阶的门')
})
