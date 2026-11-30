// ============================================================
// 匠魂旧物品迁移：把老存档里的匠魂钴/钢换算成包内统一 id
// ============================================================
//
// 背景：`kubejs/data/oei/replacements/tconstruct_*.json` 把匠魂的钴锭/钴粒/粗钴/钢锭
// 在配方、进度、掉落里换成了 IU 那一颗，但**已经躺在箱子里的旧物品不会被换**。
// 这里只补一条 1:1 的无序合成，让旧物品还能花掉；新物品不会从这里产出，
// 因为配方与浇铸产出都已经指向 IU 了。
//
// 口径与取舍写在 kubejs/docs/TICON_INTEGRATION.md §4。
// ============================================================

ServerEvents.recipes(event => {
    var MIGRATE = [
        ['tconstruct:cobalt_ingot', 'industrialupgrade:itemingots/cobalt_ingot'],
        ['tconstruct:cobalt_nugget', 'industrialupgrade:nugget/cobalt'],
        ['tconstruct:steel_ingot', 'industrialupgrade:itemingots/steel_ingot']
    ]

    MIGRATE.forEach(function (pair) {
        event.shapeless(pair[1], [pair[0]]).id('kubejs:ticon_migrate/' + pair[0].split(':')[1])
    })

    console.info('[匠魂迁移] 已挂 ' + MIGRATE.length + ' 条 1:1 兑换（钴锭 / 钴粒 / 钢锭）')
})
