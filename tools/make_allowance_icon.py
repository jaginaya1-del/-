#!/usr/bin/env python3
# 하선이 용돈기입장 앱 아이콘 생성 — 따뜻한 크림·오렌지 배경 위 반짝이는 3D 금화
#   사용법: python3 tools/make_allowance_icon.py   (hotdeal-page/ 에서 실행)
#   결과: haseon-allowance/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SS = 4                      # 슈퍼샘플 배율
BASE = 512                  # 기준 크기(px)
W = BASE * SS
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "haseon-allowance")

# ---------- 색 ----------
CREAM_TOP = np.array([255, 251, 243], np.float32)
CREAM_BOT = np.array([255, 214, 158], np.float32)
WARM_GLOW = np.array([255, 231, 187], np.float32)
VIGNETTE = np.array([244, 178, 104], np.float32)
GOLD = np.array([255, 198, 52], np.float32)            # 기본 금색
GOLD_SIDE_TOP = np.array([238, 176, 42], np.float32)
GOLD_SIDE_BOT = np.array([176, 113, 10], np.float32)
STAR_ENGRAVE = np.array([255, 170, 23], np.float32)

YY, XX = np.mgrid[0:W, 0:W].astype(np.float32)


def mix(a, b, w):
    """w: (H,W) or (H,W,1) in 0..1"""
    if w.ndim == 2:
        w = w[..., None]
    return a * (1.0 - w) + b * w


def background():
    t = (YY / (W - 1))[..., None]
    bg = mix(CREAM_TOP, CREAM_BOT, t.astype(np.float32))

    # 금화 뒤 따뜻한 빛무리
    d = np.sqrt((XX - 0.50 * W) ** 2 + ((YY - 0.46 * W) * 0.95) ** 2) / (0.64 * W)
    glow = np.clip(1.0 - d, 0.0, 1.0) ** 1.8
    bg = mix(bg, WARM_GLOW, glow * 0.85)

    # 모서리 비네트
    dc = np.sqrt((XX - 0.5 * W) ** 2 + (YY - 0.5 * W) ** 2) / (0.72 * W)
    vig = np.clip((dc - 0.42) / 0.65, 0.0, 1.0) ** 1.6
    bg = mix(bg, VIGNETTE, vig * 0.45)

    # 아주 옅은 광선 결
    ang = np.arctan2(YY - 0.5 * W, XX - 0.5 * W)
    rays = (np.cos(ang * 16) * 0.5 + 0.5) ** 3 * np.clip(1.0 - dc * 1.15, 0.0, 1.0)
    bg = mix(bg, np.array([255, 244, 222], np.float32), rays * 0.10)

    return bg


def norm(v):
    return v / np.sqrt((v ** 2).sum())


def star_polygon(cx, cy, r_out, r_in_ratio=0.42, points=5, rot=-math.pi / 2):
    pts = []
    for i in range(points * 2):
        a = rot + i * math.pi / points
        r = r_out if i % 2 == 0 else r_out * r_in_ratio
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def sparkle_polygon(cx, cy, r, waist=0.16):
    return [
        (cx, cy - r), (cx + r * waist, cy - r * waist), (cx + r, cy),
        (cx + r * waist, cy + r * waist), (cx, cy + r),
        (cx - r * waist, cy + r * waist), (cx - r, cy),
        (cx - r * waist, cy - r * waist),
    ]


def render(cx, cy, R, thickness_ratio=0.075, sparkles=True):
    """(cx, cy, R) 기준(px, 512 공간 아님 — 호출자가 SS 곱해 전달)으로 아이콘 한 장을 그린다."""
    bg = background()
    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB")

    rx = R
    ry = R * 0.965
    th = R * thickness_ratio

    # ---------- 바닥 그림자 ----------
    sh = Image.new("L", (W, W), 0)
    d = ImageDraw.Draw(sh)
    d.ellipse([cx - rx * 1.02, cy - ry * 0.9 + th * 1.1,
               cx + rx * 1.02, cy + ry * 1.02 + th * 1.6], fill=120)
    sh = sh.filter(ImageFilter.GaussianBlur(R * 0.13))
    shadow_col = Image.new("RGB", (W, W), (176, 108, 34))
    img = Image.composite(shadow_col, img, sh.point(lambda v: int(v * 0.55)))

    # ---------- 두께(옆면) ----------
    side_mask = Image.new("L", (W, W), 0)
    ds = ImageDraw.Draw(side_mask)
    ds.ellipse([cx - rx, cy - ry + th, cx + rx, cy + ry + th], fill=255)
    side_arr = np.zeros((W, W, 3), np.float32)
    tt = np.clip((YY - (cy - ry + th)) / max(1.0, 2 * ry), 0, 1)[..., None]
    side_arr += mix(GOLD_SIDE_TOP, GOLD_SIDE_BOT, (tt * 1.05).clip(0, 1))
    # 옆면 좌우 가장자리 살짝 어둡게
    lat = np.clip(np.abs(XX - cx) / rx, 0, 1)[..., None]
    side_arr *= (1.0 - 0.35 * lat ** 2)
    img = Image.composite(Image.fromarray(np.clip(side_arr, 0, 255).astype(np.uint8), "RGB"),
                          img, side_mask)

    # ---------- 금화 앞면(돔 + 테두리 베벨) ----------
    u = (XX - cx) / rx
    v = (YY - cy) / ry
    rr = np.sqrt(u * u + v * v)
    inside = rr <= 1.0

    FACE = 0.795
    face = rr <= FACE
    rim = inside & ~face

    nz_face = np.sqrt(np.clip(1.0 - (rr / FACE) ** 2, 0, 1))
    nf_x = u / FACE
    nf_y = v / FACE
    nl = np.sqrt(nf_x ** 2 + nf_y ** 2 + nz_face ** 2) + 1e-6
    nx = np.where(face, nf_x / nl, 0)
    ny = np.where(face, nf_y / nl, 0)
    nz = np.where(face, nz_face / nl, 0)

    # 베벨 노멀
    theta = np.arctan2(v, u)
    b = np.clip((rr - FACE) / (1.0 - FACE), 0, 1)
    slope = 0.85 * (1.0 - b) + 0.18
    rb_x = np.cos(theta) * slope
    rb_y = np.sin(theta) * slope
    rl = np.sqrt(rb_x ** 2 + rb_y ** 2 + 1.0)
    nx = np.where(rim, rb_x / rl, nx)
    ny = np.where(rim, rb_y / rl, ny)
    nz = np.where(rim, 1.0 / rl, nz)

    # ---------- 별 각인 마스크 ----------
    star_r = R * 0.46
    star_img = Image.new("L", (W, W), 0)
    ImageDraw.Draw(star_img).polygon(star_polygon(cx, cy + R * 0.008, star_r), fill=255)
    star_img = star_img.filter(ImageFilter.GaussianBlur(R * 0.006))
    star_m = np.array(star_img, np.float32) / 255.0
    star_m3 = star_m[..., None]

    L = norm(np.array([-0.60, -0.52, 0.62], np.float32))
    lam = np.clip(nx * L[0] + ny * L[1] + nz * L[2], -1, 1)

    # 반짝임은 각인된 별 안쪽에서는 약하게(오목한 면에는 빛이 덜 닿는다)
    fade = 1.0 - 0.75 * star_m

    H = norm(L + np.array([0, 0, 1], np.float32))
    spec_dot = np.clip(nx * H[0] + ny * H[1] + nz * H[2], 0, 1)
    spec = np.power(spec_dot, 220) * 0.95 * fade
    spec2 = np.power(spec_dot, 22) * 0.13 * fade

    # 위쪽 주광 + 아래쪽 따뜻한 반사광(bounce)
    key = np.clip(lam, -0.5, 1.0)
    bounce = np.clip(ny, 0, 1) * 0.30 + np.clip(nz, 0, 1) * 0.10
    shade = 0.72 + 0.44 * key + bounce

    # 금색 살짝 변화(위쪽은 노란빛, 아래쪽은 주황빛)
    warm = np.clip(0.5 + 0.5 * (YY - cy) / ry, 0, 1)[..., None]
    gold = np.clip(mix(GOLD * np.array([1.0, 1.03, 1.20], np.float32),
                       GOLD * np.array([1.0, 0.90, 0.72], np.float32), warm * 0.55), 0, 255)

    col = gold * shade[..., None]
    col = col + spec[..., None] * np.array([1.0, 0.99, 0.93], np.float32) * 255 * 0.55
    col = col + spec2[..., None] * np.array([1.0, 0.95, 0.80], np.float32) * 255 * 0.16

    # 테두리 바깥 가장자리 살짝 어둡게(AO)
    ao = np.clip((rr - 0.93) / 0.07, 0, 1) ** 1.4
    col *= (1.0 - 0.22 * ao)[..., None]
    # 안쪽 면 경계 그림자
    edge_dark = np.exp(-((rr - FACE) ** 2) / (2 * 0.012 ** 2))
    col *= (1.0 - 0.26 * edge_dark)[..., None]

    # ---------- 별 각인(음각) ----------
    col = col * (1 - star_m3) + (col * np.array([0.90, 0.83, 0.74], np.float32)) * star_m3

    # 각인 아랫변 밝은 반사
    up = star_img.transform((W, W), Image.AFFINE, (1, 0, 0, 0, 1, -R * 0.012))
    lip = np.clip((np.array(star_img, np.float32) - np.array(up, np.float32)) / 255.0, 0, 1)[..., None]
    col = col + lip * np.array([255, 238, 190], np.float32) * 0.75
    # 각인 윗변 그늘(빛이 위에서 오므로 안쪽 위 벽이 어둡다)
    down = star_img.transform((W, W), Image.AFFINE, (1, 0, 0, 0, 1, R * 0.011))
    grad = np.clip((np.array(down, np.float32) - np.array(star_img, np.float32)) / 255.0, 0, 1)[..., None]
    col *= (1.0 - 0.40 * grad)

    col = np.clip(col, 0, 255)
    arr = np.array(img, np.float32)
    alpha = inside.astype(np.float32)[..., None]
    arr = arr * (1 - alpha) + col * alpha
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")

    # ---------- 반짝임 ----------
    sp = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    dsp = ImageDraw.Draw(sp)
    if sparkles:
        items = [
            (cx + R * 0.80, cy - R * 0.78, R * 0.26, 235),
            (cx - R * 0.92, cy - R * 0.34, R * 0.17, 210),
            (cx + R * 0.62, cy + R * 0.86, R * 0.13, 185),
            (cx - R * 0.66, cy + R * 0.70, R * 0.09, 150),
        ]
        for sx, sy, sr, a in items:
            dsp.polygon(sparkle_polygon(sx, sy, sr), fill=(255, 253, 240, a))
            dsp.ellipse([sx - sr * 0.13, sy - sr * 0.13, sx + sr * 0.13, sy + sr * 0.13],
                        fill=(255, 255, 255, min(255, a + 10)))
    glowsp = sp.filter(ImageFilter.GaussianBlur(R * 0.055))
    base = img.convert("RGBA")
    base = Image.alpha_composite(base, glowsp)
    base = Image.alpha_composite(base, sp)

    return base.convert("RGB")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    # 기본(any) 아이콘 — 금화 크게
    big = render(cx=256 * SS, cy=258 * SS, R=149 * SS)
    big.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT_DIR, "icon-512.png"), optimize=True)
    big.resize((192, 192), Image.LANCZOS).save(os.path.join(OUT_DIR, "icon-192.png"), optimize=True)
    big.resize((180, 180), Image.LANCZOS).save(os.path.join(OUT_DIR, "apple-touch-icon.png"), optimize=True)

    # 마스커블 — 안전 영역(지름 66~72%) 안에 들어오게 축소
    mask_base = render(cx=256 * SS, cy=256 * SS, R=126 * SS, sparkles=False)
    mask_base.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT_DIR, "icon-maskable-512.png"), optimize=True)

    print("done:", OUT_DIR)


if __name__ == "__main__":
    main()
