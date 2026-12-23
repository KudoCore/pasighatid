# One rider, one session

User direction controls timing and silence. Revision 8ece0e3bcf5387d7535b952316f90d90e771aa89 of Chrixtia/open-mograph (MIT, included LICENSE). Reviewed the repository README, main skill, Canvas guide and brief parser output. Used the repository's Canvas engine easing in animate.js, with locally rendered geometry and Squada One. No borrowed footage, music, city crest or third-party video host.

Board 04 informs the person and river, board 05 the heading and board 06 the navy and blue in references/tokens.json. The source keeps the sign fixed while the passenger count, roadway and boarding state change. Two seconds for consent, two for approach, two for scan and reading hold. The counters form a simulation independent of bus telemetry. The player uses HTML controls and starts paused even without reduced motion.

From the project root, use Python 3 with Playwright, Chromium at /usr/bin/chromium, ffmpeg and the installed npm dependencies.

```sh
python motion/render.py stills
python motion/render.py draft
python motion/render.py final
ffmpeg -i public/ride.mp4 -c:v libvpx-vp9 -crf 25 -b:v 0 -y public/ride.webm
cp motion/still3.png public/poster.png
```

Review board.jpg and strip.jpg. Stills review caught wheel overlap with Bus 12 lettering and moved the number to the center panel. The four-sample-per-second draft strip shows person formation at 0–1 s, consent before the outline, count at 1.75 s, road settling by 3 s, approach and 15/28 before 4 s, then 16/28 and zero waiting by 4.75 s. Last frame holds for about 1.2 s. Technical ffprobe output is in qa.txt. Chromium used WebM after an MP4-only playback timeout. The reviewer sampled the visual timeline and tested controls. A continuous human approval watch and formal Open Mograph CLI certification are outstanding.
