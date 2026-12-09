# Mobile-first workflow (Android 15+, 12 GB RAM or more)

You can manage the project from your phone. The actual Android APK compilation should happen in cloud CI, not locally on the phone.

## Recommended workflow
1. Open GitHub in Chrome and create a private repository named `BoomboxAudio`.
2. Upload the contents of this project ZIP, preserving folders and `.github/workflows/android-apk.yml`.
3. In the repository, open **Actions** and enable workflows if GitHub asks.
4. Run **Build Boombox Audio APK** using **Run workflow**.
5. When it finishes, open the workflow run, scroll to **Artifacts**, and download `boombox-audio-debug-apk`.
6. Extract the artifact ZIP on Android and install the APK. Android may ask you to allow installs from the browser or file manager you used.

## Editing from a phone
- GitHub web editor is enough for small changes.
- Acode can edit downloaded source files, then upload changed files to GitHub.
- For larger edits, use a cloud development environment in the browser.

## Important
- This workflow creates a **debug APK**, suitable for development/testing, not Play Store release.
- The Android app currently displays sample placeholder audio records. Connect the API and replace sample data before treating it as a live catalog.
- The backend, database, Roblox catalog provider, and WhatsApp Cloud API still need deployment/configuration.
- Do not put secrets in GitHub source files. Use repository Actions secrets or the hosting provider's secret manager.
- Do not publish private tokens, personal WhatsApp credentials, or database passwords.
