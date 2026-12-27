# StockStart simulator checks

On 28 December 2026 in Riga, automated sessions exercised the public [StockStart web app](https://stockstart-app-rhut.onrender.com). Each result file contains the start time in UTC, engine version, CSS viewport size and individual assertions. The screenshot names identify the session and step.

| Environment | Viewport | Evidence |
|---|---|---|
| Android 16 virtual phone, Chrome 134 | 411 × 810 | [Checks](android.json) · [Order](android-review.png) · [Alert](android-alerts.png) |
| iPhone 13 browser profile, WebKit | 390 × 664 | [Checks](iphone.json) · [Order](iphone-review.png) |
| iPad Mini browser profile, WebKit | 768 × 1024 | [Checks](tablet.json) · [Landscape](tablet-landscape.png) |
| Galaxy S9+ browser profile, Edge | 320 × 658 | [Checks](compact.json) · [Purchase](compact-purchase.png) |
| Desktop Edge | 1440 × 900 | [Checks](desktop.json) · [Stock](desktop-stock.png) |

## What passed

Each final session checked navigation targets, chart geometry and labels, lesson consent and withdrawal, empty search recovery and registration. The synthetic user saved NVIDIA, tried invalid quantities, bought two shares for $240, then saved and paused a $130 alert. After logout a private visit led to sign-in. Both the purchase and the paused alert persisted. The final session action was sign-out. The three mobile browser profiles also switched to landscape and back on the company page.

## Limits and retries

Initial page requests returned HTTP 503. After the site recovered the browser sessions passed. On Android Chrome the first signed-in test timed out on the quantity increment control. The successful retry dismissed the software keyboard before clicking. This does not confirm the stepper works with the keyboard open. One additional test account was created during the interrupted run. No real money or personal credentials were used.

Android used an isolated read-only virtual device. The other mobile sessions used Playwright profiles on Windows. These results cover the web interface. They cannot establish native iOS or Android app behaviour, physical thumb reach, or usability with new participants.

## Reproduction

Use the project dependencies, Microsoft Edge and matching Playwright WebKit. Run `node test/simulators.js iphone tablet compact desktop` for guest checks. For Android, start Chrome on a disposable Android emulator without personal data, complete its guest welcome screen and set STOCKSTART_AVD to its emulator serial. With the Android SDK in ANDROID_HOME or adb on PATH, run `node test/simulators.js android`.

Only append `--create-test-accounts` with permission to write to the deployed service. A run creates one persistent synthetic account per selected environment and replaces its recorded evidence. Keep copies of earlier results separately.
