"""温度档一致性检查（TEMPERATURE_TIERS.md 的守卫）。

    python kubejs/tools/lint_temperature.py

查四件事：

1. **同一张表处处一致**：Sink-Journey-Core 的 `heat/HeatTiers.java`、
   `startup_scripts/industrial/heat_sources.js` 的热源表，以及每个脚本里抄写的 `HEAT_SOURCES`
   （反应器 / 釜 / 热处理炉各一份）——档位、摄氏上限必须逐项对上，否则"配方写的温度"和
   "机器能到的温度"就是两套数；
2. 每个 `heat(℃)` 调用：温度不超过 6000 ℃，换算出来的档位有对应内件；
3. 配方里写死的 `sinkjourney:heat_source_*` 等级，都在 startup 脚本里注册过；
4. 输出"档位 × 配方数"分布表——这张表就是平衡性的体检报告：哪一档一条配方都没有，
   说明那一档的热源在游戏里没有存在意义。

只读脚本与 Java 源码，不改任何东西；不进游戏就能跑。
"""
from __future__ import annotations

import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KUBEJS = os.path.join(ROOT, 'kubejs')
JAVA = os.path.join(ROOT, 'Sink-Journey-Core', 'src', 'main', 'java',
                    'com', 'vbiafe', 'sjcore', 'heat', 'HeatTiers.java')
SOURCES_JS = os.path.join(KUBEJS, 'startup_scripts', 'industrial', 'heat_sources.js')
TEXTURE_DIR = os.path.join(KUBEJS, 'assets', 'kubejs', 'textures', 'block', 'heat_source')

MAX_CELSIUS = 6000

errors: list[str] = []
notes: list[str] = []


def java_tiers():
    """从 HeatTiers.java 取 (档位, 摄氏上限)。"""
    text = open(JAVA, encoding='utf-8').read()
    out = []
    for tier in range(6):
        match = re.search(r'public static final int T%d = (\d+);' % tier, text)
        if not match:
            errors.append('HeatTiers.java 里找不到 T%d' % tier)
            continue
        out.append((tier, int(match.group(1))))
    return out


def sources_js_tiers():
    """从 heat_sources.js 的 SOURCES 表取 (id, 档位, 方块, ℃)。"""
    text = open(SOURCES_JS, encoding='utf-8').read()
    match = re.search(r'const SOURCES = \[(.*?)\n    \]', text, re.S)
    if not match:
        errors.append('heat_sources.js 里找不到 SOURCES 表')
        return []
    rows = re.findall(r"\[\s*'([a-z_]+)',\s*(\d+),\s*'([a-z0-9_:]+)',\s*(\d+)\s*\]",
                      match.group(1))
    return [(name, int(priority), block, int(celsius)) for name, priority, block, celsius in rows]


def heat_tables():
    """所有脚本里抄写的 HEAT_SOURCES 表：(文件名, [(id, ℃)])。

    这张表在每个用到 heat(℃) 的脚本里各有一份（KubeJS 的脚本之间不共享顶层常量），
    所以必须逐个核对——抄漏一档就是"配方要求比机器低"，静默放行。
    """
    out = []
    for path in script_files():
        text = open(path, encoding='utf-8').read()
        if 'const HEAT_SOURCES = [' not in text:
            continue
        match = re.search(r'const HEAT_SOURCES = \[(.*?)\n    \]', text, re.S)
        if not match:
            errors.append('%s 里的 HEAT_SOURCES 表读不出来' % os.path.relpath(path, ROOT))
            continue
        rows = re.findall(r"\[\s*'([a-z_]+)',\s*(\d+)\s*\]", match.group(1))
        out.append((os.path.relpath(path, ROOT), [(name, int(c)) for name, c in rows]))
    return out


def tier_of(celsius, table):
    for name, cap in table:
        if cap >= celsius:
            return name
    return None


def check_tables():
    java = java_tiers()
    sources = sources_js_tiers()
    tables = heat_tables()

    if not java or not sources or not tables:
        return sources

    if [(t, c) for t, c in java] != [(p, c) for _, p, _, c in sources]:
        errors.append('HeatTiers.java %s 与 heat_sources.js %s 档位/温度不一致'
                      % (java, [(p, c) for _, p, _, c in sources]))

    expected = [(n, c) for n, _, _, c in sources]
    for rel, rows in tables:
        if rows != expected:
            errors.append('%s 的 HEAT_SOURCES %s 与 heat_sources.js %s 不一致' % (rel, rows, expected))

    for name, _, block, _ in sources:
        if not block.startswith('kubejs:heat_source_'):
            errors.append('热源 %s 的方块 %s 不在 kubejs:heat_source_* 命名下' % (name, block))
        if not os.path.exists(os.path.join(TEXTURE_DIR, block.split(':', 1)[1] + '.png')):
            errors.append('热源 %s 缺贴图：%s.png（跑 kubejs/tools/gen_heat_sources.py）'
                          % (name, block.split(':', 1)[1]))

    return [(name, celsius) for name, _, _, celsius in sources]


def script_files():
    out = []
    for pattern in ('server_scripts/**/*.js', 'startup_scripts/**/*.js'):
        out.extend(glob.glob(os.path.join(KUBEJS, pattern), recursive=True))
    return sorted(out)


def check_heat_calls(table):
    """heat(℃) 调用：温度上限、档位存在、以及分布统计。"""
    distribution = {name: [] for name, _ in table}
    for path in script_files():
        text = open(path, encoding='utf-8').read()
        if 'heat(' not in text:
            continue
        rel = os.path.relpath(path, ROOT)
        for match in re.finditer(r'heat\((\d+)\)', text):
            celsius = int(match.group(1))
            if celsius > MAX_CELSIUS:
                errors.append('%s：heat(%d) 超过全包上限 %d ℃' % (rel, celsius, MAX_CELSIUS))
                continue
            name = tier_of(celsius, table)
            if name is None:
                errors.append('%s：heat(%d) 换算不出档位' % (rel, celsius))
                continue
            distribution[name].append((celsius, rel))
    return distribution


def check_fixed_levels(table, distribution):
    """配方里写死的 sinkjourney:heat_source_<id>：必须注册过，并计入分布表。"""
    known = {name: celsius for name, celsius in table}
    for path in script_files():
        text = open(path, encoding='utf-8').read()
        rel = os.path.relpath(path, ROOT)
        for match in re.finditer(r"sinkjourney:heat_source_([a-z_]+)", text):
            name = match.group(1)
            if name not in known:
                errors.append('%s：等级 sinkjourney:heat_source_%s 没有注册' % (rel, name))
            elif name in distribution:
                distribution[name].append((known[name], rel))


def report(table, distribution):
    total = sum(len(v) for v in distribution.values())
    print('温度档分布（共 %d 条带温度门槛的配方）' % total)
    print('  档  上限(℃)  配方数')
    for name, celsius in table:
        print('  %-12s %5d     %d' % (name, celsius, len(distribution[name])))
    cold = [n for n, _ in table if not distribution[n]]
    if cold:
        notes.append('这些档目前没有配方使用：%s（留给后续难熔材料 / 陶瓷线，属于预期）'
                     % '、'.join(cold))

    hottest = sorted((c for v in distribution.values() for c, _ in v), reverse=True)
    if hottest:
        print('  最高配方温度 %d ℃，最低 %d ℃' % (hottest[0], hottest[-1]))


def main():
    sources = sources_js_tiers()
    check_tables()
    table = [(name, celsius) for name, _, _, celsius in sources]
    if table:
        distribution = check_heat_calls(table)
        check_fixed_levels(table, distribution)
        report(table, distribution)

    for note in notes:
        print('[注意] ' + note)
    if errors:
        for err in errors:
            print('[错误] ' + err)
        sys.exit(1)
    print('温度档检查通过')


if __name__ == '__main__':
    main()
