// ============================================================
// 印刷电路板蓝图 —— 从"买"改成"刻"
// ------------------------------------------------------------
// 原来两条来源都被封了：亚马龙报价（bans/pneumatic_amadron.js）
// 和气压村民交易（bans/villagers.js 把村民右键整条掐掉）。
// 但 PCB 蓝图是气动电路板线的硬前置，不能断，所以挪到机械研究台：
//
//   演算数据 ×8 + 纸 ×8 + 电子管 ×2 -> 印刷电路板蓝图 ×1
//   60 秒 / 16 应力 @32 RPM（机械研究台是应力机，不吃 FE）
//
// 走的是阶段二（机械研究台，3x3x3）的配方池，数值要调只改这里。
// ============================================================

ServerEvents.recipes(event => {
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:mechanical_lab',
        tick_time: 1200,
        parallelized: true,
        requirements: [
            { type: 'minecraft:item', io: 'input', item: { item: 'kubejs:research_data' }, count: 8 },
            { type: 'minecraft:item', io: 'input', item: { item: 'minecraft:paper' }, count: 8 },
            { type: 'minecraft:item', io: 'input', item: { item: 'create:electron_tube' }, count: 2 },
            { type: 'create:stress', io: 'input', stress: 16, min_rpm: 32 },
            {
                type: 'minecraft:item', io: 'output',
                stack: { id: 'pneumaticcraft:pcb_blueprint', count: 1 }
            }
        ]
    }).id('kubejs:mechanical_lab/pcb_blueprint')

    console.info('[气动] 印刷电路板蓝图改由机械研究台刻录')
})
