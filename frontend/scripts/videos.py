"""
Prepares the site videos from the raw phone clips in project_images_ss/VIDEOS.

The clips play as tiles in the photo wall (4:3), so each one is made into a
locked-off 4:3 shot: no pan, no zoom, no shake while it plays.

  1. take only a stretch where the phone was held fairly still (CLIPS below)
  2. track the camera frame to frame (feature points, similarity transform)
     and undo all of its movement relative to the first frame, zoom included
  3. cut the largest 4:3 window that stays inside every frame, so no edge
     ever shows, and scale it to 480x360
  4. blend the end into the start, so it loops with no visible restart
  5. encode, without sound:
       public/videos/<name>.webm  AV1, small, for browsers that play it
       public/videos/<name>.mp4   H.264, plays everywhere
       public/videos/<name>.webp  poster, shown until the clip plays

Run from frontend/ (needs ffmpeg with libx264 and libsvtav1, and uv):
  uv run --with opencv-python-headless --with numpy scripts/videos.py [-f]
Existing outputs are kept; -f rebuilds all.
"""

import os
import subprocess
import sys

import cv2
import numpy as np

SRC = "../project_images_ss/VIDEOS"
OUT = "public/videos"
OUT_W, OUT_H = 480, 360
# seconds at the end that are blended into the start, so the clip loops
# with no visible restart (the shot is locked off, so only what moves
# dissolves; the background stays put). Picked per clip within this range:
# the loop point goes where the footage moves least.
OVERLAP = (0.6, 1.0)

# name, source, start, end (seconds), height of the subject (0 = top of the
# portrait frame, 1 = bottom). The stretches were found by measuring the
# camera motion: the least sideways drift and no zoom. The 4:3 window is a
# band across the portrait frame, centred on the subject where it fits.
CLIPS = [
    ("dismantling-1", "DISMANTILING_3.mp4", 23.1, 32.0, 0.3),  # excavator on the rubble
    ("dismantling-2", "DISMANTILING_3.mp4", 0.0, 4.7, 0.22),  # breaker on the slab
    ("dismantling-3", "DISMANTLING.mp4", 6.6, 14.2, 0.38),  # excavator and crew (after the phone's zoom-in)
    ("dismantling-4", "DISMANTLING_2.mp4", 0.0, 3.2, 0.22),  # scaffolding coming down (then the phone wanders)
]


def read(path, start, end):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    cap.set(cv2.CAP_PROP_POS_MSEC, start * 1000)
    frames = []
    while cap.get(cv2.CAP_PROP_POS_MSEC) < end * 1000:
        ok, f = cap.read()
        if not ok:
            break
        frames.append(f)
    return frames, fps


def camera_path(frames):
    """3x3 transforms taking each frame's pixels to the first frame's."""
    to_first = [np.eye(3)]
    prev = cv2.cvtColor(frames[0], cv2.COLOR_BGR2GRAY)
    for f in frames[1:]:
        cur = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        m = None
        p0 = cv2.goodFeaturesToTrack(prev, 400, 0.01, 10)
        if p0 is not None:
            p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, cur, p0, None)
            good = st.ravel() == 1
            if good.sum() >= 12:
                # current -> previous; RANSAC ignores what moves on its own
                m, _ = cv2.estimateAffinePartial2D(p1[good], p0[good], method=cv2.RANSAC, ransacReprojThreshold=2)
        step = np.eye(3)
        if m is not None:
            step[:2] = m
        to_first.append(to_first[-1] @ step)
        prev = cur
    return to_first


def inside_all(quads, cx, cy, w, h):
    corners = [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]
    return all(cv2.pointPolygonTest(q, c, False) >= 0 for q in quads for c in corners)


def crop_window(frames, to_first, subject):
    """Largest 4:3 window (in first-frame pixels) inside every frame, as
    near the subject's height as the frames allow."""
    h, w = frames[0].shape[:2]
    box = np.array([[0, 0, 1], [w, 0, 1], [w, h, 1], [0, h, 1]], float).T
    quads = [(t @ box)[:2].T.astype(np.float32).reshape(-1, 1, 2) for t in to_first]
    # centre: the middle of the area every frame covers
    common = np.full((h, w), 255, np.uint8)
    for q in quads:
        m = np.zeros((h, w), np.uint8)
        cv2.fillConvexPoly(m, np.round(q.reshape(-1, 2)).astype(np.int32), 255)
        common &= m
    ys, xs = np.nonzero(common)

    def widest(cy):
        # centred across the common area at this height
        band = np.abs(ys - cy) < h * 0.12
        cx = float(xs[band].mean()) if band.any() else float(xs.mean())
        lo, hi = 0.0, float(w)
        for _ in range(30):
            mid = (lo + hi) / 2
            if inside_all(quads, cx, cy, mid, mid * OUT_H / OUT_W):
                lo = mid
            else:
                hi = mid
        return cx, lo

    # from the subject's height toward the middle of the common area, take
    # the first height that still allows a window at least 90% of the best
    heights = np.linspace(subject * h, ys.mean(), 12)
    tries = [(cy, *widest(cy)) for cy in heights]
    best = max(t[2] for t in tries)
    cy, cx, cw = next(t for t in tries if t[2] >= best * 0.9)
    return cx, cy, cw, cw * OUT_H / OUT_W


def seamless(frames, fps):
    """Loops without a seam: the last k frames fade into the first k, and
    the loop starts right after them, so the last frame leads straight into
    the first. k puts that step at the stillest moment in range."""
    n = len(frames)
    step = lambda i: float(np.abs(frames[i - 1].astype(np.int16) - frames[i]).mean())
    k = min(range(round(OVERLAP[0] * fps), round(OVERLAP[1] * fps) + 1), key=step)
    tail = []
    for i in range(k):
        a = (i + 1) / (k + 1)  # 0 -> 1: from the end of the take to its start
        tail.append(cv2.addWeighted(frames[n - k + i], 1 - a, frames[i], a, 0))
    return frames[k : n - k] + tail


def denoise(frames):
    """Light grain removal (the encoder pulses on phone noise). The loop's
    end is run in first, so the filter is warmed up at the first frame and
    the seam matches."""
    pad = 15
    raw = ["-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{OUT_W}x{OUT_H}", "-r", "30"]
    data = b"".join(f.tobytes() for f in frames[-pad:] + frames)
    res = subprocess.run(["ffmpeg", "-v", "error", *raw, "-i", "-", "-vf", "hqdn3d=2:1.5:5:4", *raw, "-"], input=data, capture_output=True, check=True)
    return list(np.frombuffer(res.stdout, np.uint8).reshape(-1, OUT_H, OUT_W, 3)[pad:])


def encode(frames, name):
    # phone clips run at about 29.93 fps; taken as 30, so no frame is
    # dropped or doubled (which would show at the loop point)
    raw = ["-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{OUT_W}x{OUT_H}", "-r", "30", "-i", "-"]
    data = b"".join(f.tobytes() for f in frames)
    # one keyframe: a short loop needs no seeking, and each keyframe makes
    # a small visible pulse
    common = ["ffmpeg", "-v", "error", "-y", *raw, "-pix_fmt", "yuv420p", "-g", str(len(frames)), "-an"]
    run = lambda args: subprocess.run(common + args, input=data, check=True)
    run(["-c:v", "libx264", "-preset", "slow", "-crf", "22", "-profile:v", "high", "-movflags", "+faststart", f"{OUT}/{name}.mp4"])
    run(["-c:v", "libsvtav1", "-preset", "5", "-crf", "34", f"{OUT}/{name}.webm"])
    poster = frames[0]
    cv2.imwrite(f"{OUT}/{name}.webp", poster, [cv2.IMWRITE_WEBP_QUALITY, 72])


def main():
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    os.environ["SVT_LOG"] = "1"
    force = "-f" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    for name, src, start, end, subject in CLIPS:
        if not force and os.path.exists(f"{OUT}/{name}.mp4"):
            continue
        frames, fps = read(f"{SRC}/{src}", start, end)
        to_first = camera_path(frames)
        cx, cy, cw, ch = crop_window(frames, to_first, subject)
        # first-frame window -> output, then each frame through its own path
        s = OUT_W / cw
        place = np.array([[s, 0, -(cx - cw / 2) * s], [0, s, -(cy - ch / 2) * s], [0, 0, 1]])
        out = [cv2.warpAffine(f, (place @ t)[:2], (OUT_W, OUT_H), flags=cv2.INTER_LANCZOS4) for f, t in zip(frames, to_first)]
        encode(denoise(seamless(out, fps)), name)
        print(f"{OUT}/{name}: {end - start:.1f}s, window {cw:.0f}x{ch:.0f} at height {cy / frames[0].shape[0]:.2f} of {frames[0].shape[1]}x{frames[0].shape[0]}")


if __name__ == "__main__":
    main()
