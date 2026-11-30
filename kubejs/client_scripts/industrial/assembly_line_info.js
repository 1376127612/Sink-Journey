// ============================================================
// 装配线 —— JEI 说明
// 机器注册：startup_scripts/industrial/assembly_line.js
// 结构与配方：server_scripts/industrial/assembly_line.js
// 片号进料仓与需求类型：Sink-Journey-Core（recipe/SliceItemRequirement）
// 设计文档：kubejs/docs/ASSEMBLY_LINE.md
// ============================================================

RecipeViewerEvents.addInformation('item', event => {
    var pages = {}

    pages['mmcr:assembly_line_controller'] = [
        'jei.kubejs.assembly_line.info',
        'jei.kubejs.assembly_line.pools',
        'jei.kubejs.assembly_line.slices',
        'jei.kubejs.assembly_line.recipes',
        'jei.kubejs.assembly_line.parts',
        'jei.kubejs.assembly_line.casing',
        'jei.kubejs.assembly_cell.info'
    ]

    var cells = ['assembly_cell_manual', 'assembly_cell_semi_auto', 'assembly_cell_auto']
    for (var i = 0; i < cells.length; i++) {
        pages['kubejs:' + cells[i]] = ['jei.kubejs.assembly_cell.info']
    }

    for (var id in pages) {
        try {
            var lines = []
            for (var k = 0; k < pages[id].length; k++) {
                lines.push(Text.translatable(pages[id][k]))
            }
            event.add(id, lines)
        } catch (err) {
            console.warn('[装配] JEI 说明跳过 ' + id + '：' + err)
        }
    }
})
