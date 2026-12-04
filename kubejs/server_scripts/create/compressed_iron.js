// ============================================================
// 压缩铁：爆炸合成 -> Create 序列装配
// ------------------------------------------------------------
// 气动工艺自带两条拿压缩铁的路子：
//   · 爆炸合成（explosion_crafting）：原版铁锭 / 铁块挨一发爆炸，20% 损失；
//   · 压力室（pressure_chamber）：2.0 bar 压一次。
// 压力室本身就要压缩铁来造，所以真正的前置其实是爆炸那条。
//
// 这里把前置换掉：
//   1. 删掉两条爆炸合成（铁锭、铁块），爆炸路线整条封死；
//      铁块那条也得删，不然炸出压缩铁块再拆成锭，等于绕过去了。
//   2. 改成 Create 序列装配，从铁板起手，每轮三步：
//        铁板 ──注液器灌液态经验──> 未完成的压缩铁
//             ──机械手压一枚铁锭──> 未完成的压缩铁
//             ──压板机冲压一次──> 未完成的压缩铁
//        循环 3 次 ──> 1 个压缩铁
//      冲压只吃台面上的中间产物，不再额外投料；三轮下来一共吃
//      3 张铁板、3 枚铁锭、300 mB 液态经验。
//      压力室那条 2.0 bar 的老配方保留：压缩铁仍是气动自己的稳态来源，
//      只是开工前的那一块得先用机械动力做出来。
//
// 液态经验吃的是矿辞 `c:experience` 而不是某一家的流体 id：机械动力:附魔工业 / 末影接口 /
// 工业先锋 / 气动工艺 / 精妙核心 / 新生态 都把自家的经验流体挂进了这个 tag
//（各家自己带的 data/c/tags/fluid/experience.json），所以灌哪一种都算。灌 100 mB 一次
//（一家一家的比率见 `unify-fluids-review.md` §G：OEF 已把五家的经验流体统一替换成附魔工业的，
// 新生态也改了 config/neovitae-server.toml 的 preferred_fluid 指向它）。
// 中间产物 kubejs:incomplete_compressed_iron 在 startup_scripts/custom/items.js 里注册，
// 属新增物品，改完必须重启游戏；本文件的两条配方走 ServerEvents.recipes，/reload 即可生效。
// ============================================================

ServerEvents.recipes(event => {
    var INCOMPLETE = 'kubejs:incomplete_compressed_iron'
    var XP = 'c:experience'   // 液态经验矿辞：各家的经验流体都挂了这个 tag

    // ---- 1. 删掉爆炸合成 ----
    event.remove({ id: 'pneumaticcraft:explosion_crafting/compressed_iron_ingot' })
    event.remove({ id: 'pneumaticcraft:explosion_crafting/compressed_iron_block' })

    // ---- 2. Create 序列装配 ----
    event.custom({
        type: 'create:sequenced_assembly',
        ingredient: { tag: 'c:plates/iron' },
        loops: 3,
        results: [{ id: 'pneumaticcraft:ingot_iron_compressed' }],
        sequence: [
            {
                type: 'create:filling',
                ingredients: [
                    { item: INCOMPLETE },
                    { type: 'neoforge:tag', amount: 100, tag: XP }
                ],
                results: [{ id: INCOMPLETE }]
            },
            {
                type: 'create:deploying',
                ingredients: [
                    { item: INCOMPLETE },
                    { item: 'minecraft:iron_ingot' }
                ],
                results: [{ id: INCOMPLETE }]
            },
            {
                type: 'create:pressing',
                ingredients: [{ item: INCOMPLETE }],
                results: [{ id: INCOMPLETE }]
            }
        ],
        transitional_item: { id: INCOMPLETE }
    }).id('kubejs:sequenced_assembly/compressed_iron')

    console.info('[压缩铁] 爆炸合成已删除，改走 Create 序列装配（铁板 + 液态经验 + 铁锭 + 冲压，循环 3 次）')
})
