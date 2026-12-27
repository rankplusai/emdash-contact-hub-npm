# Contact+ - Contact Hub By Rank+: the npm package

Visitors of an EmDash site press one button and see every way to reach you: phone, chat, directions, opening hours, orders and your form. For one branch or many.

It comes in two packages. A site uses one of them.

- **This repository** holds the npm package `@rankplus/emdash-contact-hub`, for developers. It is a native EmDash plugin. How to install it: [`native/README.md`](native/README.md).
- [`emdash-contact-hub-directory`](https://github.com/rankplusai/emdash-contact-hub-directory) holds the plugin for EmDash's plugin directory, which runs in EmDash's sandbox.

## What is where

| Folder | What it holds |
| --- | --- |
| `native/` | The npm package. |
| `core/` | The code both packages share. It is the same in both repositories. |
| `contactplus-hub-by-rankplus/` | The files the panel is generated from: its script, styles, lists and translations. |

The panel's script and styles are minified in the published package. Their readable source is in `contactplus-hub-by-rankplus/assets/` and `core/shell/shell.js`.

## Build and test

It is developed with Node.js 24 and npm 11.

```sh
npm ci
npm test
npm run typecheck
npm run build
```

The build writes `native/dist/`. `npm pack --dry-run` in `native/` lists what the package holds.

After a change in `contactplus-hub-by-rankplus/`, run `npm run wp`, which needs PHP 7.4 or later, and then the tests.

## Security

Report a security problem through [our contact page](https://www.rankplus.io/en/contact/), not in a public issue.

## License

GPL-2.0-or-later. The full text is in [`LICENSE`](LICENSE).

Made by [Rank+](https://www.rankplus.io/).
