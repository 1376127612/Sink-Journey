// ============================================================
// 村民：解禁出现，但交易照旧封死
// ------------------------------------------------------------
// 2026-12-04 改版（作者要求"村民交易ban掉，但村民解禁"）：
//   1. 删掉原来的 EntityEvents.spawned 拦截 —— 天然生成、村庄结构、
//      繁殖、刷怪蛋出来的村民都能正常存在了，村庄里有人住。
//   2. 交易仍然打不开：右键村民时取消交互，交易界面根本不会创建。
//      村民只是"人"，不是"商店"。
//   3. 例外：命名牌与拴绳放行，否则村民连名字都起不了、也牵不走。
//
// 连带后果（都是有意的）：
//   - 原版各职业交易、气压村民（Pressure Mechanic）的绿宝石交易全部作废。
//   - PCB 蓝图原本只能从气压村民 / 亚马龙买；亚马龙已封（bans/pneumatic_amadron.js），
//     这里再封交易之后就彻底没来源了，所以改由机械研究台刻录：
//     server_scripts/research/pneumatic_gate.js。别只删这一条而不管蓝图。
//
// 只针对 minecraft:villager；流浪商人、僵尸村民不受影响。
// ============================================================

ItemEvents.entityInteracted(event => {
    if (event.target.type != 'minecraft:villager') return

    const held = event.item
    if (held && (String(held.id) == 'minecraft:name_tag' || String(held.id) == 'minecraft:lead')) return

    event.cancel()
})
