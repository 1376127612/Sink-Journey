// ============================================================
// 实用设备（ExU）与实用拓展（AA）——中期中段的入口魔改
// ============================================================
//
// 手法跟 if_improved.js / enderio_l2.js 一样：原配方拿铁锭、石头、红石当骨架，
// 换成本包自己的「机壳套娃」——机器的底座是那一代的机器框架，外面才是它的功能件。
// 这两章排在「第一小步」之后，正好是基础框架（machine_frame/simple）那一层：
//
//   简陋框架（L1）→ 基础框架（L2，304 板 + 镍铬板包住简陋框架）→ 高级框架（L3）
//        ↑ 套娃在 if_improved.js 里已经成立，这里只在它上面挂东西
//
//   实用设备·机器方块   = 基础框架 + 304 板 ×4 + 电解铜 ×4 + 箱子
//   实用拓展·铁制外壳   = 基础框架 + 304 板 ×4 + 焦黑石英 ×4
//
// 两个模组的机器全都长在这两件「壳」上（熔炉发电机要机器方块，煤炭发电机 / 原子再构机 /
// 压榨机 / 充能站 / 充能台要铁制外壳），所以壳一挂上框架，整片机器就跟着进了 L2，
// 不用逐台去改。逐台改的那些只在功能件上讲价：
//
//   熔炉发电机  铁 ×6 + 机器方块 + 镍铬板 ×2 + 熔炉
//   电动熔炉    砖 ×6 + 镍铬板 ×2 + 机器方块
//   红色晶体    末影碎片 + 红石 ×3 + 电解铜
//   分拣机      304 板 ×6 + 箱子 ×2 + 晶体
//   机械矿工    漏斗 + 晶体 + 铁镐 + 钛锭
//   末影采石场  钛板 ×2 + 末影核心 ×2 + …（原表其余不动）
//   强化桶      钛板 ×4 + 铁桶
//   原子再构机  304 板 ×4 + 红石 ×4 + 铁制外壳
//
// CF 与 FE 是同一套能量（AA 的机器直接收 FE），这一侧不做能量转换。
// 钛只进「采石场、机械矿工、强化桶」三台，扩产用的壳与发电机只吃板不吃锭，免得卡在月球。
// ============================================================

ServerEvents.recipes(event => {
    var FRAME = '#industrialforegoing:machine_frame/simple'

    var fShaped = function (id, output, pattern, key, count) {
        event.remove({ id: id })
        event.shaped(Item.of(output, count || 1), pattern, key).id(id)
    }

    var fShapeless = function (id, output, ingredients, count) {
        event.remove({ id: id })
        event.shapeless(Item.of(output, count || 1), ingredients).id(id)
    }

    // ---- 实用设备：两台「壳」先进框架，整片机器跟着进来 ----

    fShaped('extrautilitiesreborn:machine_block_rcp',
        'extrautilitiesreborn:machine_block',
        ['ABA', 'BMB', 'ABA'],
        {
            A: '#c:plates/stainlesssteel',
            B: 'kubejs:electrolytic_copper',
            M: FRAME
        })

    fShaped('extrautilitiesreborn:furnace_generator_rcp',
        'extrautilitiesreborn:furnace_generator',
        ['AAA', 'ABA', 'CDC'],
        {
            A: '#c:ingots/iron',
            B: 'extrautilitiesreborn:machine_block',
            C: '#c:plates/nichrome',
            D: 'minecraft:furnace'
        })

    fShaped('extrautilitiesreborn:electrical_furnace_rcp',
        'extrautilitiesreborn:electrical_furnace',
        ['AAA', 'BCB', 'AAA'],
        {
            A: 'minecraft:brick',
            B: '#c:plates/nichrome',
            C: 'extrautilitiesreborn:machine_block'
        })

    fShapeless('extrautilitiesreborn:redstone_crystal_rcp',
        'extrautilitiesreborn:redstone_crystal',
        ['extrautilitiesreborn:ender_shard', 'minecraft:redstone',
         'minecraft:redstone', 'minecraft:redstone',
         'kubejs:electrolytic_copper'])

    fShaped('extrautilitiesreborn:sorter_rcp',
        'extrautilitiesreborn:sorting_machine',
        ['AAA', 'BCB', 'AAA'],
        {
            A: '#c:plates/stainlesssteel',
            B: 'minecraft:chest',
            C: 'extrautilitiesreborn:redstone_crystal'
        })

    fShaped('extrautilitiesreborn:mechanical_miner_rcp',
        'extrautilitiesreborn:mechanical_miner',
        ['AB', 'CM'],
        {
            A: 'minecraft:dropper',
            B: 'extrautilitiesreborn:redstone_crystal',
            C: 'minecraft:iron_pickaxe',
            M: FRAME
        })

    fShaped('extrautilitiesreborn:reinforced_drum_rcp',
        'extrautilitiesreborn:reinforced_drum',
        ['ABA', 'ACA', 'ABA'],
        {
            A: '#c:plates/titanium',
            B: 'minecraft:light_weighted_pressure_plate',
            C: 'extrautilitiesreborn:iron_drum'
        })

    fShaped('extrautilitiesreborn:ender_quarry_rcp',
        'extrautilitiesreborn:ender_quarry',
        ['ABA', 'CDC', 'EFE'],
        {
            A: '#c:plates/titanium',
            B: '#minecraft:saplings',
            C: 'extrautilitiesreborn:ender_core',
            D: 'extrautilitiesreborn:diamond_edged_computational_matrix',
            E: 'extrautilitiesreborn:ender_thermic_pump',
            F: 'minecraft:netherite_pickaxe'
        })

    // ---- 实用拓展：铁制外壳进框架，AA 的机器全都跟着进这一层 ----

    fShaped('actuallyadditions:iron_casing',
        'actuallyadditions:iron_casing',
        ['WQW', 'QMQ', 'WQW'],
        {
            W: '#c:plates/stainlesssteel',
            Q: 'actuallyadditions:black_quartz',
            M: FRAME
        })

    fShaped('actuallyadditions:atomic_reconstructor',
        'actuallyadditions:atomic_reconstructor',
        ['IRI', 'RCR', 'IRI'],
        {
            I: '#c:plates/stainlesssteel',
            R: '#c:dusts/redstone',
            C: 'actuallyadditions:iron_casing'
        })
})
