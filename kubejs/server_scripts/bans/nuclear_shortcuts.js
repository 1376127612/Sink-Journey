// ============================================================
// 核电 —— 收掉绕过整条燃料链的捷径
// ------------------------------------------------------------
// 设计说明：kubejs/docs/NUCLEAR_LINE.md §8
//
//   1. NC 碎石机的锆与铍两条
//      闪长岩 → 锆粉 ×2、安山岩 → 铍粉 ×2。锆是本包电解锆的产品（ZrCl4 熔盐电解），
//      铍是 T8 的金属；这两条一留，燃料包的包壳与反射体就都不需要产线了。
//      注意：同一条配方还顺手出萤石粉，而萤石粉是氢氟酸的原料——所以 P6 的 HF
//      配方已经改成吃 `c:dusts/fluorite`（Mek 的萤石），不再依赖这条碎石副产。
//
//   2. QMD 的矿石浸出机
//      400 tick / 50 FE/t 就能把原矿浸成溶液，等于给全包开了一条零门槛的湿法捷径。
//   3. IU 铀线四台
//      不在这里删：它们已经由 era.nuclear.fuel 阶段锁拦住（config/astages）。
//
// 不动的：NC 离心机的同位素分离（浓缩的唯一入口）、NC 自己的热工内件配方。
// ============================================================

ServerEvents.recipes(event => {
    const ROCK_CRUSHER = [
        'nuclearcraftneohaul:rock_crusher/zirconium_dust',
        'nuclearcraftneohaul:rock_crusher/beryllium_dust'
    ]

    for (const id of ROCK_CRUSHER) {
        event.remove({ id: id })
    }

    event.remove({ type: 'qmd:ore_leacher' })

    console.info('[核电] 捷径已封：NC 碎石机 2 条（锆/铍）、QMD 矿石浸出机全部配方')
})
