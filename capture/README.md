# Read a slide

In the studio, use **Read a slide**. On the offline Android companion, open a picture, start the camera or try the practice graph. Keep the camera level. Fill the frame with one continuous, saturated line on a neutral background. Use only a chart you have permission to capture. Avoid people and identifying details.

**Play curve** turns the image shape into sound. Move the slider for a relative height. **Use estimate** passes the trace to the web editor. On Android, **Save CSV** opens the system file saver. Import the file in a graph cue. The original image stays in memory during processing. Treat a downloaded CSV like any other saved file.

The reader selects a dominant hue, rejects discontinuities and conflicting colors, and estimates a centerline with narrow tips preserved. It samples 101 positions. A warning flags near ties. A false positive is possible. The percentages describe pixels along the visible line and its vertical range. They have no physical units. This reader cannot recover labels, check perspective or identify the scientific minimum. Use the source table for measurement.

## Reproduce

Install the project dependencies with npm ci. Run node --test capture/trace.test.js. With the development server on 4312 and Playwright Chromium installed, run python capture/browser_test.py. Four known curves have mean absolute errors under two normalized height points. Five invalid synthetic cases are rejected.

The browser test draws 433 NASA measurements in three colors and two JPEG sizes at each of two viewport widths. The first version picked the neighboring dip in two of six encodings. With tip preservation the estimates are 48 to 49 percent along the line. The source minimum is at 48.63 percent of the duration. These are six renderings of one graph. No photo accuracy statistic follows from them.

## Build a private Android debug APK on Windows

Use Node.js 24, Python 3, a JDK 21 installation, Android SDK platform 35 and build-tools 35.0.1. Set JAVA_HOME and ANDROID_HOME when needed. From the repository root after npm ci run python android/build.py. The script creates a local debug key in the user's Android directory if needed, signs the APK and verifies it. The result is qa-output/Plotline.apk. Use a separate release key for any future distribution. Minimum Android API 26. A current Android System WebView and an installed local English voice are recommended.

This companion contains the slide reader only. It has camera permission and no internet permission. An API 36 emulator exercised permission, preview, rejection of an unrelated scene, chart image import, the near-tie warning and a saved 101-row CSV. A physical camera, TalkBack, real slides and use with students remain untested.
