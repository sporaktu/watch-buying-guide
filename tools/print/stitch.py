#!/usr/bin/env python3
"""Stitch side-by-side comparison plates (site/garage/ vs 1:10 printable H3C model) and
3-panel suspension articulation triptychs (Droop / Rest / Full Bump)."""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

PRINT_ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/gray/Pictures/watch3d/bronco-raptor/print"


def load_font(size):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    ):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def make_side_by_side(left_path, right_path, out_path, title, left_label, right_label):
    if not (os.path.exists(left_path) and os.path.exists(right_path)):
        print(f"Skipping {out_path}: missing input")
        return
    im_l = Image.open(left_path).convert("RGB")
    im_r = Image.open(right_path).convert("RGB")
    w, h = 960, 600
    im_l = im_l.resize((w, h), Image.Resampling.LANCZOS)
    im_r = im_r.resize((w, h), Image.Resampling.LANCZOS)

    hdr_h = 54
    sub_h = 34
    gap = 12
    canvas = Image.new("RGB", (w * 2 + gap * 3, h + hdr_h + sub_h + gap * 2), (24, 28, 34))
    draw = ImageDraw.Draw(canvas)
    f_title = load_font(24)
    f_sub = load_font(17)

    draw.text((gap + 6, 14), title, fill=(246, 248, 250), font=f_title)
    draw.rectangle([gap, hdr_h, gap + w, hdr_h + sub_h], fill=(42, 50, 62))
    draw.rectangle([gap * 2 + w, hdr_h, gap * 2 + w * 2, hdr_h + sub_h], fill=(15, 76, 145))
    draw.text((gap + 14, hdr_h + 7), left_label, fill=(230, 236, 242), font=f_sub)
    draw.text((gap * 2 + w + 14, hdr_h + 7), right_label, fill=(255, 255, 255), font=f_sub)

    canvas.paste(im_l, (gap, hdr_h + sub_h))
    canvas.paste(im_r, (gap * 2 + w, hdr_h + sub_h))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    canvas.save(out_path, optimize=True)
    print(f"Saved {out_path}")


def make_triptych(paths_and_labels, out_path, title):
    imgs = []
    for p, lbl in paths_and_labels:
        if not os.path.exists(p):
            print(f"Skipping {out_path}: missing {p}")
            return
        imgs.append((Image.open(p).convert("RGB"), lbl))
    w, h = 640, 400
    hdr_h = 50
    sub_h = 30
    gap = 10
    canvas = Image.new("RGB", (w * len(imgs) + gap * (len(imgs) + 1), h + hdr_h + sub_h + gap * 2), (24, 28, 34))
    draw = ImageDraw.Draw(canvas)
    f_title = load_font(22)
    f_sub = load_font(16)
    draw.text((gap + 6, 12), title, fill=(246, 248, 250), font=f_title)
    for idx, (im, lbl) in enumerate(imgs):
        x0 = gap + idx * (w + gap)
        im_r = im.resize((w, h), Image.Resampling.LANCZOS)
        draw.rectangle([x0, hdr_h, x0 + w, hdr_h + sub_h], fill=(42, 50, 62))
        draw.text((x0 + 12, hdr_h + 6), lbl, fill=(235, 242, 248), font=f_sub)
        canvas.paste(im_r, (x0, hdr_h + sub_h))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    canvas.save(out_path, optimize=True)
    print(f"Saved {out_path}")


def main():
    body_dir = os.path.join(PRINT_ROOT, "body")
    ref_dir = os.path.join(body_dir, "_garage-ref")
    chassis_dir = os.path.join(PRINT_ROOT, "chassis")

    angles = [
        ("front-3q", "Front 3/4 Comparison - site/garage/ vs 1:10 Printable H3C Model"),
        ("side",     "Driver Side Comparison - site/garage/ vs 1:10 Printable H3C Model"),
        ("rear-3q",  "Rear 3/4 Comparison - site/garage/ vs 1:10 Printable H3C Model"),
        ("front",    "Front Comparison - FORD Grille, Amber DRLs & Silver Skid Plate"),
        ("rear",     "Rear Comparison - Spare Wheel, Tail Lamps, Bucking Horse & Dual Exhaust"),
    ]
    for aid, title in angles:
        make_side_by_side(
            os.path.join(ref_dir, f"garage-{aid}.png"),
            os.path.join(body_dir, f"full-truck-{aid}.png"),
            os.path.join(body_dir, f"compare-{aid}.png"),
            title,
            "Reference: site/garage/ Bronco Raptor (Velocity Blue, Base Spec)",
            "Printable 1:10 Model: 9-Filament Bambu Lab H3C Solids (7 Plates)",
        )

    make_triptych(
        [
            (os.path.join(chassis_dir, "chassis-pose-droop.png"), "Full Droop (-21.5 mm F / -24.0 mm R)"),
            (os.path.join(chassis_dir, "chassis-pose-rest.png"),  "Ride Height / Rest (0 mm)"),
            (os.path.join(chassis_dir, "chassis-pose-bump.png"),  "Full Bump (+11.5 mm F / +11.6 mm R)"),
        ],
        os.path.join(chassis_dir, "chassis-droop-rest-bump.png"),
        "Stage 2 Rolling Chassis - Suspension Travel Verification (33.0 mm F / 35.6 mm R, 0 Collisions)",
    )

    make_triptych(
        [
            (os.path.join(body_dir, "full-truck-pose-droop.png"), "Full Droop (-21.5 mm F / -24.0 mm R)"),
            (os.path.join(body_dir, "full-truck-pose-rest.png"),  "Ride Height / Rest (0 mm)"),
            (os.path.join(body_dir, "full-truck-pose-bump.png"),  "Full Bump (+11.5 mm F / +11.6 mm R)"),
        ],
        os.path.join(body_dir, "full-truck-droop-rest-bump.png"),
        "Full Assembled 1:10 Bronco Raptor - Suspension Articulation & Fender Arch Clearance (0 Collisions)",
    )


if __name__ == "__main__":
    main()
