# Cognitive Load Blocker

Chrome extension (Manifest V3) that blocks ads and also hides manipulative page elements: fake urgency timers, popups with a close button you can barely tap, and videos that autoplay with sound.

![demo](demo.png)

## How it works

Ad blocking is a `declarativeNetRequest` ruleset in `rules/ad_rules.json`. Chrome applies the rules itself, so the extension never reads your requests.

For everything else, `content.js` watches the page with a `MutationObserver` and scores each new element in `lib/heuristics.js`: a fixed overlay covering a big part of the screen, a hidden or tiny close button, urgency wording ("only 3 left", "ends in"), a countdown, an autoplaying video with sound. If the score reaches the threshold the element is hidden, and the reason is saved so the dashboard can show why. Cookie banners are skipped on purpose.

Everything is stored in `chrome.storage.local`. Nothing is sent anywhere.

## Install

```bash
git clone https://github.com/samoff04/cognitive-load-blocker.git
```

Then open `chrome://extensions`, turn on Developer mode, click Load unpacked and select the cloned folder.

## Try it

```bash
python -m http.server 8000
```

Open `http://localhost:8000/demo.html` (any static file server works). Two seconds after load a fake flash-sale popup is added to the page and gets hidden. The cookie banner and the chat bubble stay.

## Settings

- **Popup:** "Disable on this site" turns off both ad blocking and popup hiding for that site (reload the page).
- **Options:** a threshold slider (lower hides more) and preview mode, which outlines matches instead of hiding them.
- **Dashboard:** the last 7 days with the reason for each block, and a Clear stats button. History is kept for 30 days.

## Updating the ad rules

```bash
npm run build:rules
```

Needs Node 18+. It downloads EasyList, keeps the simple `||domain^` rules, puts a short hand-picked list of big ad networks first, and writes up to 30,000 rules, which is Chrome's guaranteed limit. For a smaller list: `npm run build:rules -- --max=5000`.

## Limitations

- Only simple domain rules from EasyList are used. No cosmetic filters or path rules.
- The default threshold (4) is a first guess and hasn't been tuned on a large set of sites. If something gets hidden that shouldn't, use preview mode or disable the site.
- Each element is scored once when it appears, so a popup that fills in its text later can slip through.
- Network block counts only show up when the extension is loaded unpacked.

## License

MIT. `rules/ad_rules.json` is generated from [EasyList](https://easylist.to) (CC BY-SA 3.0 / GPLv3).

## Author

Samarth Varshney