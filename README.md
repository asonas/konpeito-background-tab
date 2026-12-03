# Konpeito Background Tab

Open the original article from Konpeito in a background tab. Open an article in Konpeito and press **;**.

The options page opens after installation. Enter your Konpeito URL, save it, and allow access to that site when the browser asks. Then reload any open Konpeito tabs. You can change the URL and the shortcut key later in the extension’s options. A new key works in already-open Konpeito tabs.

## Install for development

- **Chrome 121 and later** — Open `chrome://extensions`, enable **Developer mode**, then choose **Load unpacked** and select `src`.
- **Firefox 140 and later (desktop)** — Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, then select `src/manifest.json`.

Enter your Konpeito URL on the options page that opens, allow access, and refresh any open Konpeito tabs. To verify it, open an article and press the shortcut. The original article should open in the same window while Konpeito remains focused. Save a different key and check it from the same tab.

## Build a release

Run from the repository root. The ZIP contains the unmodified source and the MIT license.

```sh
node --test
npx --yes web-ext@10.8.0 lint --source-dir src
npx --yes web-ext@10.8.0 build --source-dir src --overwrite-dest
zip web-ext-artifacts/konpeito_background_tab-1.0.0.zip LICENSE
```

Upload the ZIP to the [Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/) and select Firefox Desktop. Chrome Web Store submissions use the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/).

## Credits

A Konpeito-focused fork of [Feedly Background Tab by Aaron Saray](https://github.com/aaronsaray/feedlybackgroundtab). It adds support for Konpeito’s article view and Firefox, and applies shortcut changes without reloading. Distributed under the [MIT license](LICENSE).

The icons are resized from the [Konpeito](https://github.com/shikakun/konpeito) app icon by shikakun, used under the [MIT license](src/images/LICENSE-konpeito).
