# Contact+ - Contact Hub By Rank+

Visitors of your EmDash site press one button and see every way to reach you. Works for one location or many branches.

- **Contact:** phone, WhatsApp, text message, email, Telegram, Messenger and your contact form.
- **Directions:** Waze, Google Maps and Apple Maps.
- **Opening hours:** open or closed right now, holidays included.
- **Order and book:** DoorDash, Uber Eats, Wolt, 10bis, Tabit, Ontopo or your own link.
- **Branches:** search by city, or find the nearest one.
- **For search engines:** your branches and opening hours as structured data.
- **Live preview:** the settings screen shows the panel as you type.

Visitors and the settings screen: English, Hebrew, Arabic, Russian and German.

## Install

Requires EmDash 1.8.0 or later.

```sh
npm install @rankplus/emdash-contact-hub
```

Add it to `plugins` in `astro.config.mjs`:

```js
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";
import { contactHub } from "@rankplus/emdash-contact-hub";

export default defineConfig({
	integrations: [
		emdash({
			// ...your database, storage and other options
			plugins: [contactHub()],
		}),
	],
});
```

It is a native plugin: it goes in `plugins`, not in `sandboxed`.

Build and deploy the site, open **Contact Hub** in the admin, add your details and press **Show it on my site**. Visitors see later changes a minute or so after you save.

## Your layout

EmDash adds plugins to a page through three components. If your base layout does not have them yet:

```astro
---
import { createPublicPageContext } from "emdash/page";
import { EmDashBodyEnd, EmDashBodyStart, EmDashHead } from "emdash/ui";

const { title } = Astro.props;
const page = createPublicPageContext({ Astro, kind: "custom", title });
---
<html lang="en">
	<head>
		<title>{title}</title>
		<EmDashHead page={page} />
	</head>
	<body>
		<EmDashBodyStart page={page} />
		<slot />
		<EmDashBodyEnd page={page} />
	</body>
</html>
```

If your site sends a Content Security Policy, it has to allow inline scripts and styles, and requests to the site itself.

## Open it from a link

Link to `#contact-hub` from a menu, a button or an image, and the panel opens. `#contact-hub-hours`, `#contact-hub-order`, `#contact-hub-navigate` and `#contact-hub-form` open one part of it. Each branch has a link of its own on the **Ways to open** screen.

## Nearest to me

It needs the visitor's location, and EmDash's default page headers do not allow it. To allow it, have your site send this `Permissions-Policy` header, for example from `src/middleware.ts`: `camera=(), microphone=(), geolocation=(self), payment=()`. It replaces EmDash's default header, so keep the other restrictions in it.

## Your contact form

Either link to your contact page, or show your own form inside the panel: put it in your layout inside this element, then choose it under **Channels**.

```html
<div data-contact-hub-form hidden>
	<!-- your form -->
</div>
```

The form keeps sending as it does now. The plugin does not read, store or send messages.

## What it can access

A native plugin runs inside your site's own server code and can reach what that code reaches. Install one only if you trust its publisher.

This one adds its script and the panel to your public pages, adds structured data, and serves five routes: two public ones that every page asks for, and three for the settings screen, open to people who may manage plugins. It stores its settings, and the time a page last asked for it, in the storage EmDash gives each plugin. It has no dependencies of its own and runs nothing when it is installed.

## Privacy

- It sends no requests to other sites and does no tracking.
- A visitor's chosen branch is remembered in their own browser.
- **Nearest to me** uses the visitor's location only when they press it, and it stays in their browser.

## Use one package

There is also a plugin in EmDash's plugin directory. Use one of them. If you move from it to this package, uninstall it, delete the snippet from your layout, and enter your settings again.

## About

Made by [Rank+](https://www.rankplus.io/en/). See [our free tools](https://www.rankplus.io/en/tools/). Report a security problem through [our contact page](https://www.rankplus.io/en/contact/).

Source: <https://github.com/rankplusai/emdash-contact-hub-npm>

License: GPL-2.0-or-later. The full text is in the `LICENSE` file.
