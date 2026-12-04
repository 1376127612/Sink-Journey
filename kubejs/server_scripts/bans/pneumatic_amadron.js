// ============================================================
// 亚马龙（Amadron）：整条封禁
// ------------------------------------------------------------
// 理由：
//   1. 常驻报价里有 `oil_to_emerald` / `emerald_to_oil` 一对双向兑换，
//      等于在石油线旁边开了一个"卖原油换绿宝石、绿宝石换原油"的口子，
//      把"原油只能来自油脉/气动油湖、馏分只走精馏塔"这条口径架空了。
//      柴油 / 煤油 / 汽油 / LPG / 润滑油那几条同理（都是 `*_to_emerald`），
//      而且它们按流体 id 写死，OEF 统一之后照样能换。
//   2. 报价是无人机配送、没有机器和时间成本，等于一台不限量的远程合成台。
//
// 处理：
//   - 删掉全部 `pneumaticcraft:amadron` 配方（13 条报价，村民页那几条也在里面），
//     平板界面上一条都不会剩。
//   - 删掉亚马龙平板自己的合成表：没有平板就进不去界面。
//   - JEI 里把平板隐藏，见 client_scripts/bans/pneumatic_amadron_jei.js。
//
// 不动的：气压村民（Pressure Mechanic）的绿宝石交易。那条由
//   config/pneumaticcraft-common.toml 的 `[villagers] mechanic_trades = "ALL"` 控制，
//   PCB 蓝图只能从村民手里买 —— 别把它一起关了，否则电路板线直接断掉。
//
// 走 ServerEvents.recipes，/reload 生效。
// ============================================================

ServerEvents.recipes(event => {
    event.remove({ type: 'pneumaticcraft:amadron' })
    event.remove({ id: 'pneumaticcraft:amadron_tablet' })

    console.info('[亚马龙] 已封禁：全部报价 + 平板合成表')
})
