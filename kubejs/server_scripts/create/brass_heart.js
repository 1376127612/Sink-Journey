// ============================================================
// 自定义物品配方
//
// 精密构件组：8 个精密构件 + 中间 1 个粘液球
//   P P P
//   P S P
//   P P P
//
// 黄铜之心：序列装配，以精密构件组为底料，
//   每轮循环依次：
//     1. 机械手施加 1 个 IO 拓展方块（createcmpor:io_extension）
//     2. 机械手施加 1 个精密构件组
//     3. 压床压制
//   共循环 8 次
//
// 平行评估启动棒：原配方中的木棍替换为黄铜之心
// ============================================================

ServerEvents.recipes(event => {
    // ---- 精密构件组 ----
    event.shaped('kubejs:precision_component_group', [
        'PPP',
        'PSP',
        'PPP'
    ], {
        P: 'create:precision_mechanism',
        S: 'minecraft:slime_ball'
    }).id('kubejs:crafting/precision_component_group')

    // ---- 黄铜之心：序列装配，8 次循环 ----
    event.remove({ id: 'kubejs:crafting/brass_heart' })
    event.custom({
        type: 'create:sequenced_assembly',
        ingredient: {
            item: 'kubejs:precision_component_group'
        },
        results: [
            { id: 'kubejs:brass_heart' }
        ],
        sequence: [
            {
                type: 'create:deploying',
                ingredients: [
                    { item: 'kubejs:incomplete_brass_heart' },
                    { item: 'createcmpor:io_extension' }
                ],
                results: [
                    { id: 'kubejs:incomplete_brass_heart' }
                ]
            },
            {
                type: 'create:deploying',
                ingredients: [
                    { item: 'kubejs:incomplete_brass_heart' },
                    { item: 'kubejs:precision_component_group' }
                ],
                results: [
                    { id: 'kubejs:incomplete_brass_heart' }
                ]
            },
            {
                type: 'create:pressing',
                ingredients: [
                    { item: 'kubejs:incomplete_brass_heart' }
                ],
                results: [
                    { id: 'kubejs:incomplete_brass_heart' }
                ]
            }
        ],
        transitional_item: {
            id: 'kubejs:incomplete_brass_heart'
        },
        loops: 8
    }).id('kubejs:sequenced_assembly/brass_heart')

    // ---- 平行评估启动棒：木棍 -> 黄铜之心 ----
    event.remove({ id: 'createcmpor:launcher_stick' })
    event.shaped('createcmpor:launcher_stick', [
        ' B ',
        ' B ',
        'BHB'
    ], {
        B: 'minecraft:stick',
        H: 'kubejs:brass_heart'
    }).id('createcmpor:launcher_stick')
})
