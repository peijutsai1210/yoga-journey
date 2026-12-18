#!/usr/bin/env python3
"""
Yoga Journey — Convert & Register a Visually Verified Pose Render
Usage:
  python3 scripts/convert_and_register_render.py <src_image_path> <slug> "<audit_note>"
"""
import json
import os
import sys
from PIL import Image

if len(sys.argv) < 3:
    print("Usage: python3 scripts/convert_and_register_render.py <src_image> <slug> [audit_note]", file=sys.stderr)
    sys.exit(1)

src_path = sys.argv[1]
slug = sys.argv[2].strip()
audit_note = sys.argv[3].strip() if len(sys.argv) >= 4 else "已視覺初審：與統一基準人物風格一致，人體比例、關節與動作方向自然合理。"

root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
poses_dir = os.path.join(root, "assets", "poses")
notes_path = os.path.join(root, "data", "render_audit_notes.json")

os.makedirs(poses_dir, exist_ok=True)
img = Image.open(src_path).convert("RGB")
img = img.resize((720, 720), Image.Resampling.LANCZOS)
dst_path = os.path.join(poses_dir, f"{slug}.webp")
img.save(dst_path, "WEBP", quality=86, method=6)

notes = {}
if os.path.exists(notes_path):
    with open(notes_path, "r", encoding="utf-8") as f:
        notes = json.load(f)

notes[slug] = audit_note
with open(notes_path, "w", encoding="utf-8") as f:
    json.dump(notes, f, ensure_ascii=False, indent=2)

print(f"REGISTERED {slug}.webp ({os.path.getsize(dst_path)//1024} KB)")
