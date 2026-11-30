// ============================================================
// 溯洄研究系统 —— 网络构件方块（P3.1）
// 位置：kubejs/startup_scripts/research_core/network_blocks.js
// ------------------------------------------------------------
// 贴图：kubejs/assets/kubejs/textures/block/<id>.png（已生成）
// 说明：P7 之后计算机方块只是多方块计算中心里的"核心"（结构方块），
//       本身不给网络供算力；算力来自 computation_startup.js 的登记表。
//       数据库与网络中心仍是单方块，状态由 network.js 扫描聚合。
// ============================================================

StartupEvents.registry('block', event => {
    var defs = [
        ['network_hub', '研究网络中心'],
        // 名字里带等级：研究节点的 tier 按网络里最高档的计算中心判定
        ['research_computer_basic', '研究计算核心·基础（1 级）'],
        ['research_computer_advanced', '研究计算核心·进阶（2 级）'],
        ['research_computer_elite', '研究计算核心·精英（3 级）'],
        ['research_database_basic', '研究数据库·基础'],
        ['research_database_advanced', '研究数据库·进阶']
    ]

    for (var i = 0; i < defs.length; i++) {
        var id = defs[i][0]
        var name = defs[i][1]
        event.create(id)
            .displayName(name)
            .soundType('metal')
            .hardness(4)
            .resistance(8)
            .requiresTool()
            .tag('minecraft:mineable/pickaxe')
            .blockEntity(function (info) {
                info.serverTicking()
            })
            .texture('kubejs:block/' + id)
            .item(function (item) {
                item.displayName(name)
            })
    }
})
