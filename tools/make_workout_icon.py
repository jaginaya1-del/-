#!/usr/bin/env python3
# 오늘의 운동(줄넘기·스쿼트) PWA 앱 아이콘 생성
#   원본: tools/workout-icon-source.png (AI 생성 3D 모래시계+줄넘기, 검은 모서리)
#   사용법: python3 tools/make_workout_icon.py   (저장소 루트에서 실행)
#   결과: workout/icon-512.png, icon-192.png, icon-maskable-512.png,
#         apple-touch-icon.png, favicon-32.png

import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "workout-icon-source.png")
OUT_DIR = os.path.join(ROOT, "workout")

BRIGHT = 190  # 이보다 밝으면 배경(주제) 픽셀
EDGE = 280    # 모서리 둥근 구간(픽셀)
SKIP = 10     # 검정 테두리 안티앨리어싱을 건너뛰고 샘플링할 거리


def fill_black_corners(im: Image.Image) -> Image.Image:
    """둥근 모서리 바깥의 검정(및 검정→배경 그라데이션) 픽셀을
    안쪽 배경색으로 이어 채운다."""
    a = np.array(im.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    lum = a.max(axis=2)
    good = lum >= BRIGHT

    # 1) 위/아래 가장자리 행: 좌우의 검정 구간을 안쪽 색으로 채움
    for y in list(range(EDGE)) + list(range(h - EDGE, h)):
        xs = np.where(good[y])[0]
        if len(xs) == 0:
            continue
        left, right = xs[0], xs[-1]
        if left > 0:
            a[y, :left] = a[y, min(left + SKIP, w - 1)]
            good[y, :left] = True
        if right < w - 1:
            a[y, right + 1:] = a[y, max(right - SKIP, 0)]
            good[y, right + 1:] = True

    # 2) 좌/우 가장자리 열: 남은 위/아래 검정 구간을 채움
    for x in list(range(EDGE)) + list(range(w - EDGE, w)):
        ys = np.where(good[:, x])[0]
        if len(ys) == 0:
            continue
        top, bot = ys[0], ys[-1]
        if top > 0:
            a[:top, x] = a[min(top + SKIP, h - 1), x]
            good[:top, x] = True
        if bot < h - 1:
            a[bot + 1:, x] = a[max(bot - SKIP, 0), x]
            good[bot + 1:, x] = True

    # 3) 아직 어두운(검정 테두리 잔여) 픽셀은 가까운 밝은 픽셀 색으로
    still = a.max(axis=2) < BRIGHT
    if still.any():
        blur = im.convert("RGB").filter(ImageFilter.GaussianBlur(14))
        b = np.array(blur).astype(np.float32)
        a[still] = b[still]

    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    full = fill_black_corners(Image.open(SRC))
    w, h = full.size
    if w != h:
        s = min(w, h)
        full = full.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2))

    # 일반 아이콘 (꽉 찬 사각형)
    for name, size in [
        ("icon-512.png", 512),
        ("icon-192.png", 192),
        ("apple-touch-icon.png", 180),
        ("favicon-32.png", 32),
    ]:
        full.resize((size, size), Image.LANCZOS).save(os.path.join(OUT_DIR, name), optimize=True)

    # 마스커블: 중앙 80% 아트를 부드러운 배경 위에 페더 합성해 안전 영역 확보
    S = 1254
    art_size = 1000
    budget = 80  # 테두리 페더 폭
    fa = np.array(full).astype(np.float32)
    c = 140
    tl, tr, bl, br = fa[c, c], fa[c, -c - 1], fa[-c - 1, c], fa[-c - 1, -c - 1]
    ty = np.linspace(0, 1, S, dtype=np.float32)[:, None, None]
    tx = np.linspace(0, 1, S, dtype=np.float32)[None, :, None]
    top_row = tl * (1 - tx) + tr * tx
    bot_row = bl * (1 - tx) + br * tx
    bg = top_row * (1 - ty) + bot_row * ty
    art = np.array(full.resize((art_size, art_size), Image.LANCZOS)).astype(np.float32)
    off = (S - art_size) // 2
    mask = np.ones((art_size, art_size), np.float32)
    ramp = np.linspace(0, 1, budget, dtype=np.float32)
    for i in range(budget):
        mask[i, :] *= ramp[i]
        mask[-1 - i, :] *= ramp[i]
        mask[:, i] *= ramp[i]
        mask[:, -1 - i] *= ramp[i]
    mask = mask[..., None]
    region = bg[off:off + art_size, off:off + art_size]
    bg[off:off + art_size, off:off + art_size] = art * mask + region * (1 - mask)
    Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB").resize((512, 512), Image.LANCZOS).save(
        os.path.join(OUT_DIR, "icon-maskable-512.png"), optimize=True
    )
    print("아이콘 저장 완료:", OUT_DIR)


if __name__ == "__main__":
    main()
