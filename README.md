<div align="center">

<img src="public/icons/128.png" alt="Perchoir icon: a bird on its perch" width="96" height="96" />

# Perchoir

**X, the way you'd like it.**

</div>

Perchoir is a Chrome extension that makes X (Twitter) nicer to look at and quieter to read. Pick a theme, clear out the parts of the page you never use, hide the posts you don't want, and save a photo or video in one click.

Apart from ad hiding, country flags, notes, the download button and a few shortcuts in the GIF and emoji windows, everything is off when you install it. X stays as you know it until you decide otherwise.

![The Perchoir popup: theme, feed and filter pages](docs/popup.png)

## What it does

### Make it yours

Choose one of six themes (Ink, Forest, Plum, Ember, Paper and Frost) or build your own from six colors. You can also change the font, the text size and the width of the feed, or paste your own CSS.

The feed comes in four layouts: X's own, **Compact**, **Magazine** (large text, no avatars) and **List** (text only). Posts can be shown as cards, counters can disappear, and action buttons can wait until you hover over a post.

### Clear the clutter

Hide the menu items you never click, trends, account suggestions, Grok or Premium offers. **Clean profiles** removes the banner, follower counts and suggestions from profile pages.

### Choose what you read

Perchoir hides ads, and can also hide:

- reposts, quotes, and photos or videos posted without text;
- replies from verified accounts under a post;
- posts containing certain words;
- posts from certain countries, for accounts whose country you've already looked up.

A hidden post leaves a small bar behind, so you can still open it. If you'd rather not see anything at all, turn on **Hide without leaving a bar**. Accounts you always want to see can go on an exception list.

### Know who's talking

Click the flag next to a name to see which country X gives for that account. It's an estimate, not a nationality, and a VPN can throw it off.

Click the pencil to add a private note or a colored label. Only you can see them.

### Keep photos and videos

Hover over an image, GIF or video and a download button appears. Images are saved in their original size when X allows it. If a post has several, you can take them all at once.

### Find the right GIF or emoji

When you add a GIF to a post, categories such as Happy, Sad, LOL or Party appear under the search box. One click runs the word in X's own GIF search, and you can replace them with your own.

GIFs are also shown larger. Point at one and click its star to find it again under **★ Favorites**, which holds up to 40 of them.

The emoji window gets a row of favorites. Click its pencil, then choose up to 15 emojis you want to keep at hand.

### Peek behind the curtain

X ships with hundreds of hidden switches for features it is testing. The **Lab** lists them, lets you flip the yes/no ones, and keeps a journal of what X changes over time. It's fun, but some switches can break the page. One click puts everything back.

## Getting started

You'll need Chrome 120 or later.

**1. Get the extension.** Download [`perchoir.zip`](https://github.com/xSlOom/Perchoir/releases/latest/download/perchoir.zip) from the latest release and unzip it into a folder you'll keep. To build it yourself instead, see [below](#building-from-source).

**2. Add it to Chrome.** Open `chrome://extensions`, turn on **Developer mode** in the top right corner, click **Load unpacked** and select the unzipped folder, the one that contains `manifest.json`.

**3. Reload X.** Refresh any X tab that was already open, then click the Perchoir icon in the toolbar. If you don't see it, look under the puzzle piece.

> [!IMPORTANT]
> Don't move or rename this folder afterwards. Chrome recognizes the extension by its location, and you would lose your settings and notes.

### Updating

Download the new `perchoir.zip` and replace the contents of **the same folder**. Then click ⟳ on the Perchoir card in `chrome://extensions` and reload your X tabs. Your settings stay in place.

### Building from source

With [Node.js](https://nodejs.org) 22 or later, run this from the project folder:

```sh
npm install
npm run build
```

This creates an `extension` folder, ready to load into Chrome. To update, run `npm run build` again and click ⟳.

## Using it

Most settings apply as soon as you change them. Lab switches are the exception: X only reads them when it loads, so Perchoir offers to reload the tab for you.

| I want to…                         | Where to go                            |
| ---------------------------------- | -------------------------------------- |
| Change colors or the font          | **Theme**                              |
| Change the layout or text size     | **Feed**                               |
| Blur or resize media               | **Media and GIFs**                     |
| Choose my GIF categories           | **Media and GIFs**                     |
| Keep a GIF for later               | The star on a GIF, in X's GIF window   |
| Choose my favorite emojis          | The pencil in X's emoji window         |
| Remove menu items or side panels   | **Menu and columns**                   |
| Clean up profiles, manage my notes | **Accounts and profiles**              |
| Hide posts                         | **Filters**                            |
| Try hidden X features              | **Lab**                                |
| Back up my settings                | **Data**                               |
| Check my version or report a bug   | **About**                              |
| See an account's country           | The flag next to its name, on X        |
| Write a note about an account      | The pencil that appears on hover, on X |

It's worth exporting your settings from time to time. The file contains your settings and notes, but not saved countries or the flag journal.

## Privacy

Your settings, notes and saved countries stay in your browser. Perchoir has no server, no analytics and no account to create. It asks Chrome for two permissions: `storage`, to remember your settings, and `downloads`, to save media.

Looking up a country sends a request to X from your own session. By default, Perchoir only does this when you click a flag, and never more than 30 times every 15 minutes.

Favorite GIFs are loaded from GIPHY, the service X already uses for its GIF window.

> [!WARNING]
> There is also an **Automatic** mode that looks up countries as you scroll. It is slow on purpose and off by default, because X does not allow automation: using it could get your account limited or suspended.

## Working on the code

Perchoir is written in TypeScript and has no runtime dependencies.

| Command          | What it does                                      |
| ---------------- | ------------------------------------------------- |
| `npm run dev`    | Rebuilds every time you save a source file        |
| `npm run build`  | Builds the extension once                         |
| `npm run check`  | Checks the types                                  |
| `npm test`       | Checks the types, builds, then runs all the tests |
| `npm run format` | Formats the code                                  |

Before running the tests for the first time, install their browser with `npx playwright install chromium`. They run on fake pages and never contact X.

The [development notes](docs/development.md) explain how the code is organized, which file to open for a given change, how releases are made, and the reasoning behind the less obvious choices.

## When something stops working

X changes its pages often, and a filter or button may break as a result. First, reload the X tab. If you've changed switches in the Lab, reset them too. If the problem remains, the page structure has probably changed: `src/content/x/selectors.ts` is the first place to look.

## Disclaimer

Perchoir is an unofficial, independent project. It is not affiliated with, endorsed by or sponsored by X Corp. "X" and "Twitter" are trademarks of their respective owners.

It changes how X looks and behaves in your browser, and some features rely on undocumented parts of the site. They may stop working at any time, and X may not approve of them. You use Perchoir at your own risk.

Only download media you have the right to save, and respect the work of the people who made it.

## License

Perchoir is released under the [MIT License](LICENSE).
