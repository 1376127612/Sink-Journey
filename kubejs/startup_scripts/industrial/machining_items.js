// ============================================================
// 精密加工 —— 零件与半成品注册（startup）
// ------------------------------------------------------------
// 只注册物品，不做配方。设计说明：kubejs/docs/PRECISION_MACHINING.md
//
// 物品分三种身份，配方里靠"状态"串成工艺链，不靠隐藏的 NBT：
//   坯料 / 半成品     _blank       粗车、粗铣、铣型面之后的件，留有余量
//   淬硬件           _hardened    热处理炉出来的件，只能上磨床
//   成品                          装配线、核电、光刻的输入
//
// 例：轴坯（车）→ 传动轴；轴承圈坯（车）→ 淬硬轴承圈（热处理）→ 轴承组（磨）
//
// 其余物料全部复用现有合金块与 IU 锭/板，所以本章**不新增任何金属**。
// 改完本文件要**完全重启**。
// ============================================================

StartupEvents.registry('item', event => {
    // ---- 车床：回转体 ----
    event.create('shaft_blank')
        .displayName('轴坯')
        .tooltip('§7粗车过的回转体，两端留了顶针孔与 2–3 mm 余量；再车一刀或直接调质')

    event.create('shaft')
        .displayName('传动轴')
        .tooltip('§7精车到 IT7 的回转体：泵、风机、轧机的输入')

    event.create('flange_blank')
        .displayName('法兰坯')
        .tooltip('§7车出端面与外圆，螺栓孔还没钻——下一道是铣床的钻镗')

    event.create('flange')
        .displayName('法兰')
        .tooltip('§7带螺栓孔与密封面的连接件：反应堆、热交换器、塔器都用它')

    event.create('control_rod_blank')
        .displayName('控制棒坯')
        .tooltip('§7车出外圆与螺纹的铪/锆棒，配合面还没磨')

    event.create('control_rod')
        .displayName('控制棒')
        .tooltip('§7磨到 IT6 的铪/锆控制棒；进堆前还要过屏蔽与驱动件')

    // ---- 铣床：平面与型腔 ----
    event.create('housing_blank')
        .displayName('壳体毛坯')
        .tooltip('§7铣出基准面与外形，型腔与键槽留给下一道')

    event.create('housing')
        .displayName('机架壳体')
        .tooltip('§7带安装面与轴承座的箱体：机床、压缩机、泵的骨架')

    event.create('blade_blank')
        .displayName('叶片半成品')
        .tooltip('§7铣出型面、留了叶根与榫头余量；钛与因科镍的叶片都要过这一道')

    event.create('blade_hardened')
        .displayName('淬硬叶片')
        .tooltip('§7调质/时效后的叶片，只能磨——车铣在 HRC 45 以上就啃不动了')

    event.create('turbine_blade')
        .displayName('涡轮叶片')
        .tooltip('§7磨到 IT6、Ra 0.4 的叶根与榫头：涡轮与压缩机的核心件')

    // ---- 磨床：淬硬件的配合面 ----
    event.create('bearing_race_blank')
        .displayName('轴承圈坯')
        .tooltip('§7车好的内外圈，还软，等着淬火')

    event.create('bearing_race_hardened')
        .displayName('淬硬轴承圈')
        .tooltip('§7淬火加回火后的圈，变形要靠磨修正')

    event.create('bearing_set')
        .displayName('轴承组')
        .tooltip('§7内外圆磨到 IT5、Ra 0.2 的成套轴承；一切旋转机械的消耗件')

    event.create('guide_rail')
        .displayName('导轨')
        .tooltip('§7渗碳或氮化后磨出来的导向面：光刻台与加工中心都吃它')

    event.create('gauge')
        .displayName('量规')
        .tooltip('§7磨到 IT4 的检具：没有它就没有公差，高精度件的前置')

    // ---- 热处理后的中间态（P2 补：轴、导轨、量规都要先淬硬/渗碳/氮化才能磨） ----
    event.create('shaft_hardened')
        .displayName('淬硬轴')
        .tooltip('§7调质后的轴，弯曲与变形要靠磨修正；不磨的轴装不进轴承')

    event.create('rail_hardened')
        .displayName('渗碳导轨')
        .tooltip('§7渗碳淬火后的导轨：表面硬、心部韧，磨量只剩 0.1–0.3 mm')

    event.create('gauge_hardened')
        .displayName('氮化量规坯')
        .tooltip('§7氮化后的量规坯：变形极小，磨完就是检具')

    // ---- 加工中心：一次装夹的高精度件 ----
    event.create('machined_precision_part')
        .displayName('精密加工件')
        .tooltip('§7车铣磨在同一个基准上一次做完的复杂件；核电的涡轮与热交换器控制器吃它')

    console.info('[加工] 零件与半成品已注册：车 6 / 铣 5 / 磨 5 / 热处理中间态 3 / 高精度件 1')
})
