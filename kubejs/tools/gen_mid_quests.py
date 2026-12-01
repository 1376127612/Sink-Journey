# -*- coding: utf-8 -*-
"""中期中段三章的生成器：实用设备（EXU）→ 实用拓展（AA）→ 彩虹发电（毕业支线）。

设计表在 `mid_design.py`，坐标由 `l2_layout.place` 按依赖树算，不手填。
本脚本做五件事：

  1. 建/重写三章的 snbt（章节头 + 格子）；
  2. 把「第一小步 → 实用设备 → 实用拓展 → 高级电力」的排位与入口改到位
     （高级机壳 139 的入口从二阶收口改指 AA 的充能水晶）；
  3. 往 `lang/zh_cn.snbt` 写章节名与文案（先删旧条目，可重复跑）；
  4. 校验：id 不与别章撞、跨章依赖的出口 id 确实存在；
  5. 打印每章格数与交叉检查结果。

用法：
    python kubejs/tools/gen_mid_quests.py
"""
import io
import os
import re
import sys

NL = chr(10)
CRLF = chr(13) + chr(10)
CH_DIR = "config/ftbquests/quests/chapters"
LANG = "config/ftbquests/quests/lang/zh_cn.snbt"

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from l2_layout import place, crossings  # noqa: E402
from mid_design import (CHAPTERS, CHAPTER_CELLS, GROUP, REORDER,  # noqa: E402
                        L3_ENTRY, AA_EXIT)

HEAD = """{
\tdefault_hide_dependency_lines: false
\tdefault_quest_shape: ""
\tfilename: "%(filename)s"
\tgroup: "%(group)s"
\ticon: {
\t\tid: "%(icon)s"
\t}
\tid: "%(id)s"
\timages: [ ]
\torder_index: %(order_index)d
\tquest_links: [ ]
\tquests: [
%(body)s
\t]
}
"""


def placed(design, name):
    pos = place(design)
    bad = crossings(design, pos)
    if bad:
        raise SystemExit("!! %s 有 %d 处依赖线交叉：%s" % (name, len(bad), bad[:3]))
    return [(c[0], c[1], c[2], c[3], pos[c[0]][0], pos[c[0]][1]) + tuple(c[6:])
            for c in design]


def render(cell):
    key, qid, tid, deps, x, y, item, count, shape, title, sub, desc = cell
    out = ["\t\t{"]
    out.append("\t\t\tdependencies: [%s]" % ", ".join('"%s"' % d for d in deps))
    out.append("\t\t\ticon: {")
    out.append('\t\t\t\tid: "%s"' % item)
    out.append("\t\t\t}")
    out.append('\t\t\tid: "%s"' % qid)
    if shape:
        out.append('\t\t\tshape: "%s"' % shape)
    out.append("\t\t\ttasks: [{")
    out.append('\t\t\t\tid: "%s"' % tid)
    out.append('\t\t\t\titem: { count: %d, id: "%s" }' % (count, item))
    out.append('\t\t\t\ttype: "item"')
    out.append("\t\t\t}]")
    out.append("\t\t\tx: %.1fd" % x)
    out.append("\t\t\ty: %.1fd" % y)
    out.append("\t\t}")
    return NL.join(out)


def lang_block(entries):
    lines = []
    for qid, title, sub, desc in entries:
        lines.append("\tquest.%s.quest_desc: [" % qid)
        for d in desc:
            lines.append('\t\t"%s"' % d.replace('"', '\\"'))
        lines.append("\t]")
        lines.append('\tquest.%s.quest_subtitle: "%s"' % (qid, sub.replace('"', '\\"')))
        lines.append('\tquest.%s.title: "%s"' % (qid, title.replace('"', '\\"')))
    return lines


def strip_lang(text, ids):
    for qid in ids:
        while True:
            m = re.search(r"\n\tquest\.%s\.quest_desc: \[(?:.|\n)*?\n\t\]\n" % qid, text)
            if not m:
                break
            text = text[:m.start()] + "\n" + text[m.end():]
        text = re.sub(r"\n\tquest\.%s\.quest_subtitle: [^\n]*\n" % qid, "\n", text)
        text = re.sub(r"\n\tquest\.%s\.title: [^\n]*\n" % qid, "\n", text)
    return text


def existing(path):
    """章节文件里已有的格子：{id: icon}。FTB 首次加载新章节会重写 id，靠图标认回来。"""
    if not os.path.exists(path):
        return {}
    text = io.open(path, encoding="utf-8", newline="").read().replace(CRLF, NL)
    out = {}
    for block in text.split(NL + "\t\t{"):
        icon = re.search(r'icon: \{' + NL + r'\t\t\t\tid: "([^"]+)"', block)
        qid = re.search(NL + r'\t\t\tid: "([0-9A-F]{16})"', block)
        if icon and qid:
            out[qid.group(1)] = icon.group(1)
    return out


def sync_ids(design, path):
    """设计表的 id 在文件里找不到时，按图标把 FTB 改写过的 id 认回来。"""
    have = {qid: icon for qid, icon in existing(path).items()}
    by_icon = {}
    for qid, icon in have.items():
        by_icon.setdefault(icon, []).append(qid)
    resolved, aliases = {}, {}
    for cell in design:
        key, did, dtid, dep, x, y, item, count, shape, title, sub, desc = cell
        qid = did
        if did not in have:
            cands = [i for i in by_icon.get(item, []) if i not in resolved.values()]
            if cands:
                qid = sorted(cands)[0]
        resolved[key] = qid
        if qid != did:
            aliases[did] = qid
    return resolved, aliases


def other_ids(exclude):
    used = set()
    for name in os.listdir(CH_DIR):
        if name.endswith(".snbt") and name not in exclude:
            used |= set(re.findall(r'id: "([0-9A-F]{16})"',
                                   io.open(os.path.join(CH_DIR, name), encoding="utf-8").read()))
    return used


def set_order(chapter, order):
    path = os.path.join(CH_DIR, chapter + ".snbt")
    text = io.open(path, encoding="utf-8", newline="").read()
    crlf = CRLF in text
    new = re.sub(r"order_index: \d+", "order_index: %d" % order, text.replace(CRLF, NL), count=1)
    if new != text.replace(CRLF, NL):
        io.open(path, "w", encoding="utf-8", newline="").write(new.replace(NL, CRLF) if crlf else new)


def set_deps(chapter, qid, deps):
    path = os.path.join(CH_DIR, chapter + ".snbt")
    text = io.open(path, encoding="utf-8", newline="").read()
    crlf = CRLF in text
    text = text.replace(CRLF, NL)
    pat = re.compile(r'(\n\t\t\{\n\t\t\tdependencies: )\[[^\]]*\](?=(?:.|\n)*?\n\t\t\tid: "%s")' % qid)
    new, n = pat.subn(lambda m: m.group(1) + "[%s]" % ", ".join('"%s"' % d for d in deps), text)
    if n != 1:
        raise SystemExit("!! 改 %s 的入口失败（匹配 %d 处）" % (qid, n))
    io.open(path, "w", encoding="utf-8", newline="").write(new.replace(NL, CRLF) if crlf else new)


def main():
    files = {ch: ch + ".snbt" for ch in CHAPTERS}
    used = other_ids(set(files.values()))

    report, entries = [], []
    synced = {}
    for ch, meta in CHAPTERS.items():
        design = placed(CHAPTER_CELLS[ch], meta["title"])
        resolved, aliases = sync_ids(design, os.path.join(CH_DIR, files[ch]))
        synced.update(aliases)
        for cell in design:
            qid = resolved[cell[0]]
            if qid in used:
                raise SystemExit("!! id %s 已被别的章节占用" % qid)
            used.add(qid)
        keymap = {c[0]: resolved[c[0]] for c in design}
        cells = [(c[0], resolved[c[0]],
                  c[2] if resolved[c[0]] == c[1] else "%s%012X" % (c[2][:4], int(resolved[c[0]][4:], 16)),
                  [synced.get(keymap.get(d, d), keymap.get(d, d)) for d in c[3]]) + tuple(c[4:])
                 for c in design]
        body = NL.join(render(c) for c in cells)
        io.open(os.path.join(CH_DIR, files[ch]), "w", encoding="utf-8", newline="").write(
            (HEAD % dict(meta, filename=ch, group=GROUP, body=body)).replace(NL, CRLF))
        entries += [(c[1], c[9], c[10], c[11]) for c in cells]
        report.append("%s：%d 格%s" % (meta["title"], len(design),
                                       "，id 跟着图标找回 %d 格" % len(aliases) if aliases else ""))

    for ch, order in REORDER.items():
        set_order(ch, order)
    set_deps("5f0e0000000000a1", L3_ENTRY, [AA_EXIT])
    report.append("高级电力的入口改指 %s" % AA_EXIT)

    ids = [e[0] for e in entries]
    raw = io.open(LANG, encoding="utf-8", newline="").read()
    crlf = CRLF in raw
    text = strip_lang(raw.replace(CRLF, NL), ids)
    for chapter, meta in CHAPTERS.items():
        text = re.sub(NL + r'	chapter\.' + meta["id"] + r'\.title: [^' + NL + ']*', "", text)
    text = text.rstrip()
    assert text.endswith("}")
    text = text[:-1].rstrip() + NL + NL + NL.join(lang_block(entries))
    for chapter, meta in CHAPTERS.items():
        text += NL + '\tchapter.%s.title: "%s"' % (meta["id"], meta["title"])
    text += NL + "}" + NL
    io.open(LANG, "w", encoding="utf-8", newline="").write(text.replace(NL, CRLF) if crlf else text)

    print(NL.join(report))


if __name__ == "__main__":
    main()
