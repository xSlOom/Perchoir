# Development notes

How Perchoir is organized, where to change things, and why some parts work the way they do. To install or build it, see the [README](../README.md).

## Code structure

| Folder                 | Role                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| `public`               | Manifest, icons, HTML and CSS, copied as is                           |
| `src/shared`           | Types, messages, settings, themes, countries, notes, storage          |
| `src/page`             | Code running inside X’s page: reads its responses, requests a country |
| `src/background`       | Downloads                                                             |
| `src/content/x`        | Everything that depends on X’s structure                              |
| `src/content/styles`   | Turns the settings into CSS                                           |
| `src/content/accounts` | Flags, labels and country requests                                    |
| `src/content/posts`    | Ads, post types, hidden words and countries                           |
| `src/content/pickers`  | GIF categories, favorite GIFs and favorite emojis in X's windows      |
| `src/content/media`    | Media detection and downloads                                         |
| `src/content/overlay`  | Messages, note editor, download button                                |
| `src/content/state.ts` | Settings, countries and notes in memory                               |
| `src/content/main.ts`  | Startup and page updates                                              |
| `src/popup/panels`     | One file per popup page                                               |

## Where to make changes

| Need                        | File                                                                      |
| --------------------------- | ------------------------------------------------------------------------- |
| X changed its page          | `content/x/selectors.ts`                                                  |
| Add a theme                 | `shared/themes.ts`                                                        |
| Add a display option        | `shared/types.ts`, `shared/settings.ts`, `content/styles`, `popup/panels` |
| A country is not recognized | `shared/countries.ts`                                                     |
| A post type is misdetected  | `content/posts/post-types.ts`                                             |
| Feature a flag in “Useful”  | `shared/experiments.ts`                                                   |
| An ad is not hidden         | `content/posts/ad-detector.ts`                                            |

## Design choices

- **X has two designs in circulation.** The old one has fixed colors, translated rule by rule (`legacy-theme.ts`). The new one uses `--x-*` variables (`modern-theme.ts`).
- **X’s own labels are matched in several languages** (`ad-detector.ts`, `post-types.ts`, `selectors.ts`), because X is displayed in the user’s language.
- **A country request is sent on a real click, or by itself if “Automatic” is on** (off by default). In automatic mode: only accounts displayed for 2 s in the active tab, one every 8 s, 24 per 15 minutes, 300 per day, and a 24 h stop the first time X refuses. In all cases, at most 30 per 15 minutes across all tabs, 1.5 s apart, and a pause of at least 15 min if X answers 429. Results are kept for 30 days, or 1 day if X gives nothing.
- **The address of this request is undocumented.** If X changes it, opening “About this account” on a profile is enough: the extension learns the new one.
- **Session credentials stay in `src/page`**, in memory.
- **Video addresses come from responses X has already loaded.** GIFs are MP4 files on X.
- **A hidden row keeps a height of 1 px**: the new design’s list must be able to measure it.
- **A smaller image size is tried only if the server refuses the original**, never after a cancellation.
- **X’s flags are read from `__INITIAL_DATA__` (or `__INITIAL_STATE__`), then from `help/settings.json`.** X reserves its own override for its employees; Perchoir does not imitate it and only changes the received value, for any yes/no flag. `shared/known-experiments.ts` contains the flags found in X’s code in January 2027, with their default values; those X sends are added to them. Choices are copied to x.com’s `localStorage`, the only way to read them before X starts.
- **The flag journal ignores more than 50 additions at once**: that is another list (a design change), not something new.
- **GIF categories fill in X's own search field.** They were built for the old design's GIF window; the new design's window has not been checked yet.
- **Favorite GIFs are attached as files.** X cannot find a GIF again from its title, so only its GIPHY id and title are kept. Perchoir downloads the file from `i.giphy.com` and hands it to the post's own file field.
- **Larger GIFs zoom X's list instead of resizing rows.** X computes the position of every row, so the window is widened and the whole list is zoomed in the same proportion.
- **Favorite emojis are inserted by X itself.** Perchoir searches for the emoji by name in X's window and clicks it, so it never touches the post editor. Names depend on the language of X: after changing it, favorites must be chosen again.
- **Everything is stored in `chrome.storage.local`.** Permissions: `storage` and `downloads`.

## Tests

The browser tests load the real extension on fake pages that imitate both X designs. No request reaches X. Install the test browser once with `npx playwright install chromium`; `openssl` is also required, for the fake media server.

## Contributing and releases

Changes reach `main` through pull requests, which are squashed into a single commit. The pull request title becomes the commit message, so it must start with a type:

| Title                              | Effect on the version |
| ---------------------------------- | --------------------- |
| `fix: keep icons aligned`          | 2.1.0 → 2.1.1         |
| `feat: add account nicknames`      | 2.1.0 → 2.2.0         |
| `feat!: change the file format`    | 2.1.0 → 3.0.0         |
| `docs:`, `test:`, `ci:`, `chore:`… | No release            |

After each merge, [release-please](https://github.com/googleapis/release-please) opens or updates a release pull request with the next version and its changelog. Merging that pull request creates the tag and the GitHub release, then attaches `perchoir.zip`.

The version lives in `package.json` only; the build copies it into the extension's manifest. The archive keeps the same name in every release, so that it unzips into the same folder and Chrome keeps the user's settings.

Pull requests opened by GitHub Actions do not start other workflows. That is why `release.yml` starts the tests on the release pull request itself.
