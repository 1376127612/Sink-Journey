// ============================================================
// 溯洄研究阵列 —— 研究物品
// 贴图目录：kubejs/assets/kubejs/textures/item/<name>.png
// ============================================================

StartupEvents.registry('item', event => {
    // 原始阶段
    event.create('research_notes')
        .displayName('研究笔记')
        .tooltip('§7原始研究台的产物，机械研究台的基础资料')

    event.create('blueprint_primitive')
        .displayName('蓝图·原始')
        .tooltip('§7用于制造机械研究台')

    // 基础材料
    event.create('research_substrate')
        .displayName('研究基质')
        .tooltip('§7溯洄阵列的演算燃料，持续送入演算核心')

    event.create('research_data')
        .displayName('演算数据')
        .tooltip('§7研究枢纽刻录蓝图所需的演算产物')

    // 时代研究笔记：拿到即解锁对应时代（由研究站产出）
    event.create('research_notes_ember')
        .displayName('研究笔记·余烬')
        .tooltip('§7记录余烬热力学的笔记，拿到即解锁余烬科技')

    event.create('research_notes_radiance')
        .displayName('研究笔记·星辉')
        .tooltip('§7记录星辉观测的笔记，拿到即解锁星辉科技')

    event.create('research_notes_electric')
        .displayName('研究笔记·电力')
        .tooltip('§7记录电磁感应与硅器件的笔记，拿到即解锁基础电力时代')

    // 核电线拆成四段，每段一张笔记：燃料 → 热工 → 后处理 → 束流
    event.create('research_notes_nuclear')
        .displayName('研究笔记·核燃料')
        .tooltip('§7铀的浸出、氟化与浓缩；拿到即解锁核燃料段')

    event.create('research_notes_nuclear_thermal')
        .displayName('研究笔记·裂变热工')
        .tooltip('§7链式反应、慢化与热交换；拿到即解锁第一代裂变堆')

    event.create('research_notes_nuclear_reprocess')
        .displayName('研究笔记·乏燃料')
        .tooltip('§7溶解、萃取与钚的回收；拿到即解锁后处理与 MOX')

    event.create('research_notes_nuclear_beam')
        .displayName('研究笔记·束流')
        .tooltip('§7加速器、靶室与同位素嬗变；拿到即解锁 QMD 束流段')

    event.create('blank_blueprint')
        .displayName('空白蓝图')
        .tooltip('§7放入研究枢纽，配合演算数据刻录蓝图')

    // 蓝图成品
    // id 沿用 blueprint_steam：旧存档与配方引用不变，蒸汽时代已并入机械时代
    event.create('blueprint_steam')
        .displayName('蓝图·机械')
        .tooltip('§7用于合成研究阵列控制器与升级模块')

    event.create('blueprint_ember')
        .displayName('蓝图·余烬熔炉')
        .tooltip('§7用于合成升级模块')

    event.create('blueprint_radiance')
        .displayName('蓝图·星辉观测')
        .tooltip('§7用于合成升级模块')

    event.create('blueprint_end')
        .displayName('蓝图·终界门')
        .tooltip('§7用于合成升级模块')
})
