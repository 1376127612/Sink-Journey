// ============================================================
// 末影之眼：工作台 -> 气动压力室
// ------------------------------------------------------------
// 末影之眼是开末地门的钥匙，原来一张 2x2 的工作台配方就能搓。
// 这里把合成表整条删掉，改由压力室在 3.0 bar 下压出来：
// 末影珍珠 + 烈焰粉，一次一颗，和原配方的料一样，只是必须有压力。
//
// 压力门槛压在 3.0 bar：比压缩铁的 2.0 bar 高一档，进末地之前
// 手上得先有一台能稳压的压力室（压缩铁那条线见 create/compressed_iron.js）。
//
// 走 ServerEvents.recipes，/reload 生效。
// ============================================================

ServerEvents.recipes(event => {
    event.remove({ id: 'minecraft:ender_eye' })
    event.remove({ output: 'minecraft:ender_eye' })

    event.custom({
        type: 'pneumaticcraft:pressure_chamber',
        inputs: [
            { item: 'minecraft:ender_pearl', count: 1 },
            { item: 'minecraft:blaze_powder', count: 1 }
        ],
        pressure: 3.0,
        results: [{ count: 1, id: 'minecraft:ender_eye' }]
    }).id('kubejs:pressure_chamber/ender_eye')

    console.info('[末影之眼] 工作台配方已删除，改由压力室 3.0 bar 压制')
})
