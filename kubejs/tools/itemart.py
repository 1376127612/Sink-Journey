"""16x16 物品图标的像素画底稿：形状几何 + 上色。

MC 的物品图看起来"干净"，靠的是几条死规矩，而不是分辨率：

  - 4~5 阶色阶，全部从同一根色相里取；暗部偏冷（蓝紫），亮部偏暖（黄白）。
  - 光源固定在左上，整张图只有一个方向；右下沿一圈暗边，左上沿一圈高光。
  - 不用抗锯齿、不用半透明，alpha 只有 0 和 255，色阶之间硬切。
  - 轮廓靠"内沿一圈压暗"实现，不额外描黑边，所以 16x16 里塞得下细节。

所以这里的做法是：形状只用几何算出来（圆、多边形、棱柱），明暗由一张
朝上的线性光照场 + 各形状自己的面法线决定，最后量化到色阶。

    mask, bias = shapes.ingot()      # 布尔掩膜 + 明暗偏置
    img = paint.render(mask, bias, (198, 120, 62))
"""
import colorsys
import hashlib
import math

import numpy as np

SIZE = 16


# ---------------------------------------------------------------- 色阶

def ramp(base, shadow_hue=-0.020, light_hue=0.018):
    """由基色展开 5 阶色阶：0 最暗（轮廓/内沿），4 最亮（高光）。

    两个坑都在这处理掉了：
      - 基色太亮（氯化钠那种近白）时先把中间调整体压暗，否则 5 阶全挤在
        亮端，图看起来一片糊；
      - 高光不是简单加白，亮度和饱和度一起走，不然铜色会变成粉色。
    """
    r, g, b = [c / 255.0 for c in base]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    # 近白色（氯化钠那种）只把亮端往中间压一点，别整体压暗——压暗了金属就不亮
    if l > 0.62:
        l = 0.62 + (l - 0.62) * 0.45
    l = max(l, 0.14)
    spec = (
        (l * 0.30, min(1.0, s * 0.85 + 0.10), shadow_hue * 1.7),
        (l * 0.58, min(1.0, s + 0.05), shadow_hue),
        (l, s, 0.0),
        (l + (0.80 - l) * 0.45, max(0.18, s * 0.92), light_hue),
        (l + (0.95 - l) * 0.72, max(0.10, s * 0.55), light_hue * 1.8),
    )
    out = []
    for ll, ss, hh in spec:
        rr, gg, bb = colorsys.hls_to_rgb((h + hh) % 1.0,
                                         min(1.0, max(0.0, ll)),
                                         min(1.0, max(0.0, ss)))
        out.append((round(rr * 255), round(gg * 255), round(bb * 255)))
    return out


def render(mask, bias, base, seed=0, noise=0.24, sparkle=True, sparkle_tone=4.0):
    """mask/bias -> RGBA Image。bias 是"比中间调亮多少阶"，约 -2..2。

    明暗不用"离轮廓多远"来算（小图形一算就全黑），而是用**每个方向到边界的
    深度**：离上沿一两像素的提亮、离下沿一两像素的压暗，中间回到中间调。
    这样 4~5 像素高的粉堆、1 像素宽的齿轮齿都能正确读出体积。
    """
    tones = ramp(base)
    inside = mask

    up = _depth(inside, -1)
    down = _depth(inside, 1)
    left = _depth(inside, -2)
    right = _depth(inside, 2)

    tone = 2.0 + bias + _noise(seed) * noise
    tone += 0.90 * np.clip(4 - up, 0, 3) / 3.0
    tone -= 0.70 * np.clip(3 - down, 0, 2) / 2.0
    tone += 0.45 * np.clip(4 - left, 0, 3) / 3.0
    tone -= 0.40 * np.clip(3 - right, 0, 2) / 2.0

    # 轮廓本身：上/左沿压成高光，下/右沿压成暗边（同时就是描边）
    tone = np.where(up == 1, np.minimum(np.maximum(tone, 3.2), 3.9), tone)
    tone = np.where(down == 1, np.minimum(tone, 1.3), tone)
    tone = np.where(left == 1, np.maximum(tone, 2.7), tone)
    tone = np.where(right == 1, np.minimum(tone, 1.7), tone)
    # 孤立的单个像素（散落的颗粒）压成暗点，免得像噪点灯
    lone = inside & ~_shift(inside, -1, 0) & ~_shift(inside, 1, 0)         & ~_shift(inside, 0, -1) & ~_shift(inside, 0, 1)
    tone = np.where(lone, np.minimum(tone, 1.5), tone)

    if sparkle:
        tone[_sparkle_spots(inside, tone)] = sparkle_tone

    idx = np.clip(np.rint(tone), 0, 4).astype(int)
    img = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    img[..., :3] = np.array(tones, dtype=np.uint8)[idx]
    img[..., 3] = np.where(inside, 255, 0)
    return img


def _depth(mask, direction):
    """沿某个方向数连续的同色像素：1 表示紧贴那一侧的边界。"""
    out = np.zeros(mask.shape, dtype=int)
    if direction in (-1, 1):
        rng = range(SIZE) if direction == 1 else range(SIZE - 1, -1, -1)
        prev = np.zeros(SIZE, dtype=int)
        for y in rng:
            out[y] = np.where(mask[y], prev + 1, 0)
            prev = out[y]
    else:
        rng = range(SIZE) if direction == 2 else range(SIZE - 1, -1, -1)
        prev = np.zeros(SIZE, dtype=int)
        for x in rng:
            out[:, x] = np.where(mask[:, x], prev + 1, 0)
            prev = out[:, x]
    return out


def _erode(mask):
    out = mask.copy()
    out[1:, :] &= mask[:-1, :]
    out[:-1, :] &= mask[1:, :]
    out[:, 1:] &= mask[:, :-1]
    out[:, :-1] &= mask[:, 1:]
    return out


def _shift(mask, dy, dx):
    """整体平移 dy/dx 像素，移出画布的部分算透明——用来找轮廓的朝向。"""
    out = np.zeros_like(mask)
    ys, xs = np.nonzero(mask)
    ys = ys + dy
    xs = xs + dx
    ok = (ys >= 0) & (ys < SIZE) & (xs >= 0) & (xs < SIZE)
    out[ys[ok], xs[ok]] = True
    return out


def _noise(seed):
    """确定性的 [-1, 1] 噪声：同一个 id 每次出图一样。"""
    h = hashlib.sha256(str(seed).encode()).digest()
    buf = np.frombuffer((h * 20)[:SIZE * SIZE], dtype=np.uint8)
    return (buf.astype(float).reshape(SIZE, SIZE) / 255.0) * 2.0 - 1.0


def _sparkle_spots(mask, score):
    """在亮面里挑 1~2 个孤立像素当高光。"""
    inner = mask & ~_erode(mask)
    body = mask & ~inner
    cand = np.where(body, score, -9.0)
    spots = np.zeros_like(mask)
    if not cand.max() > 0.9:
        return spots
    order = np.argsort(cand.ravel())[::-1]
    picked = []
    for flat in order[:60]:
        y, x = divmod(int(flat), SIZE)
        if not body[y, x]:
            continue
        if any(abs(y - py) <= 1 and abs(x - px) <= 1 for py, px in picked):
            continue
        picked.append((y, x))
        spots[y, x] = True
        if len(picked) == 2:
            break
    return spots


# ---------------------------------------------------------------- 形状

def _canvas():
    return np.zeros((SIZE, SIZE), dtype=bool), np.zeros((SIZE, SIZE), dtype=float)


def _poly(mask, bias, pts, level=None):
    """扫描线填充多边形（按像素中心判定，天然没有抗锯齿）。

    level 是这一块面的明暗偏置：后画的覆盖先画的（画家顺序），所以同一块面
    上的负偏置也压得下去——之前用 np.maximum 让背面永远亮不起来。
    """
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    px = xs + 0.5
    py = ys + 0.5
    inside = np.zeros_like(mask)
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        cond = ((y0 > py) != (y1 > py))
        with np.errstate(divide="ignore", invalid="ignore"):
            xin = (x1 - x0) * (py - y0) / (y1 - y0 + 1e-12) + x0
        inside ^= cond & (px < xin)
    mask |= inside
    if level is not None:
        bias[inside] = level
    return inside


def pile(seed=0, half_width=6.6, peak=4.8, base_y=13, grain=0.55):
    """一堆粉：中间高、两侧塌、顶沿有颗粒感的碎边。"""
    mask, bias = _canvas()
    rng = _column_rng(seed)
    for x in range(SIZE):
        d = (x + 0.5 - 8.0) / half_width
        if abs(d) >= 1.0:
            continue
        h = peak * math.sqrt(1.0 - d * d) + rng[x] * grain
        top = int(round(base_y - max(0.0, h)))
        if top > base_y:
            continue
        mask[top:base_y + 1, x] = True
    # 底部三两颗散落的颗粒，破一下直线
    for x, y in ((1, 14), (3, 14), (13, 14), (10, 14)):
        mask[y, x] = True
    return mask, bias


def iso_box(length=13.4, width=5.6, height=3.2, chamfer=1.0):
    """斜二测的一个方箱：顶面最亮、往前的一面中间调、右侧面最暗。

    先把三个面的多边形算出来、整体挪到画布中央再光栅化——否则超出 16x16
    的那部分会被画布直接裁掉（形状就剩一条）。
    """
    mask, bias = _canvas()
    a = np.array([1.0, 0.5]) * length * 0.72
    b = np.array([1.0, -0.5]) * width * 0.72
    h = np.array([0.0, -height])
    p0 = np.array([0.0, 0.0])
    bot = [p0, p0 + a, p0 + a + b, p0 + b]
    top = [p + h for p in bot]

    quads = (
        ([top[0], top[1], top[2], top[3]], 1.25),   # 顶面
        ([bot[0], bot[1], top[1], top[0]], 0.30),   # 前（左下）面
        ([bot[1], bot[2], top[2], top[1]], -1.00),  # 右（右下）面
    )
    pts = np.array([p for q, _ in quads for p in q])
    shift = np.array([SIZE / 2.0, SIZE / 2.0]) - (pts.min(0) + pts.max(0)) / 2.0
    for pts, level in quads:
        _poly(mask, bias, [tuple(p + shift) for p in pts], level)

    return _fit(mask, bias, chamfer)


def plate(length=11.6, width=6.4, thickness=1.5):
    """一块板：薄箱体，靠顶面与两条侧面拉开层次。"""
    return iso_box(length, width, thickness, chamfer=0.4)


def rod(seed=0, half=1.75, x0=2.6, y0=13.2, x1=13.2, y1=2.4):
    """一根棒：沿轴线的圆柱明暗，左上一道亮、右下一道暗。"""
    mask, bias = _canvas()
    ax = np.array([x1 - x0, y1 - y0])
    ln = math.hypot(ax[0], ax[1])
    ux, uy = ax / ln
    nx, ny = -uy, ux

    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    px = xs + 0.5 - x0
    py = ys + 0.5 - y0
    t = px * ux + py * uy
    s = px * nx + py * ny
    dist = np.sqrt(np.maximum(0.0, s ** 2 + np.maximum(0.0, -t) ** 2
                              + np.maximum(0.0, t - ln) ** 2))
    inside = dist <= half
    mask |= inside

    # 圆柱：垂直于轴线的坐标决定明暗，顶面（-s 方向）亮
    bias[inside] = 0.9 * (-s[inside] / half)
    # 两头再压一点，免得断面像被切平的方块
    bias[inside] -= 0.35 * np.clip(np.abs(t[inside] - ln / 2) / (ln / 2) - 0.55, 0, 1)
    return mask, bias


def gear(seed=0, teeth=8, r_body=4.9, r_tooth=7.0, r_hole=1.9):
    """齿轮：8 个齿 + 中心孔，齿顶朝向固定角度以避开正上下。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 8.0
    r = np.hypot(dx, dy)
    th = np.arctan2(dy, dx)

    step = 2 * math.pi / teeth
    phase = th + step / 2.0
    frac = (np.abs(((phase / step) + 0.5) % 1.0 - 0.5)) * step  # 到齿中心的角度距
    tooth_w = step * 0.30
    outer = np.where(frac < tooth_w, r_tooth, r_body)
    inside = (r <= outer) & (r >= r_hole)
    mask |= inside
    bias[inside] = 0.55 * (1.0 - r[inside] / r_tooth)
    # 中心孔内壁压暗，读出"孔"
    inner_rim = inside & (r < r_hole + 1.35)
    bias[inner_rim] -= 0.85
    return mask, bias


def crystal(seed=0):
    """晶体：一大一小两根棱柱斜靠在一起，左面迎光、右面背光。"""
    mask, bias = _canvas()
    for cx, cy, h, w, tilt, base in ((9.2, 7.0, 11.0, 3.6, 0.20, 0.0),
                                     (5.4, 10.4, 6.4, 2.8, 0.28, -0.25)):
        half_h = h / 2.0
        half_w = w / 2.0
        shear = half_w * tilt * 1.6
        top = (cx + shear, cy - half_h)
        bot = (cx - shear, cy + half_h)
        lt = (top[0] - half_w, top[1] + shear * 0.5)
        lb = (bot[0] - half_w, bot[1] - shear * 0.5)
        rt = (top[0] + half_w, top[1] + shear * 0.5)
        rb = (bot[0] + half_w, bot[1] - shear * 0.5)
        _poly(mask, bias, [top, rt, rb, bot, lb, lt], 0.0)
        _poly(mask, bias, [top, bot, lb, lt], 0.85 + base)
        _poly(mask, bias, [top, rt, rb, bot], -0.75 + base)
        # 顶端一小块斜面，晶体才不会看成一截棒子
        cap = (top[0] + shear * 0.9, top[1] + half_w * 0.85)
        _poly(mask, bias, [top, rt, (top[0] + half_w * 0.6, cap[1]),
                           (top[0] - half_w * 0.2, cap[1])], 1.45 + base)
    return _fit(mask, bias, 0.0)


def sponge(seed=0, radius=5.2, holes=8):
    """海绵金属：一块不规则的团，上面抠几个孔洞；孔不能把团抠断。"""
    mask, bias = _canvas()
    rng = _rng(seed, "sponge")
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 7.8
    r = np.hypot(dx, dy)
    th = np.arctan2(dy, dx)
    edge = np.zeros_like(r)
    for i in range(8):
        edge += np.cos(th * (i + 3) + rng.uniform(0, 6.0)) * (0.42 if i % 2 else 0.22)
    inside = r <= radius + edge
    mask |= inside

    pits = np.zeros_like(inside)
    for _ in range(holes):
        ang = rng.uniform(0, math.pi * 2.0)
        rad = radius * rng.uniform(0.30, 0.72)
        hx = 8.0 + math.cos(ang) * rad
        hy = 7.8 + math.sin(ang) * rad * 0.8
        hr = rng.uniform(0.8, 1.35)
        pit = (np.hypot(xs + 0.5 - hx, ys + 0.5 - hy) <= hr) & inside
        if (pit & ~_erode_radius(inside, 2)).any():
            continue           # 贴着外沿的孔会啃掉边，直接不要
        pits |= pit
    body = _largest_component(inside & ~pits)
    bias[inside] += 0.5 * (1.0 - r[inside] / radius)
    ring = body & ~_erode_radius(~pits, 1)
    bias[ring] -= 0.7
    return _fit(body, bias, 0.0)


def chunks(seed=0, count=9):
    """残渣：几块大小不一的颗粒散着堆，中间留缝。"""
    mask, bias = _canvas()
    rng = _rng(seed, "chunks")
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    placed = []
    for _ in range(count * 30):
        if len(placed) >= count:
            break
        ax = rng.uniform(2.8, 13.2)
        ay = rng.uniform(3.6, 13.4)
        rr = rng.uniform(1.5, 2.6)
        if any(math.hypot(ax - px, ay - py) < (rr + pr) * 0.72
               for px, py, pr in placed):
            continue
        placed.append((ax, ay, rr))
        blob = (np.abs(xs + 0.5 - ax) ** 1.7 + np.abs(ys + 0.5 - ay) ** 1.7) <= rr ** 1.7
        mask |= blob
        bias[blob] = np.maximum(bias[blob], 0.1 + 0.45 * (7.0 - ay) / 6.0)
    return _fit(mask, bias, 0.0)


def pellet(seed=0, rx=5.4, ry=3.7, cy=8.4):
    """芯块：一块压实的圆片，边缘倒角、中心一个小压痕。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = (xs + 0.5 - 8.0) / rx
    dy = (ys + 0.5 - cy) / ry
    r = np.sqrt(dx * dx + dy * dy)
    inside = r <= 1.0
    mask |= inside
    bias[inside] = 0.75 * (1.0 - r[inside])
    bias[inside & (r > 0.74)] -= 0.40
    bias[inside & (dy < -0.45) & (np.abs(dx) < 0.60)] += 0.90
    bias[inside & (r < 0.26)] -= 0.35
    return _fit(mask, bias, 0.0)


def clad_rod(seed=0, half=2.5, y0=14.2, y1=1.8, bands=(4.8, 9.4)):
    """燃料棒：竖直的包壳管，两道焊缝环，两端是端塞。"""
    mask, bias = rod(seed, half=half, x0=8.0, y0=y0, x1=8.0, y1=y1)
    rows = np.arange(SIZE) + 0.5
    for b in bands:
        band = np.abs(rows - b) < 0.85
        sel = mask & band[:, None]
        bias[sel] -= 1.05
    ends = (rows < y1 + 1.0) | (rows > y0 - 1.0)
    bias[mask & ends[:, None]] -= 0.45
    return mask, bias


def wafer(seed=0, radius=6.5, notch=True):
    """晶圆：圆形薄片 + 一条平边 + 芯片阵列的暗线。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 8.0
    r = np.hypot(dx, dy)
    inside = r <= radius
    if notch:
        inside &= dy < radius - 1.1
    mask |= inside
    bias[inside] = 0.65 * (1.0 - r[inside] / radius) - 0.05
    grid = (np.abs(dx - 2.1) < 0.5) | (np.abs(dx + 2.1) < 0.5) \
        | (np.abs(dy - 1.6) < 0.5) | (np.abs(dy + 1.6) < 0.5)
    bias[inside & grid] -= 0.85
    bias[inside & (r > radius - 1.3)] -= 0.35
    arc = inside & (r > radius - 2.6) & (dx < -0.5) & (dy < -0.5)
    bias[arc] += 0.55
    return _fit(mask, bias, 0.0)


def ring(seed=0, r_out=6.6, r_in=3.5):
    """套圈：一圈环，左上迎光、内壁压暗。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 8.0
    r = np.hypot(dx, dy)
    inside = (r <= r_out) & (r >= r_in)
    mask |= inside
    lit = -(dx * 0.7 + dy * 0.7) / max(r_out, 1.0)
    bias[inside] = 0.75 * lit[inside]
    bias[inside & (r < r_in + 1.2)] -= 0.95
    bias[inside & (r > r_out - 1.1)] += 0.35
    return _fit(mask, bias, 0.0)


def bearing(seed=0, r_out=6.9, r_in=4.4, balls=7):
    """轴承组：外圈 + 内圈 + 中间一圈滚珠。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 8.0
    r = np.hypot(dx, dy)
    inside = (r <= r_out) & (r >= r_in)
    mask |= inside
    bias[inside] = 0.35 * (-(dx[inside] + dy[inside]) / r_out)
    bias[inside & ((r > r_out - 1.1) | (r < r_in + 1.1))] -= 0.55
    lane = (r_out + r_in) / 2.0
    for i in range(balls):
        ang = 2.0 * math.pi * i / balls + 0.35
        bx = 8.0 + math.cos(ang) * lane
        by = 8.0 + math.sin(ang) * lane
        ball = (np.hypot(xs + 0.5 - bx, ys + 0.5 - by) <= 1.15)
        mask |= ball
        bias[ball] = 0.85 - 0.5 * np.hypot(xs[ball] + 0.5 - bx, ys[ball] + 0.5 - by)
    return _fit(mask, bias, 0.0)


def flange(seed=0, r_out=6.4, r_in=2.1, bolts=4):
    """法兰：带中心孔与螺栓孔的圆盘。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 8.0
    r = np.hypot(dx, dy)
    inside = (r <= r_out) & (r >= r_in)
    mask |= inside
    bias[inside] = 0.55 * (-(dx[inside] * 0.6 + dy[inside] * 0.8) / r_out)
    bias[inside & (r > r_out - 1.2)] += 0.30
    bias[inside & (r < r_in + 1.3)] -= 0.85
    for i in range(bolts):
        ang = 2.0 * math.pi * i / bolts + math.pi / 4.0
        bx = 8.0 + math.cos(ang) * 4.3
        by = 8.0 + math.sin(ang) * 4.3
        hole = (np.hypot(xs + 0.5 - bx, ys + 0.5 - by) <= 0.95) & mask
        bias[hole] -= 1.4
    return _fit(mask, bias, 0.0)


def tube(seed=0, half=2.3, x0=2.8, y0=13.4, x1=12.4, y1=3.0):
    """管：一根空心圆管，端口能看到内壁。"""
    mask, bias = rod(seed, half=half, x0=x0, y0=y0, x1=x1, y1=y1)
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    bore = np.hypot(xs + 0.5 - x1, ys + 0.5 - y1) <= half - 0.9
    mask &= ~bore
    rim = (np.hypot(xs + 0.5 - x1, ys + 0.5 - y1) <= half) & mask
    bias[rim] -= 0.55
    return _fit(mask, bias, 0.15)


def blade(seed=0):
    """叶片：根部宽、叶尖窄，迎风面亮、背风面暗。"""
    mask, bias = _canvas()
    body = [(2.6, 14.4), (8.6, 13.2), (13.6, 4.2), (12.4, 2.0), (8.0, 7.0), (4.2, 11.6)]
    _poly(mask, bias, body, 0.35)
    face = [(2.6, 14.4), (8.6, 13.2), (12.4, 2.0), (8.0, 7.0)]
    _poly(mask, bias, face, 1.05)
    edge = [(4.2, 11.6), (8.0, 7.0), (12.4, 2.0), (11.2, 4.6), (7.6, 8.6)]
    _poly(mask, bias, edge, -1.05)
    return _fit(mask, bias, 0.15)


def bar(seed=0):
    """导轨：一根长条，顶面一道油槽。"""
    mask, bias = iso_box(14.6, 3.2, 2.8)
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    groove = np.abs((xs + 0.5) * 0.36 + (ys + 0.5) * 1.0 - 13.2) < 0.7
    bias[mask & groove] -= 1.3
    return mask, bias


def gauge(seed=0, radius=5.6):
    """量规：一块带刻度的圆表，指针指右上。"""
    mask, bias = _canvas()
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    dx = xs + 0.5 - 8.0
    dy = ys + 0.5 - 8.0
    r = np.hypot(dx, dy)
    inside = r <= radius
    mask |= inside
    bias[inside] = 0.55 * (1.0 - r[inside] / radius) - 0.10
    bias[inside & (r > radius - 1.2)] -= 0.60
    face = inside & (r <= radius - 1.9)
    bias[face] += 0.55
    ang = math.radians(-52.0)
    needle = face & (np.abs(dx * math.sin(ang) - dy * math.cos(ang)) < 0.55) \
        & (dx * math.cos(ang) + dy * math.sin(ang) > -0.4) \
        & (dx * math.cos(ang) + dy * math.sin(ang) < radius - 2.2)
    bias[needle] -= 1.5
    bias[inside & (r < 1.0)] -= 1.0
    return _fit(mask, bias, 0.0)


def stepped_shaft(seed=0):
    """轴：粗的一端是轴肩，细的一端是轴承位。"""
    m1, b1 = rod(seed, half=2.9, x0=2.4, y0=13.0, x1=8.4, y1=8.6)
    m2, b2 = rod(seed, half=1.9, x0=8.4, y0=8.6, x1=13.6, y1=2.4)
    mask = m1 | m2
    bias = np.where(m2 & ~m1, b2, b1)
    bias[m2 & m1] -= 0.35
    bias[m1 & ~_shift(m1, 1, 1)] -= 0.25
    return _fit(mask, bias, 0.0)


def cavity_box(seed=0):
    """箱体：一个方箱，正面开着型腔。"""
    mask, bias = iso_box(12.6, 5.6, 5.4)
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    cavity = (xs + 0.5 > 5.2) & (xs + 0.5 < 10.4) & (ys + 0.5 > 6.6) & (ys + 0.5 < 10.2)
    bias[mask & cavity] -= 1.5
    bias[mask & cavity & ~_shift(mask & cavity, 1, 0)] += 0.6
    return mask, bias


def paper(seed=0, lines=4):
    """纸：一张带翻角的薄纸，几条横线。"""
    mask, bias = _canvas()
    _poly(mask, bias, [(2.6, 2.4), (11.4, 2.4), (13.4, 4.6), (13.4, 13.4), (2.6, 13.4)], 0.45)
    _poly(mask, bias, [(11.4, 2.4), (11.4, 4.6), (13.4, 4.6)], 1.35)
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    for i in range(lines):
        y = 5.6 + i * 2.0
        line = mask & (np.abs(ys + 0.5 - y) < 0.5) & (xs + 0.5 > 4.2) & (xs + 0.5 < 11.8)
        bias[line] -= 1.25
    bias[mask & (xs + 0.5 < 4.2)] -= 0.10
    return _fit(mask, bias, 0.0)


def vial(seed=0):
    """小瓶：瓶身、瓶颈、瓶盖，液体到瓶身一半。"""
    mask, bias = _canvas()
    _poly(mask, bias, [(4.6, 5.0), (11.4, 5.0), (11.4, 13.4), (4.6, 13.4)], 0.25)
    _poly(mask, bias, [(6.6, 2.2), (9.4, 2.2), (9.4, 5.0), (6.6, 5.0)], 0.35)
    _poly(mask, bias, [(6.0, 1.2), (10.0, 1.2), (10.0, 2.6), (6.0, 2.6)], 0.85)
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    liquid = mask & (ys + 0.5 > 8.4) & (xs + 0.5 > 4.6) & (xs + 0.5 < 11.4)
    bias[liquid] += 0.85
    bias[mask & (np.abs(ys + 0.5 - 8.4) < 0.5) & (xs + 0.5 > 4.6) & (xs + 0.5 < 11.4)] -= 0.95
    return _fit(mask, bias, 0.0)


def beads(seed=0, count=5, radius=5.6):
    """颗粒：几颗小球堆成一撮，用来看成"催化剂"。"""
    mask, bias = _canvas()
    rng = _rng(seed, "beads")
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    placed = []
    for _ in range(count * 60):
        if len(placed) >= count:
            break
        ax = rng.uniform(4.4, 11.6)
        ay = rng.uniform(4.6, 11.8)
        rr = rng.uniform(1.9, 2.4)
        if any(math.hypot(ax - px, ay - py) < (rr + pr) * 0.66 for px, py, pr in placed):
            continue
        placed.append((ax, ay, rr))
        ball = np.hypot(xs + 0.5 - ax, ys + 0.5 - ay) <= rr
        mask |= ball
        d = np.hypot(xs + 0.5 - ax, ys + 0.5 - ay) / rr
        bias[ball] = np.maximum(bias[ball], 0.95 * (1.0 - d[ball]) - 0.25)
    return _fit(mask, bias, 0.0)


def _rng(seed, tag):
    """稳定的伪随机流（不能用内置 hash：它在每个进程里都不一样）。"""
    h = hashlib.sha256((str(seed) + "|" + tag).encode()).digest()
    return np.random.default_rng(int.from_bytes(h[:8], "big"))


def _column_rng(seed):
    """每列一个 [-1,1] 的确定性随机数。"""
    h = hashlib.sha256(("col" + str(seed)).encode()).digest()
    return [(b / 255.0) * 2.0 - 1.0 for b in h]


def _fit(mask, bias, chamfer=0.0):
    """把图形挪到 16x16 中央，可选削角。"""
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return mask, bias
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    w, h = x1 - x0 + 1, y1 - y0 + 1
    ox = (SIZE - w) // 2 - x0
    oy = (SIZE - h) // 2 - y0
    if ox or oy:
        m2 = np.zeros_like(mask)
        b2 = np.zeros_like(bias)
        ys, xs = np.nonzero(mask)
        xs = np.clip(xs + ox, 0, SIZE - 1)
        ys = np.clip(ys + oy, 0, SIZE - 1)
        m2[ys, xs] = True
        b2[ys, xs] = bias[np.nonzero(mask)]
        mask, bias = m2, b2
    if chamfer >= 0.5:
        for dy in range(2):
            for dx in range(2):
                for corner in ((dy, dx), (dy, SIZE - 1 - dx),
                               (SIZE - 1 - dy, dx), (SIZE - 1 - dy, SIZE - 1 - dx)):
                    y, x = corner
                    if mask[y, x] and _neighbours(mask, y, x) <= 3:
                        mask[y, x] = False
    return mask, bias


def _erode_radius(mask, r):
    out = mask.copy()
    for _ in range(r):
        out = _erode(out) if r else out
    return out


def _largest_component(mask):
    """只留最大的一块连通区，避免孔洞把形状切成碎片。"""
    seen = np.zeros_like(mask)
    best = []
    for y in range(SIZE):
        for x in range(SIZE):
            if not mask[y, x] or seen[y, x]:
                continue
            stack = [(y, x)]
            seen[y, x] = True
            comp = []
            while stack:
                cy, cx = stack.pop()
                comp.append((cy, cx))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        yy, xx = cy + dy, cx + dx
                        if 0 <= yy < SIZE and 0 <= xx < SIZE:
                            if mask[yy, xx] and not seen[yy, xx]:
                                seen[yy, xx] = True
                                stack.append((yy, xx))
            if len(comp) > len(best):
                best = comp
    out = np.zeros_like(mask)
    for y, x in best:
        out[y, x] = True
    return out


def _neighbours(mask, y, x):
    n = 0
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy == dx == 0:
                continue
            yy, xx = y + dy, x + dx
            if 0 <= yy < SIZE and 0 <= xx < SIZE and mask[yy, xx]:
                n += 1
    return n
