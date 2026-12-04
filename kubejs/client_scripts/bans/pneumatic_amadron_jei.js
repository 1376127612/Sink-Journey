// ============================================================
// 在 JEI 中隐藏亚马龙平板
// （与服务端 server_scripts/bans/pneumatic_amadron.js 配套）
//
// 平板已经不能合成、里面也没有任何报价，留在 JEI 里只会让人去找它。
// 只影响 JEI 展示：存档里已有的平板照旧能拿在手上，只是打开是空列表。
// ============================================================

RecipeViewerEvents.removeEntriesCompletely('item', event => {
    event.remove('pneumaticcraft:amadron_tablet')
})
