// ============================================================
// 溯洄研究系统 —— 计算中心（多方块计算机，P7）
// 位置：kubejs/startup_scripts/research_core/computation_startup.js
// ------------------------------------------------------------
// 单方块计算机不再给网络供算力，它们是多方块计算中心里的"计算核心"。
// 计算中心成型后才把自己登记进 persistentData，网络中心扫描时只认登记表：
//
//   sinkresearch.comp.index          -> "dim@x_y_z;..."
//   sinkresearch.comp.<dim@x_y_z>    -> {"compute":n,"grade":n,"tier":n,"ts":t}
//
// tick 行为每 20 tick 心跳一次；成型判定用 countStructureBlocks(核心方块)：
// MMCR 文档明确"未成型返回 0"，所以不需要额外的状态 API。
//
// 本文件只在启动时加载，改它要重启游戏。禁止 const/let。
// ============================================================

var SRC_INDEX = 'sinkresearch.comp.index'
var SRC_PREFIX = 'sinkresearch.comp.'
var SRC_HEARTBEAT = 20
var SRC_TTL_MS = 15000

// 三档计算中心：核心方块放在结构里，算力/等级由机器本身决定。
var SRC_TIERS = [
    { id: 'computation_center_t1', core: 'kubejs:research_computer_basic', compute: 2, grade: 1, casing: 'mmcr:basic_casing' },
    { id: 'computation_center_t2', core: 'kubejs:research_computer_advanced', compute: 5, grade: 2, casing: 'industrialupgrade:blockresource/steel_block' },
    { id: 'computation_center_t3', core: 'kubejs:research_computer_elite', compute: 10, grade: 3, casing: 'industrialupgrade:blockresource/advanced_machine' }
]

var srcToken = (level, pos) => {
    var dim = 'minecraft:overworld'
    try { dim = String(level.dimension) } catch (e) { dim = 'minecraft:overworld' }
    return dim + '@' + pos.getX() + '_' + pos.getY() + '_' + pos.getZ()
}

var srcServerOf = (level) => {
    try {
        if (level.server) return level.server
        if (level.getServer) return level.getServer()
    } catch (e) { }
    return null
}

var srcReadIndex = (server) => {
    var out = []
    try {
        var raw = String(server.persistentData.getString(SRC_INDEX) || '')
        if (raw.length === 0) return out
        var parts = raw.split(';')
        for (var i = 0; i < parts.length; i++) if (parts[i].length > 0) out.push(parts[i])
    } catch (e) { }
    return out
}

var srcWriteIndex = (server, list) => {
    try { server.persistentData.putString(SRC_INDEX, list.join(';')) } catch (e) { }
}

var srcRegister = (server, token, tier) => {
    try {
        server.persistentData.putString(SRC_PREFIX + token, JSON.stringify({
            compute: tier.compute,
            grade: tier.grade,
            tier: tier.grade,
            ts: Date.now()
        }))
    } catch (e) {
        console.warn('[SRC] 写计算中心登记失败: ' + e)
        return
    }
    var index = srcReadIndex(server)
    if (index.indexOf(token) < 0) {
        index.push(token)
        srcWriteIndex(server, index)
        console.info('[SRC] 计算中心上线 ' + token + ' 算力=' + tier.compute + ' 等级=' + tier.grade)
    }
}

var srcUnregister = (server, token) => {
    try { server.persistentData.remove(SRC_PREFIX + token) } catch (e) { }
    var index = srcReadIndex(server)
    var next = []
    var hit = false
    for (var i = 0; i < index.length; i++) {
        if (index[i] === token) { hit = true; continue }
        next.push(index[i])
    }
    if (hit) {
        srcWriteIndex(server, next)
        console.info('[SRC] 计算中心下线 ' + token)
    }
}

var srcRegisterMachine = (event, api, tier) => {
    var machineId = 'sinkjourney:' + tier.id
    event.createMachine(machineId)
        .displayNameKey('machine.sinkjourney.' + tier.id)
        .appearance(tier.casing)
        .tickBehavior(behavior => {
            behavior.serverTick(ctx => {
                try {
                    // 控制器屏幕第一行：这台机器能给网络多少
                    ctx.screenText().append(
                        api.screenScope().CONTROLLER,
                        'sinkjourney:compute_info',
                        Text.literal('§b算力 §f+' + tier.compute + '   §b等级 §f' + tier.grade)
                    )
                } catch (e) { }

                if (!ctx.isDue(SRC_HEARTBEAT)) return
                try {
                    var level = ctx.level()
                    var server = srcServerOf(level)
                    if (!server) return
                    var pos = ctx.controllerPos()
                    var token = srcToken(level, pos)

                    var formed = false
                    try { formed = Number(ctx.countStructureBlocks(tier.core)) > 0 } catch (eForm) { formed = false }

                    if (formed) srcRegister(server, token, tier)
                    else srcUnregister(server, token)
                } catch (e) {
                    console.warn('[SRC] 心跳失败 ' + machineId + ': ' + e)
                }
            })
        })
        .register()

    // 控制器屏幕文案是静态的（算力/等级不随状态变），运行时也会刷一遍，
    // 这里注册一次保证刚放下、还没 tick 的机器也能看到。
    try {
        event.registerControllerScreenText(machineId, text => {
            text.append('controller', 'sinkjourney:compute_info',
                Text.literal('§b算力 §f+' + tier.compute + '   §b等级 §f' + tier.grade))
        })
    } catch (e) {
        console.warn('[SRC] 控制器文案注册失败 ' + machineId + ': ' + e)
    }

    console.info('[SRC] 已注册计算中心 ' + machineId + ' 算力=' + tier.compute + ' 等级=' + tier.grade)
}

MMCREvents.startup(event => {
    var api = event.getAPI()

    for (var i = 0; i < SRC_TIERS.length; i++) {
        // Rhino 的 var 会共享作用域，档位参数必须由工厂函数固定住
        srcRegisterMachine(event, api, SRC_TIERS[i])
    }
})
