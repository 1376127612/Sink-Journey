// ============================================================
// 精密加工 —— 内件方块（startup）
// ------------------------------------------------------------
// 卡盘（workholding）：三爪 / 四爪 / 精密
// 砂轮（abrasive）：白刚玉 / 绿碳化硅 / CBN / 金刚石
//
// 这些方块只当等级槽里的内件用，不做机器。贴图在
// kubejs/assets/kubejs/textures/block/machining/（tools/gen_machining_textures.py 生成）。
// 等级与修正值在 startup_scripts/industrial/machining_machines.js。
// 改完本文件要**完全重启**。
// ============================================================

StartupEvents.registry('block', event => {
    const addPart = (id, name, tooltip) => {
        event.create(id)
            .displayName(name)
            .soundType('metal')
            .hardness(3.5)
            .resistance(6.0)
            .requiresTool()
            .tag('minecraft:mineable/pickaxe')
            .item(item => {
                item.displayName(name)
                item.tooltip(tooltip)
            })
            .texture('kubejs:block/machining/' + id)
    }

    addPart('chuck_three_jaw', '三爪卡盘', '§7最普通的装夹：对中靠螺纹，转速一高就偏心')
    addPart('chuck_four_jaw', '四爪卡盘', '§7四爪独立可调，能夹异形件，找正费时间')
    addPart('chuck_precision', '精密卡盘', '§7磨过的软爪，重复定位到 0.01 mm；精密件的基准靠它')

    addPart('wheel_corundum', '白刚玉砂轮', '§7磨钢与合金钢的主力，自锐性好、磨削热低')
    addPart('wheel_silicon_carbide', '绿碳化硅砂轮', '§7磨硬质合金、铸铁与非铁金属，锋利但脆')
    addPart('wheel_cbn', 'CBN 砂轮', '§7立方氮化硼：淬硬钢高速磨削，寿命是刚玉的几十倍')
    addPart('wheel_diamond', '金刚石砂轮', '§7只磨硬质合金、陶瓷与玻璃——碰钢会烧掉')

    console.info('[加工] 内件方块已注册：卡盘 3 / 砂轮 4')
})
