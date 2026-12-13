# Verioax app shell (PWA for the Microsoft Store)

This repository is the small installable "shell" around Verioax. It is published with GitHub Pages at
`https://shaurya63-git.github.io/verioax-app/` and shows the hosted Verioax app (`https://verioax.streamlit.app`) full-window.
Everything Verioax does - sign-in, scanning, history, the moderator dashboard - happens in the main repository
([shaurya63-git/verioax](https://github.com/shaurya63-git/verioax)). Nothing here duplicates its backend or its sign-in.

| File | What it does |
| --- | --- |
| `index.html` | The window: the app in a full-size frame, plus a starting / waking-up / offline screen until it has loaded. Strict Content-Security-Policy: only this site's own files and the Verioax app. |
| `app.js` | Loads the app, shows the right status (the free hosting sleeps when unused and can take up to a minute to wake), retries when you're back online, and keeps the shell up to date. |
| `styles.css` | Colours and layout (same palette as the app). |
| `sw.js` | Service worker. Caches **only** the shell's own files so the window opens offline; never the app, sign-in, sessions or scans (they are on another origin and pass straight through). New versions take over at once. |
| `offline.html`, `privacy.html` | Offline page and the privacy policy (its address goes into the Store listing). |
| `manifest.json` | Name, icons, colours, start URL, stable `id` and screenshots. |
| `screenshots/` | Images for the install dialog and the Store listing (1366x768 desktop, 780x1688 phone). |

## Changing the app address

If Verioax moves (for example to your own domain), change it in **two** places in `index.html`: the iframe's `data-src`
and `frame-src` in the Content-Security-Policy. Keep `?embed=true` for a Streamlit Community Cloud app.

## Staying signed in inside the installed app

The app's "Keep me signed in on this device (1 hour of inactivity)" option works inside this shell. Because the app runs in
a frame from another site, its cookie is set as a **partitioned** (CHIPS) cookie - `__Host-vx_session; Secure; HttpOnly;
SameSite=None; Partitioned` - which Edge and Chrome keep even when third-party cookies are blocked, and which only works
inside this shell. Requirements and limits:

* the main app must be started with `streamlit run app/streamlit_app.py` (the default) - that registers the small cookie
  endpoint; otherwise the checkbox is shown as unavailable;
* Safari versions that don't support partitioned cookies sign you in for the session only;
* the server still ends the session after 60 minutes without activity, 12 hours at most, or at sign-out.

## Testing locally

```bash
python -m http.server 8080        # then open http://localhost:8080 (service workers run on localhost)
```

Open DevTools -> Application to see the service worker, its cache (only this folder's files) and the manifest.

## Publishing to the Microsoft Store

This repository is a **PWA**, not yet a Store package. The package (MSIX) is generated from the live site:

1. Push this repository; GitHub Pages serves it at `https://shaurya63-git.github.io/verioax-app/`.
2. In Partner Center (individual developer account) reserve the name **Verioax** and open *Product identity*: note the
   **Package ID**, **Publisher ID** (`CN=...`) and **Publisher display name**.
3. Go to [pwabuilder.com](https://www.pwabuilder.com), enter the GitHub Pages address, choose **Package for stores -> Windows**,
   and fill in those three values and a version (start at `1.0.0`, increase it for every new upload).
4. Upload the generated `.msixbundle` in Partner Center. Listing: category *Security*, privacy policy
   `https://shaurya63-git.github.io/verioax-app/privacy.html`, screenshots from `screenshots/`, age rating questionnaire, price *Free*.
5. Before you submit, open the Verioax app once so it is awake for certification.

Changes to the shell (these files) and to the Verioax app go live without a new Store submission. Upload a new package only
when the name, icons, `id` or other manifest identity details change.
