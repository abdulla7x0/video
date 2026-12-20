#!/usr/bin/env python3
"""
Generates 10 unique, seamless 4-second looping motion-preview MP4 videos (+ poster JPGs)
for the SkillReel launch catalog using Pillow + FFmpeg (H.264 yuv420p, +faststart).
These are original procedural style demo previews; replace any file in
apps/web/public/demos/<slug>.mp4 with real rendered videos anytime.
"""
import math
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = Path(__file__).resolve().parents[1] / "apps" / "web" / "public" / "demos"
OUT_DIR.mkdir(parents=True, exist_ok=True)

W, H = 640, 360
FPS = 24
DURATION = 4
FRAMES = FPS * DURATION

FONT_SANS_BOLD = "/usr/share/fonts/chromeos/croscore/Arimo-Bold.ttf"
FONT_SANS = "/usr/share/fonts/chromeos/croscore/Arimo-Regular.ttf"
FONT_SERIF_BOLD = "/usr/share/fonts/chromeos/crosextra/Caladea-Bold.ttf"
FONT_MONO_BOLD = "/usr/share/fonts/chromeos/croscore/Cousine-Bold.ttf"

def load_font(path: str, size: int):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()

F_TITLE = load_font(FONT_SANS_BOLD, 28)
F_BIG = load_font(FONT_SANS_BOLD, 42)
F_SERIF = load_font(FONT_SERIF_BOLD, 34)
F_SUB = load_font(FONT_SANS, 16)
F_MONO = load_font(FONT_MONO_BOLD, 14)
F_SMALL = load_font(FONT_MONO_BOLD, 12)

def hex_rgb(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def lerp(a, b, t):
    return a + (b - a) * t

def base_bg(c1, c2, grid_alpha=18):
    img = Image.new("RGB", (W, H), hex_rgb(c1))
    d = ImageDraw.Draw(img, "RGBA")
    r1, g1, b1 = hex_rgb(c1)
    r2, g2, b2 = hex_rgb(c2)
    for y in range(0, H, 4):
        t = y / H
        d.rectangle([0, y, W, y + 4], fill=(int(lerp(r1, r2, t)), int(lerp(g1, g2, t)), int(lerp(b1, b2, t)), 255))
    for x in range(0, W, 32):
        d.line([(x, 0), (x, H)], fill=(255, 255, 255, grid_alpha), width=1)
    for y in range(0, H, 32):
        d.line([(0, y), (W, y)], fill=(255, 255, 255, grid_alpha), width=1)
    return img

def add_hud(img, label: str, tag: str, accent: str, t: float):
    d = ImageDraw.Draw(img, "RGBA")
    ac = hex_rgb(accent)
    # Subtle progress bar along bottom edge
    d.rectangle([0, H - 4, W, H], fill=(255, 255, 255, 25))
    d.rectangle([0, H - 4, int(W * t), H], fill=(*ac, 230))
    # Top-left live style label pill
    d.rounded_rectangle([18, 16, 18 + len(tag) * 8 + 30, 42], radius=13, fill=(9, 9, 11, 185), outline=(*ac, 140), width=1)
    d.ellipse([28, 25, 36, 33], fill=(*ac, 255))
    d.text((42, 22), tag, font=F_SMALL, fill=(245, 245, 248, 255))
    # Bottom-left caption label
    d.text((20, H - 34), label, font=F_SMALL, fill=(210, 210, 220, 215))

def render_stickman(t: float):
    img = base_bg("#09090b", "#18122b")
    d = ImageDraw.Draw(img, "RGBA")
    ang = t * 2 * math.pi
    # Floor perspective grid & spotlight
    d.ellipse([110, 248, 530, 316], fill=(139, 92, 246, 48))
    for i in range(-4, 5):
        d.line([(320 + i * 28, 210), (320 + i * 95, 330)], fill=(139, 92, 246, 38), width=1)
    # Glowing hero monolith prop
    float_y = math.sin(ang) * 8
    d.rounded_rectangle([405, 112 + float_y, 492, 245 + float_y], radius=10, fill=(24, 24, 34, 245), outline=(245, 181, 68, 230), width=3)
    d.text((422, 164 + float_y), "IDEA", font=F_MONO, fill=(245, 181, 68, 255))
    # Animated stickman walking & pointing
    walk = math.sin(ang * 2) * 18
    bob = abs(math.sin(ang * 2)) * 5
    cx = 235 + math.sin(ang) * 20
    hy = 122 - bob
    # Shadow
    d.ellipse([cx - 32, 266, cx + 32, 282], fill=(0, 0, 0, 120))
    # Legs
    d.line([(cx, 206 - bob), (cx - walk, 272)], fill=(250, 250, 250, 255), width=8)
    d.line([(cx, 206 - bob), (cx + walk, 272)], fill=(250, 250, 250, 255), width=8)
    # Torso
    d.line([(cx, 152 - bob), (cx, 208 - bob)], fill=(250, 250, 250, 255), width=9)
    # Arms (right pointing toward hero prop)
    d.line([(cx, 166 - bob), (cx - 38, 198 - bob)], fill=(250, 250, 250, 255), width=7)
    d.line([(cx, 166 - bob), (378, 158 + float_y)], fill=(250, 250, 250, 255), width=7)
    # Head
    d.ellipse([cx - 24, hy - 24, cx + 24, hy + 24], fill=(250, 250, 250, 255))
    # Subtitles
    words = ["STOP", "WAITING", "TO", "START"]
    active = int(t * len(words)) % len(words)
    sx = 175
    for i, w in enumerate(words):
        col = (245, 181, 68, 255) if i == active else (255, 255, 255, 180)
        d.text((sx, 294), w, font=F_MONO, fill=col)
        sx += len(w) * 11 + 14
    add_hud(img, "DEMO PREVIEW · 3D STICKMAN", "9:16 SHORTS", "#8B5CF6", t)
    return img

def render_human_body(t: float):
    img = base_bg("#06131a", "#0d2530")
    d = ImageDraw.Draw(img, "RGBA")
    ang = t * 2 * math.pi
    cx, cy = 320, 178
    # Pulsing biological scan rings
    for i in range(3):
        r = 58 + i * 28 + math.sin(ang - i * 0.8) * 8
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(6, 182, 212, max(40, 180 - i * 50)), width=2)
    # Heart/neuron core pulse
    beat = 1 + 0.14 * max(0, math.sin(ang * 2))
    cr = int(34 * beat)
    d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=(34, 197, 94, 70), outline=(34, 197, 94, 240), width=3)
    d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=(250, 250, 250, 255))
    # ECG waveform sweeping horizontally
    pts = []
    for x in range(40, 600, 6):
        phase = ((x / 600) - t) * 4 * math.pi
        val = math.sin(phase) * 10
        if abs((x / 600) - ((t * 1.1) % 1.0)) < 0.04:
            val -= 38 * math.cos(((x / 600) - ((t * 1.1) % 1.0)) * 35)
        pts.append((x, 265 + val))
    d.line(pts, fill=(34, 197, 94, 225), width=3)
    d.text((64, 86), "NEURAL ACTIVITY · CUTAWAY", font=F_MONO, fill=(6, 182, 212, 255))
    d.text((402, 160), f"BPM  {72 + int(math.sin(ang)*4)}", font=F_MONO, fill=(250, 250, 250, 230))
    add_hud(img, "DEMO PREVIEW · ANATOMY EXPLAINER", "9:16 SHORTS", "#22C55E", t)
    return img

def render_gaming_shorts(t: float):
    img = base_bg("#0b1024", "#1b1140")
    d = ImageDraw.Draw(img, "RGBA")
    ang = t * 2 * math.pi
    def draw_cube(cx, cy, s, c_top, c_left, c_right):
        d.polygon([(cx, cy - s), (cx + s, cy - s*0.45), (cx, cy + s*0.1), (cx - s, cy - s*0.45)], fill=c_top)
        d.polygon([(cx - s, cy - s*0.45), (cx, cy + s*0.1), (cx, cy + s*0.9), (cx - s, cy + s*0.35)], fill=c_left)
        d.polygon([(cx + s, cy - s*0.45), (cx, cy + s*0.1), (cx, cy + s*0.9), (cx + s, cy + s*0.35)], fill=c_right)
    draw_cube(320, 212 + math.sin(ang)*5, 76, (59,130,246,255), (30,58,138,255), (96,165,250,255))
    draw_cube(190, 155 + math.sin(ang+1.6)*14, 34, (245,181,68,255), (161,98,7,255), (253,224,71,255))
    draw_cube(452, 138 + math.sin(ang+3.1)*12, 30, (236,72,153,255), (131,24,67,255), (244,114,182,255))
    d.rounded_rectangle([208, 60, 432, 96], radius=8, fill=(24, 24, 36, 220), outline=(96, 165, 250, 220), width=2)
    d.text((232, 70), "PLOT TWIST · 00:0" + str(1 + int(t * 4)), font=F_MONO, fill=(250, 250, 250, 255))
    add_hud(img, "DEMO PREVIEW · GAMING STORY", "9:16 SHORTS", "#3B82F6", t)
    return img

def render_facts_shorts(t: float):
    img = base_bg("#07140d", "#14291b")
    d = ImageDraw.Draw(img, "RGBA")
    facts = [
        ("FACT 01", "Fast hooks retain viewers"),
        ("FACT 02", "Visual cut every 2.5 sec"),
        ("FACT 03", "Captions inside safe zone"),
    ]
    idx = int(t * 3) % 3
    sub_t = (t * 3) % 1.0
    offset = int((1 - min(1, sub_t * 5)) * 28)
    head, body = facts[idx]
    d.rounded_rectangle([88, 92 + offset, 552, 260 + offset], radius=18, fill=(17, 24, 20, 240), outline=(34, 197, 94, 220), width=2)
    d.text((120, 124 + offset), head, font=F_MONO, fill=(34, 197, 94, 255))
    d.text((120, 168 + offset), body, font=F_TITLE, fill=(250, 250, 250, 255))
    # Progress pills
    for i in range(3):
        col = (34, 197, 94, 255) if i == idx else (255, 255, 255, 60)
        d.rounded_rectangle([260 + i * 44, 228 + offset, 294 + i * 44, 236 + offset], radius=4, fill=col)
    add_hud(img, "DEMO PREVIEW · RAPID FACTS", "9:16 SHORTS", "#22C55E", t)
    return img

def render_history_doc(t: float):
    img = base_bg("#100e0b", "#211912", grid_alpha=10)
    d = ImageDraw.Draw(img, "RGBA")
    # Editorial paper card tilted slightly / animated highlighter swipe
    d.rounded_rectangle([76, 68, 564, 292], radius=8, fill=(245, 241, 232, 250))
    # Highlighter wipe
    wipe = min(1.0, (t * 1.4))
    d.rectangle([108, 112, 108 + int(320 * wipe), 146], fill=(245, 181, 68, 220))
    d.text((112, 108), "CHAPTER I · 2560 BCE", font=F_SERIF, fill=(20, 18, 15, 255))
    # Animated rising data bars
    bars = [0.45, 0.72, 0.92, 0.61, 0.84]
    for i, bh in enumerate(bars):
        grow = min(1.0, max(0.0, t * 2.5 - i * 0.18))
        h = int(105 * bh * grow)
        x = 112 + i * 74
        col = (239, 68, 68, 240) if i == 2 else (28, 25, 23, 230)
        d.rectangle([x, 268 - h, x + 46, 268], fill=col)
    d.line([(104, 268), (528, 268)], fill=(40, 36, 30, 220), width=2)
    add_hud(img, "DEMO PREVIEW · HISTORY DOCUMENTARY", "16:9 LONG-FORM", "#F5B544", t)
    return img

def render_mystery_doc(t: float):
    img = base_bg("#06070a", "#141016", grid_alpha=14)
    d = ImageDraw.Draw(img, "RGBA")
    ang = t * 2 * math.pi
    # Atmospheric radar / map lines
    pts = [(60, 230), (150, 175), (240, 200), (338, 132), (435, 168), (575, 108)]
    d.line(pts, fill=(100, 116, 139, 200), width=2)
    # Pulsing red clue pin
    px, py = 338, 132
    r = 12 + (t * 48) % 44
    alpha = int(max(0, 220 * (1 - ((t * 48) % 44) / 44)))
    d.ellipse([px - r, py - r, px + r, py + r], outline=(239, 68, 68, alpha), width=3)
    d.ellipse([px - 7, py - 7, px + 7, py + 7], fill=(239, 68, 68, 255))
    # Subtle scanline sweep
    sy = int(60 + ((t * 240) % 240))
    d.line([(40, sy), (600, sy)], fill=(239, 68, 68, 45), width=2)
    d.text((64, 72), "02:14 UTC · SIGNAL LOST", font=F_MONO, fill=(239, 68, 68, 240))
    d.text((64, 98), "CASE FILE #019 · CHAPTER 02", font=F_SMALL, fill=(148, 163, 184, 220))
    add_hud(img, "DEMO PREVIEW · MYSTERY DOC", "16:9 LONG-FORM", "#EF4444", t)
    return img

def render_emotional_2d(t: float):
    img = base_bg("#1e1033", "#581c5c", grid_alpha=0)
    d = ImageDraw.Draw(img, "RGBA")
    # Warm sun glow
    sun_y = 148 + math.sin(t * 2 * math.pi) * 8
    d.ellipse([240, sun_y - 80, 400, sun_y + 80], fill=(253, 224, 71, 65))
    d.ellipse([272, sun_y - 48, 368, sun_y + 48], fill=(251, 146, 60, 230))
    # Multiplane parallax hills
    shift1 = int(t * 60)
    shift2 = int(t * 110)
    d.polygon([(0, 360), (0, 230)] + [(x, 225 + int(22 * math.sin((x + shift1) / 70))) for x in range(0, 660, 20)] + [(640, 360)], fill=(76, 29, 92, 230))
    d.polygon([(0, 360), (0, 270)] + [(x, 268 + int(18 * math.sin((x + shift2) / 52))) for x in range(0, 660, 20)] + [(640, 360)], fill=(24, 12, 34, 255))
    # Floating dust motes
    for i in range(18):
        mx = (i * 47 + t * 80) % W
        my = (i * 31 - t * 40) % 250 + 30
        d.ellipse([mx, my, mx + 4, my + 4], fill=(253, 230, 138, 170))
    d.text((146, 92), "Illustrated 2D Parallax", font=F_SERIF, fill=(254, 243, 199, 240))
    add_hud(img, "DEMO PREVIEW · 2D STORYTELLING", "16:9 LONG-FORM", "#EC4899", t)
    return img

def render_science_3d(t: float):
    img = base_bg("#060b12", "#101e30", grid_alpha=18)
    d = ImageDraw.Draw(img, "RGBA")
    ang = t * 2 * math.pi
    cx, cy = 320, 180
    # Orbiting electron / turbine precision rings
    for i in range(3):
        tilt = i * math.pi / 3 + ang * 0.5
        pts = []
        for s in range(60):
            a = s / 60 * 2 * math.pi
            x = math.cos(a) * 112
            y = math.sin(a) * 42
            rx = x * math.cos(tilt) - y * math.sin(tilt)
            ry = x * math.sin(tilt) + y * math.cos(tilt)
            pts.append((cx + rx, cy + ry))
        d.line(pts + [pts[0]], fill=(56, 189, 248, 175), width=2)
    # Orbiting glowing node
    nx = cx + math.cos(ang) * 112
    ny = cy + math.sin(ang) * 42
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=(139, 92, 246, 180), outline=(250, 250, 250, 240), width=2)
    d.ellipse([nx - 8, ny - 8, nx + 8, ny + 8], fill=(56, 189, 248, 255))
    d.text((40, 74), "MACRO CUTAWAY · 85MM DOF", font=F_MONO, fill=(56, 189, 248, 230))
    add_hud(img, "DEMO PREVIEW · SCIENCE 3D", "16:9 LONG-FORM", "#38BDF8", t)
    return img

def render_product_showcase(t: float):
    img = base_bg("#0c0a09", "#1c1917", grid_alpha=12)
    d = ImageDraw.Draw(img, "RGBA")
    ang = t * 2 * math.pi
    # Studio pedestal & sweeping sheen
    d.ellipse([200, 242, 440, 278], fill=(245, 181, 68, 45))
    d.rounded_rectangle([240, 92 + math.sin(ang)*5, 400, 250 + math.sin(ang)*5], radius=24, fill=(32, 30, 36, 255), outline=(245, 181, 68, 230), width=3)
    # Moving highlight bar
    sx = int(220 + t * 200)
    d.line([(sx, 92), (sx + 24, 250)], fill=(255, 255, 255, 70), width=14)
    d.text((266, 158 + math.sin(ang)*5), "STUDIO", font=F_TITLE, fill=(245, 181, 68, 255))
    add_hud(img, "DEMO PREVIEW · PRODUCT REEL", "9:16 SHORTS", "#F5B544", t)
    return img

def render_educational(t: float):
    img = base_bg("#0c0a16", "#1a1430", grid_alpha=16)
    d = ImageDraw.Draw(img, "RGBA")
    chapters = ["01  CONCEPT", "02  HOW IT WORKS", "03  REAL EXAMPLE"]
    active = int(t * 3) % 3
    for i, ch in enumerate(chapters):
        y = 88 + i * 62
        is_on = i == active
        fill = (139, 92, 246, 55) if is_on else (24, 24, 30, 220)
        outline = (139, 92, 246, 240) if is_on else (255, 255, 255, 35)
        d.rounded_rectangle([88, y, 552, y + 48], radius=12, fill=fill, outline=outline, width=2)
        d.text((116, y + 15), ch, font=F_MONO, fill=(250, 250, 250, 255) if is_on else (161, 161, 170, 220))
        if is_on:
            d.ellipse([518, y + 18, 530, y + 30], fill=(34, 197, 94, 255))
    add_hud(img, "DEMO PREVIEW · LESSON CHAPTERS", "16:9 LONG-FORM", "#8B5CF6", t)
    return img

SKILLS = [
    ("stickman-explainer", render_stickman),
    ("human-body-explainer", render_human_body),
    ("gaming-story-shorts", render_gaming_shorts),
    ("interesting-facts-shorts", render_facts_shorts),
    ("cinematic-history-documentary", render_history_doc),
    ("mystery-and-investigation", render_mystery_doc),
    ("emotional-storytelling", render_emotional_2d),
    ("realistic-science-explainer", render_science_3d),
    ("product-showcase", render_product_showcase),
    ("long-form-educational-video", render_educational),
]

def build_video(slug: str, renderer):
    mp4_path = OUT_DIR / f"{slug}.mp4"
    jpg_path = OUT_DIR / f"{slug}.jpg"
    proc = subprocess.Popen(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{W}x{H}", "-r", str(FPS),
            "-i", "-",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "26",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            str(mp4_path),
        ],
        stdin=subprocess.PIPE,
    )
    assert proc.stdin is not None
    for i in range(FRAMES):
        t = i / FRAMES
        frame = renderer(t)
        if i == FRAMES // 3:
            frame.save(jpg_path, "JPEG", quality=86)
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"FFmpeg failed for {slug} (exit {rc})")
    print(f"Generated {slug}.mp4 ({mp4_path.stat().st_size // 1024} KB)")

if __name__ == "__main__":
    for slug, fn in SKILLS:
        build_video(slug, fn)
    print(f"Done! {len(SKILLS)} demo videos saved in {OUT_DIR}")
