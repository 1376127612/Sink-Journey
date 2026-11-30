// ============================================================
// 溯洄研究系统 —— 研究终端（P4）
// 位置：kubejs/server_scripts/research_core/terminal.js
// ------------------------------------------------------------
// 两条通道，互为兜底：
//   1) LDLib2 方块界面：LDLib2UI.block('sink_research_terminal', ...) + openBlockUI
//      （LDLib 的 KubeJS 绑定是官方插件，但界面搭建 API 没有文档，用 try 包住）
//   2) 聊天版：/research tree、/research need <物品>，零依赖、一定可用
//
// 本文件自带图加载（KubeJS 每个脚本独立作用域），禁止 const/let。
// ============================================================

var SRT_DIR = 'kubejs/config/sinkresearch/'
var SRT_NODES = {}
var SRT_ORDER = []
var SRT_UI_ID = 'sink_research_terminal'

// ---- 图加载 ------------------------------------------------

var SRT_readJson = function (path) {
    var text = ''
    try {
        text = String(JsonIO.readString(path))
    } catch (e1) {
        try {
            var P = Java.loadClass('java.nio.file.Path')
            text = String(JsonIO.readString(P.of(path)))
        } catch (e2) {
            return null
        }
    }
    try {
        var o = JSON.parse(text)
        if (o) return o
    } catch (e) { }
    return null
}

var SRT_load = function () {
    SRT_NODES = {}
    SRT_ORDER = []
    var man = SRT_readJson(SRT_DIR + 'manifest.json')
    if (!man || !man.pages) return
    for (var i = 0; i < man.pages.length; i++) {
        var page = SRT_readJson(SRT_DIR + String(man.pages[i]))
        if (!page || !page.nodes) continue
        for (var k = 0; k < page.nodes.length; k++) {
            var n = page.nodes[k]
            SRT_NODES[String(n.id)] = n
            SRT_ORDER.push(String(n.id))
        }
    }
}
SRT_load()

var SRT_unlocks = function (server) {
    var set = {}
    try {
        var raw = String(server.persistentData.getString('sinkresearch.unlocks') || '')
        if (raw.length > 0) {
            var parts = raw.split(',')
            for (var i = 0; i < parts.length; i++) if (parts[i].length > 0) set[parts[i]] = true
        }
    } catch (e) { }
    return set
}

var SRT_done = function (node, unlocks) {
    var keys = node.unlock || []
    if (keys.length === 0) return true
    for (var i = 0; i < keys.length; i++) if (unlocks[String(keys[i])]) return true
    return false
}

var SRT_ready = function (node, unlocks) {
    var req = node.requires || {}
    var children = req.or || req.and || []
    if (children.length === 0) return true
    var op = req.or ? 'or' : 'and'
    if (op === 'or') {
        for (var i = 0; i < children.length; i++) {
            var c = SRT_NODES[String(children[i])]
            if (c && SRT_done(c, unlocks)) return true
        }
        return false
    }
    for (var k = 0; k < children.length; k++) {
        var d = SRT_NODES[String(children[k])]
        if (!d || !SRT_done(d, unlocks)) return false
    }
    return true
}

var SRT_costLine = function (node) {
    var out = []
    var inputs = node.inputs || {}
    var items = inputs.items || []
    for (var i = 0; i < items.length; i++) out.push(items[i].id + '×' + items[i].count)
    var fluids = inputs.fluids || []
    for (var k = 0; k < fluids.length; k++) out.push(fluids[k].id + ' ' + fluids[k].amount + 'mB')
    if (inputs.energy) out.push('FE ' + inputs.energy)
    if (inputs.compute) out.push('算力占用 ' + inputs.compute)
    if (node.tier) out.push('研究等级 ' + node.tier)
    if (node.duration) out.push('基础 ' + Math.round(Number(node.duration) / 20) + 's')
    if (node.kind === 'milestone') out.push('§d[里程碑] ' + (node.trigger ? JSON.stringify(node.trigger) : ''))
    return out.join(' §7/ ')
}

var SRT_nodeNameKey = (node) => 'research.node.' + String(node.id).split(':').pop() + '.name'

var SRT_lines = function (server) {
    var unlocks = SRT_unlocks(server)
    var rows = []
    var done = 0
    for (var i = 0; i < SRT_ORDER.length; i++) {
        var n = SRT_NODES[SRT_ORDER[i]]
        var isDone = SRT_done(n, unlocks)
        var ready = SRT_ready(n, unlocks)
        if (isDone) done++
        rows.push({
            mark: isDone ? '§a✔' : (ready ? '§e▶' : '§7✘'),
            node: n
        })
    }
    var head = '§b研究树 §7(' + done + '/' + SRT_ORDER.length + ' 已完成)'
    return { head: head, rows: rows, done: done, total: SRT_ORDER.length }
}

// ---- 状态推送（客户端界面用这份，不再自己读存档） -------------
// 打开终端时把"解锁集合 + 正在跑的研究"塞进一个 CompoundTag 发给客户端：
//   channel: sinkresearch:state
//   unlocks: "era.kinetic,era.steam"
//   running: "sink:ember_notes|x_y_z|剩余毫秒|总毫秒|占用算力;..."
// 同一个连接上的包是 FIFO，所以先发状态再 openBlockUI，客户端建界面时已经拿到了。
// 客户端拿不到（旧客户端/发送失败）会退回自己读 persistentData 的老路径。

var SRT_STATE_CHANNEL = 'sinkresearch:state'
var SRT_JOB_TTL_MS = 30000

var SRT_runningList = function (server) {
    var out = []
    try {
        var idx = String(server.persistentData.getString('sinkresearch.net.index') || '')
        if (idx.length === 0) return out
        var now = Date.now()
        var tokens = idx.split(';')
        for (var i = 0; i < tokens.length; i++) {
            var tok = String(tokens[i])
            if (tok.length === 0) continue
            var raw = ''
            try {
                raw = String(server.persistentData.getString('sinkresearch.jobs.' + tok) || '')
            } catch (e0) { continue }
            if (raw.length === 0) continue
            var jobs = null
            try { jobs = JSON.parse(raw) } catch (e1) { continue }
            if (!jobs) continue
            for (var k in jobs) {
                var entry = jobs[k]
                var hb = (typeof entry === 'number') ? Number(entry) : Number((entry && entry.ts) || 0)
                if (!hb || now - hb > SRT_JOB_TTL_MS) continue
                var recipeId = (entry && entry.node) ? String(entry.node) : ''
                var node = null
                for (var d = 0; d < SRT_ORDER.length; d++) {
                    var cand = SRT_NODES[SRT_ORDER[d]]
                    if (cand && String(cand.recipe_id || '') === recipeId) { node = cand; break }
                }
                var start = (entry && entry.start) ? Number(entry.start) : hb
                // 实际时长按开工时写下的 ticks 算（空闲算力会把它缩短），老存档没有 ticks 才退回节点基础时长
                var totalMs = 0
                if (entry && Number(entry.ticks) > 0) totalMs = Number(entry.ticks) * 50
                else if (node) totalMs = Number(node.duration || 0) * 50
                var left = totalMs > 0 ? Math.max(0, totalMs - (now - start)) : -1
                var compute = Number(entry && entry.compute) || (node && node.inputs ? Number(node.inputs.compute) || 0 : 0)
                out.push((node ? String(node.id) : recipeId) + '|' + String(k) + '|' + left + '|' + totalMs + '|' + compute)
            }
        }
    } catch (e) { }
    return out
}

// 终端 16 格内最近的那个研究网络：算力 / 并发上限 / 在跑 / 占用 / 等级。
// 返回 "1|算力|并发|在跑|占用|等级" 或 "0"（没有网络）。数据形状同 network.js：
//   sinkresearch.net.index   -> "dim@x_y_z;..."
//   sinkresearch.net.<token> -> {"compute":n,"capacity":n,"stations":n,"ts":t}
var SRT_netLine = function (server, pos, dim) {
    try {
        if (!server || !pos) return ''
        var raw = String(server.persistentData.getString('sinkresearch.net.index') || '')
        if (raw.length === 0) return '0'
        var best = null
        var bestD = 16 * 16
        var list = raw.split(';')
        for (var i = 0; i < list.length; i++) {
            var tok = String(list[i])
            if (tok.length === 0) continue
            var tokDim = 'minecraft:overworld'
            var at = tok.indexOf('@')
            var coords = tok
            if (at >= 0) {
                tokDim = tok.substring(0, at)
                coords = tok.substring(at + 1)
            }
            if (dim && String(dim) !== tokDim) continue
            var p = coords.split('_')
            if (p.length < 3) continue
            var dx = Number(p[0]) - pos.getX()
            var dy = Number(p[1]) - pos.getY()
            var dz = Number(p[2]) - pos.getZ()
            var d = dx * dx + dy * dy + dz * dz
            if (d > bestD) continue
            var state = ''
            try {
                state = String(server.persistentData.getString('sinkresearch.net.' + tok) || '')
            } catch (e0) { continue }
            if (state.length === 0) continue
            var info = null
            try { info = JSON.parse(state) } catch (e1) { continue }
            if (!info) continue
            bestD = d
            best = {
                token: tok,
                compute: Number(info.compute) || 0,
                capacity: Number(info.capacity) || 0,
                grade: Number(info.grade) || 0
            }
        }
        if (!best) return '0'
        var running = 0
        var reserved = 0
        try {
            var jraw = String(server.persistentData.getString('sinkresearch.jobs.' + best.token) || '')
            if (jraw.length > 0) {
                var jobs = JSON.parse(jraw)
                var now = Date.now()
                for (var k in jobs) {
                    var entry = jobs[k]
                    var hb = (typeof entry === 'number') ? Number(entry) : Number((entry && entry.ts) || 0)
                    if (!hb || now - hb > SRT_JOB_TTL_MS) continue
                    running++
                    reserved += Number(entry && entry.compute) || 1
                }
            }
        } catch (e2) { }
        return '1|' + best.compute + '|' + best.capacity + '|' + running + '|' + reserved + '|' + best.grade
    } catch (e) {
        return ''
    }
}

// 每个节点的状态由服务端算好（terminal_ui.js 不再自己判 requires 的 and/or）：
//   states: "sink:notes_primitive=done;sink:blueprint_mechanical=ready;..."
var SRT_stateList = function (unlocks) {
    var out = []
    for (var i = 0; i < SRT_ORDER.length; i++) {
        var node = SRT_NODES[SRT_ORDER[i]]
        if (!node) continue
        var st = 'locked'
        if (SRT_done(node, unlocks)) st = 'done'
        else if (SRT_ready(node, unlocks)) st = 'ready'
        out.push(String(node.id) + '=' + st)
    }
    return out.join(';')
}

var SRT_stateTag = function (server, pos, dim) {
    var Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    var tag = new Tag()
    try { tag.putString('unlocks', Object.keys(SRT_unlocks(server)).join(',')) } catch (e) { }
    try { tag.putString('states', SRT_stateList(SRT_unlocks(server))) } catch (e) { }
    try { tag.putString('running', SRT_runningList(server).join(';')) } catch (e) { }
    try { tag.putString('net', SRT_netLine(server, pos, dim)) } catch (e) { }
    try { tag.putLong('gen', Date.now()) } catch (e) { }
    return tag
}

// ---- 聊天版终端 ---------------------------------------------

ServerEvents.commandRegistry(function (event) {
    var Commands = event.commands
    var root = Commands.literal('research')
        .requires(function (src) { return src.hasPermission(0) })

    root.then(Commands.literal('tree').executes(function (ctx) {
        var src = ctx.getSource()
        var data = SRT_lines(src.getServer())
        src.sendSystemMessage(Text.of(data.head))
        for (var i = 0; i < data.rows.length; i++) {
            var row = data.rows[i]
            // 名字走 lang 的 research.node.<短 id>.name，客户端各自翻译
            var line = Text.of(row.mark + ' ')
            try {
                line.append(Text.translatable(SRT_nodeNameKey(row.node)))
            } catch (e) {
                line.append(Text.of(String(row.node.id)))
            }
            line.append(Text.of(' §7(' + row.node.era + ')'))
            src.sendSystemMessage(line)
        }
        src.sendSystemMessage(Text.of('§7/research need <物品id> 查某个产物还差什么'))

        // 玩家站在哪个网络旁边，就在这里告诉他能开什么：算力/并发是拒绝开工的两个硬门槛
        var pos = null
        var dim = ''
        try {
            pos = src.player.blockPosition()
            dim = String(src.player.level.dimension)
        } catch (ePos) { pos = null }
        if (pos) {
            var netLine = SRT_netLine(src.getServer(), pos, dim)
            if (!netLine || netLine === '0') {
                src.sendSystemMessage(Text.of('§c[研究网络] §7站在离网络中心 16 格内才能给研究站供网'))
            } else {
                var nf = netLine.split('|')
                var supply = Number(nf[1]) || 0
                var reserved = Number(nf[4]) || 0
                var grade = Number(nf[5]) || 0
                src.sendSystemMessage(Text.of('§b[研究网络] §7算力 空闲 §f' + (supply - reserved) +
                    '§7/供给 §f' + supply + ' §7· 等级 §f' + grade +
                    ' §7· 并发 §f' + nf[3] + '/' + (Number(nf[2]) > 0 ? nf[2] : 1)))
            }
        }
        return 1
    }))

    root.then(Commands.literal('need')
        .then(Commands.argument('target', event.arguments.STRING.create(event))
            .executes(function (ctx) {
                var src = ctx.getSource()
                var target = String(event.arguments.STRING.getResult(ctx, 'target'))
                var unlocks = SRT_unlocks(src.getServer())
                var found = false
                for (var i = 0; i < SRT_ORDER.length; i++) {
                    var n = SRT_NODES[SRT_ORDER[i]]
                    var outs = (n.outputs || {}).items || []
                    var hit = false
                    for (var k = 0; k < outs.length; k++) if (String(outs[k].id) === target) hit = true
                    var keys = n.unlock || []
                    for (var m = 0; m < keys.length; m++) if (String(keys[m]).indexOf(target) >= 0) hit = true
                    if (!hit) continue
                    found = true
                    src.sendSystemMessage(Text.of('§b' + n.id + ' §7(' + (SRT_done(n, unlocks) ? '§a已完成§7)' : '§c未完成§7)')))
                    src.sendSystemMessage(Text.of(' §7成本: ' + SRT_costLine(n)))
                    var req = (n.requires || {}).and || (n.requires || {}).or || []
                    if (req.length > 0) src.sendSystemMessage(Text.of(' §7前置: ' + req.join(', ')))
                }
                if (!found) src.sendSystemMessage(Text.of('§7没有节点产出/解锁 ' + target))
                return 1
            })))

    event.register(root)
})

// ---- LDLib2 方块界面（失败只打日志，不影响游戏） ---------------

var SRT_buildText = function (server) {
    var d = SRT_lines(server)
    var all = [d.head]
    for (var i = 0; i < d.rows.length; i++) all.push(d.rows[i].mark + ' §f' + d.rows[i].node.id + ' §7(' + d.rows[i].node.era + ')')
    return all.join('\n')
}

try {
    LDLib2UI.block(SRT_UI_ID, function (ev) {
        try {
            var Label = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.elements.Label')
            var UI = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.UI')
            var ModularUI = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.ModularUI')
            var label = new Label()
            try { label.setText(Text.of(SRT_buildText(ev.player.level.server))) } catch (e1) {
                label.setValue(Text.of(SRT_buildText(ev.player.level.server)))
            }
            ev.modularUI = ModularUI.of(UI.of(label), ev.player)
        } catch (e) {
            console.error('[SRT] 构建终端界面失败: ' + e)
        }
    })
    console.info('[SRT] 已注册 LDLib2 方块界面 ' + SRT_UI_ID)
} catch (e) {
    console.error('[SRT] LDLib2UI 注册失败（界面不可用，聊天版仍可用）: ' + e)
}

BlockEvents.rightClicked('kubejs:research_terminal', function (event) {
    var player = event.player
    if (!player) return
    // 先发状态再开界面（同一连接 FIFO，客户端建界面时已经有数据）
    try {
        var srv = null
        try { srv = player.level.server } catch (eSrv) { srv = null }
        var dim = ''
        try { dim = String(event.level.dimension) } catch (eDim) { dim = '' }
        if (srv) player.sendData(SRT_STATE_CHANNEL, SRT_stateTag(srv, event.block.pos, dim))
    } catch (eState) {
        console.warn('[SRT] 状态推送失败（客户端会退回本地读取）: ' + eState)
    }
    try {
        var Types = Java.loadClass('com.lowdragmc.lowdraglib2.integration.kjs.ui.LDKJSMenuTypes')
        var opened = Types.openBlockUI(player, event.block.pos, SRT_UI_ID)
        if (!opened) {
            player.tell(Text.of('§7终端界面未就绪，请用 §e/research tree'))
        }
    } catch (e) {
        player.tell(Text.of('§7终端界面不可用，请用 §e/research tree'))
        console.warn('[SRT] openBlockUI 失败: ' + e)
    }
})

// ---- 终端方块配方 -------------------------------------------

ServerEvents.recipes(function (event) {
    event.shaped('kubejs:research_terminal', [
        'BSB',
        'SCS',
        'BSB'
    ], {
        B: 'create:brass_sheet',
        S: 'minecraft:glass_pane',
        C: 'kubejs:blank_blueprint'
    }).id('kubejs:sink_research/research_terminal')
})
