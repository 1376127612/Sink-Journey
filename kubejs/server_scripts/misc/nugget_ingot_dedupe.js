// ============================================================
// 粒 → 锭：每个金属只留一条合成配方
// ------------------------------------------------------------
// 矿辞统一之后，各模组的「9 粒 → 1 锭」会落到同一对 canonical 粒/锭上：
//   有的 3×3 有序、有的 9 粒无序，EMI 里同一对物品就会并列显示好几条配方。
//   涉及 Mekanism / Create / Embers / Roots / 匠魂 / NC / IU，各写过一份。
// 这里每个金属只留一条，其余按 id 删掉。保留规则：
//   1. 有无序版（NC 的 9 粒无序）就留无序版：铅、镁、锡、铀；
//   2. 否则留优先级最高的模组那条：铜 / 锌 留 Create，锇 / 钢 留 Mekanism，银 留 MekMM。
// 不动的：黄铜（brass）、钴（cobalt）的粒还没统一，两边本来就是不同的粒和锭。
//
// 保留的那条如果随模组更新改了 id，这条金属就会重新冒出一条重复；
// 改完在 EMI 里搜「粒」对一遍即可，删除不存在的 id 不会报错。
// ============================================================

ServerEvents.recipes(event => {
    const DUPLICATES = [
        // 铜 —— 保留 create:crafting/materials/copper_ingot
        'embers:copper_nugget_to_ingot',
        'roots:copper_ingot_from_nuggets',
        'tconstruct:common/materials/copper_ingot_from_nuggets',
        'pneumaticcraft:copper_ingot_from_nugget',
        // 铅、镁、锡、铀 —— 保留 NC 的 9 粒无序配方
        'embers:lead_nugget_to_ingot',
        'mekanism:processing/lead/ingot/from_nuggets',
        'industrialupgrade:industrialupgrade_182',
        'mekanism:processing/tin/ingot/from_nuggets',
        'mekanism:processing/uranium/ingot/from_nuggets',
        // 锇、银、钢、锌 —— 保留优先级最高的那条
        'industrialupgrade:industrialupgrade_229',
        'embers:silver_nugget_to_ingot',
        'industrialupgrade:industrialupgrade_210',
        'enderio_evolution:building/silver_ingot_from_nugget',
        'roots:silver_ingot',
        'ad_astra:steel_ingot',
        'tconstruct:common/materials/steel_ingot_from_nuggets',
        'industrialupgrade:industrialupgrade_214'
    ]

    for (const id of DUPLICATES) {
        event.remove({ id: id })
    }

    console.info('[矿辞] 已删除 ' + DUPLICATES.length + ' 条重复的粒 → 锭合成配方')
})
