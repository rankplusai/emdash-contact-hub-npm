// The panel's frame, as hub.js expects it. The shell builds it in the browser
// from the same text (core/scripts/build-bundle.mjs), so nothing is imported here.

/** Inside <rpch-hub>; the branches' plain text goes in place of TEXT. */
export const FRAME =
	'<div class="rpch-fabwrap"></div><div class="rpch-layer" hidden><div class="rpch-scrim" data-scrim></div>' +
	'<div class="rpch-panel" role="dialog" aria-modal="true" aria-labelledby="rpch-title"><p class="rpch-say" role="status"></p>' +
	'<div class="rpch-grab" aria-hidden="true"></div><div class="rpch-top"></div><div class="rpch-body"><div class="rpch-view">TEXT</div></div>' +
	'<div class="rpch-nav"></div></div></div>';
