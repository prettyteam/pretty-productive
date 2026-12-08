#!/usr/bin/env python3
"""Make a video Instagram-ready for the auto-poster (Nov 29 2026).

Alexandra can now swap any Marketing Proofs photo for a video. When the auto-poster holds a post for an
img:<post>:<n> swap whose value is a video (d:<id> where state.photos[id].video is true), download the
video from Drive (state.photos[id].vf is its Drive file id), run this, put the .mp4 in
s-2570127300d0a38f/ (stories/, reels/ or feed/), point plan.json at it, run tools/check-ig-photos.py,
then add the swap key + hash to plan.proofs.synced. Where the video goes in plan.json:
  Story        -> story "video": <mp4 url>  (keep "url" as a picture: it posts if the video fails)
  one-photo post -> feed "urls": [<mp4 url>]  (the auto-poster posts it as a Reel, shared to the grid)
  swipe post   -> that spot in feed "urls" becomes the .mp4 (posted as a swipe video)
  Reel         -> reel "video": <mp4 url>

    python3 tools/ig-video.py <in video> <out.mp4> story|reel|feed

story/reel = 1080x1920 (9:16), feed = 1080x1350 (4:5). The video is scaled to fill and centre-cropped,
H.264 + AAC, 30 fps, max 90 seconds (Stories max 60), moov atom up front so Instagram can read it by URL.

Reels with a Music note (Dec 8 2026): if the post has text 'music:<post id>', use tools/reel-music.py mix instead of
this script for Reels. It does the same Instagram sizing and adds free music made in the style of her note.
"""
import subprocess, sys

src, out, kind = sys.argv[1:4]
W, H = (1080, 1350) if kind == "feed" else (1080, 1920)
maxlen = "60" if kind == "story" else "90"
vf = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps=30,format=yuv420p"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-t", maxlen, "-vf", vf,
                "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "19", "-maxrate", "20M", "-bufsize", "20M",
                "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
                "-movflags", "+faststart", out], check=True)
print("made", out, f"{W}x{H}")
