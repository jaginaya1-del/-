#!/usr/bin/env python3
# 오운완 챌린지 PWA 앱 아이콘 생성 — 주황→핑크 그라데이션 배경 위 트로피(🏆) + 반짝이
#   사용법: python3 tools/make_challenge_icon.py   (저장소 루트에서 실행)
#   결과: workout-challenge/icon-192.png, icon-512.png, icon-maskable-512.png,
#         apple-touch-icon.png, favicon-32.png
#   (Noto Color Emoji 가 없으면 트로피 대신 단순한 왕관/별 도형은 그리지 않고 오류를 냅니다.)

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "workout-challenge")
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"

SS = 4
BASE = 512
W = BASE * SS

TOP = np.array([255, 150, 60], np.float32)    # #FF963C
BOT = np.array([255, 61, 127], np.float32)    # #FF3D7F
GLOW = np.array([255, 232, 190], np.float32)

YY, XX = np.mgrid[0:W, 0:W].astype(np.float32)


def mix(a, b, w):
    if w.ndim == 2:
        w = w[..., None]
    return a * (1.0 - w) + b * w


def background():
    # 대각선 그라데이션 (좌상단 → 우하단)
    t = np.clip((XX / (W - 1)) * 0.55 + (YY / (W - 1)) * 0.45, 0, 1).astype(np.float32)
    bg = mix(TOP, BOT, t)

    # 가운데 위 밝은 빛무리
    d = np.sqrt((XX - 0.5 * W) ** 2 + ((YY - 0.42 * W) * 1.05) ** 2) / (0.62 * W)
    glow = np.clip(1.0 - d, 0, 1) ** 2.0
    bg = mix(bg, GLOW, glow * 0.55)

    # 옅은 햇살 결
    dc = np.sqrt((XX - 0.5 * W) ** 2 + (YY - 0.5 * W) ** 2) / (0.72 * W)
    ang = np.arctan2(YY - 0.5 * W, XX - 0.5 * W)
    rays = (np.cos(ang * 14) * 0.5 + 0.5) ** 3 * np.clip(1.0 - dc * 1.1, 0, 1)
    bg = mix(bg, np.array([255, 244, 222], np.float32), rays * 0.12)

    # 모서리 살짝 진하게
    vig = np.clip((dc - 0.55) / 0.45, 0, 1) ** 1.6
    bg = mix(bg, np.array([224, 42, 104], np.float32), vig * 0.25)
    return bg


def sparkle(draw, cx, cy, r, alpha=255):
    pts = [
        (cx, cy - r), (cx + r * 0.18, cy - r * 0.18), (cx + r, cy),
        (cx + r * 0.18, cy + r * 0.18), (cx, cy + r),
        (cx - r * 0.18, cy + r * 0.18), (cx - r, cy),
        (cx - r * 0.18, cy - r * 0.18),
    ]
    draw.polygon(pts, fill=(255, 255, 255, alpha))


def emoji_layer(ch, size_px):
    """Noto Color Emoji 의 109px 비트맵 스트라이크를 size_px(캔버스 픽셀) 크기로 키워 RGBA 레이어로."""
    strike = 109
    f = ImageFont.truetype(EMOJI_FONT, strike)
    tmp = Image.new("RGBA", (strike * 2, strike * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    d.text((strike // 2, strike // 4), ch, font=f, embedded_color=True)
    bbox = tmp.getbbox()
    tmp = tmp.crop(bbox)
    scale = size_px / max(tmp.size)
    w = max(1, int(round(tmp.width * scale)))
    h = max(1, int(round(tmp.height * scale)))
    return tmp.resize((w, h), Image.LANCZOS)


def compose(maskable=False):
    bg = background()
    art = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # 마스커블이면 안쪽 80% 안에만 그림을 그린다
    inner = 0.80 if maskable else 0.94

    # 흰 원형 판 (살짝 투명)
    plate = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    pr = W * inner * 0.385
    cx, cy = W * 0.5, W * 0.5
    pd.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=(255, 255, 255, 36),
               outline=(255, 255, 255, 120), width=int(W * 0.012))
    art = Image.alpha_composite(art, plate)

    # 트로피 크기
    em = emoji_layer("🏆", int(W * inner * 0.50))

    # 그림자
    sh = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    sh_alpha = em.split()[3].point(lambda v: int(v * 0.35))
    sh_layer = Image.new("RGBA", em.size, (90, 10, 40, 255))
    sh_layer.putalpha(sh_alpha)
    sh.paste(sh_layer, (int((W - em.width) / 2) + int(W * 0.012), int((W - em.height) / 2) + int(W * 0.024)), sh_layer)
    sh = sh.filter(ImageFilter.GaussianBlur(W * 0.018))
    art = Image.alpha_composite(art, sh)
    art.alpha_composite(em, (int((W - em.width) / 2), int((W - em.height) / 2)))

    # 반짝이
    sp = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sp)
    sparkle(sd, W * 0.22, W * 0.24, W * 0.045, 235)
    sparkle(sd, W * 0.79, W * 0.30, W * 0.032, 215)
    sparkle(sd, W * 0.76, W * 0.74, W * 0.040, 225)
    sparkle(sd, W * 0.24, W * 0.75, W * 0.026, 200)
    art = Image.alpha_composite(art, sp)

    return art.convert("RGB")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    full = compose(maskable=False)
    maskable = compose(maskable=True)

    for name, size in [
        ("icon-512.png", 512),
        ("icon-192.png", 192),
        ("apple-touch-icon.png", 180),
        ("favicon-32.png", 32),
    ]:
        full.resize((size, size), Image.LANCZOS).save(os.path.join(OUT_DIR, name), optimize=True)
    maskable.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT_DIR, "icon-maskable-512.png"), optimize=True)
    print("아이콘 저장 완료:", OUT_DIR)


if __name__ == "__main__":
    main()
