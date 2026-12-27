<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * One-colour icons, 24 by 24, printed once per page as a sprite. --ic-cut is
 * the colour behind the icon. The WhatsApp, Facebook, TikTok and X marks come
 * from Bootstrap Icons (MIT); services without a mark we may reuse show their
 * own initials.
 */
final class RPCH_Icons
{
    const ALL = [
        'phone' => '<path d="M7.2 3h-2.7A1.9 1.9 0 0 0 2.6 5.1C3.3 13.7 10.3 20.7 18.9 21.4a1.9 1.9 0 0 0 2.1-1.9v-2.9a1.9 1.9 0 0 0-1.4-1.8l-2.9-.8a1.9 1.9 0 0 0-1.9.6l-1 1.2a13 13 0 0 1-5.6-5.6l1.2-1a1.9 1.9 0 0 0 .6-1.9L9.1 4.4A1.9 1.9 0 0 0 7.2 3z" fill="currentColor"/>',
        'whatsapp' => '<path transform="translate(1.2 1.2) scale(1.35)" fill-rule="evenodd" fill="currentColor" d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.337-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"/>',
        'email' => '<rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="currentColor" opacity=".5"/><path d="M5.5 8.5l6.5 5 6.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'sms' => '<path d="M3 7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5l-5 4.5V17a4 4 0 0 1-4-4z" fill="currentColor"/><circle cx="8" cy="10" r="1.3" fill="var(--ic-cut,#fff)"/><circle cx="12" cy="10" r="1.3" fill="var(--ic-cut,#fff)"/><circle cx="16" cy="10" r="1.3" fill="var(--ic-cut,#fff)"/>',
        'telegram' => '<circle cx="12" cy="12" r="10.5" fill="currentColor"/><path d="M5.5 11.8l12-4.9-2 11-4-3-2 2-.5-3.6 6-5.3-7.5 4.6z" fill="var(--ic-cut,#fff)"/>',
        'messenger' => '<path d="M12 1.8C6.2 1.8 1.7 6 1.7 11.6c0 3 1.2 5.5 3.3 7.3v3.3l3.2-1.7c1.2.3 2.4.5 3.8.5 5.8 0 10.3-4.2 10.3-9.7S17.8 1.8 12 1.8z" fill="currentColor"/><path d="M6.5 14l4-4.2 3 2.4 4-2.7" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'waze' => '<path d="M12.7 3.2c5 0 8.8 3.6 8.8 8.2 0 3.2-1.9 5.9-4.7 7.2H8.5c-3-.5-5-1.7-6-3.3 1.5-.2 2-.9 2-2.7v-1.2c0-4.6 3.5-8.2 8.2-8.2z" fill="currentColor"/><circle cx="10.2" cy="9.6" r="1.25" fill="var(--ic-cut,#fff)"/><circle cx="16" cy="9.6" r="1.25" fill="var(--ic-cut,#fff)"/><path d="M9.7 13.2c1.9 2 5 2 6.9 0" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19.5" r="2.2" fill="currentColor"/><circle cx="16.2" cy="19.5" r="2.2" fill="currentColor"/>',
        'googlemaps' => '<path d="M12 1.8a7.7 7.7 0 0 0-7.7 7.7c0 5.3 5.6 7.8 7 12.3.2.6 1.2.6 1.4 0 1.4-4.5 7-7 7-12.3A7.7 7.7 0 0 0 12 1.8z" fill="currentColor"/><circle cx="12" cy="9.5" r="2.9" fill="var(--ic-cut,#fff)"/>',
        'applemaps' => '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 5.5l4.5 11.5L12 14.6 7.5 17z" fill="var(--ic-cut,#fff)"/>',
        'wolt' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="15.0" text-anchor="middle" font-size="8.2" font-weight="800" fill="var(--ic-cut,#fff)">Wolt</text>',
        'doordash' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="16.0" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ic-cut,#fff)">DD</text>',
        'ubereats' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="14.9" text-anchor="middle" font-size="8" font-weight="800" fill="var(--ic-cut,#fff)">Eats</text>',
        'tenbis' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="16.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ic-cut,#fff)">10</text>',
        'tabit' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="14.6" text-anchor="middle" font-size="7.2" font-weight="800" fill="var(--ic-cut,#fff)">Tabit</text>',
        'ontopo' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="17.0" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ic-cut,#fff)">O</text>',
        'custom' => '<rect x="10.5" y="8" width="11" height="8" rx="4" fill="currentColor" opacity=".5"/><rect x="2.5" y="8" width="11" height="8" rx="4" fill="currentColor"/>',
        'facebook' => '<path transform="translate(1.5 1.5) scale(1.31)" fill="currentColor" d="M16 8.049c0-4.446-3.582-8.05-8-8.05C3.58 0-.002 3.603-.002 8.05c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951"/>',
        'instagram' => '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17" cy="7" r="1.3" fill="currentColor"/>',
        'tiktok' => '<path transform="translate(2.2 1.9) scale(1.26)" fill="currentColor" d="M9 0h1.98c.144.715.54 1.617 1.235 2.512C12.895 3.389 13.797 4 15 4v2c-1.753 0-3.07-.814-4-1.829V11a5 5 0 1 1-5-5v2a3 3 0 1 0 3 3z"/>',
        'youtube' => '<rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="currentColor"/><path d="M10 8.7v6.6l5.5-3.3z" fill="var(--ic-cut,#fff)"/>',
        'linkedin' => '<path fill-rule="evenodd" fill="currentColor" d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 18H6V10h2.5v8zM7.25 8.75A1.5 1.5 0 1 1 7.25 5.75a1.5 1.5 0 0 1 0 3zM18 18h-2.5v-4.25c0-1.01-.4-1.75-1.4-1.75-.76 0-1.2.51-1.4 1-.07.18-.07.43-.07.68V18H10V10h2.5v1.13c.33-.51.92-1.23 2.24-1.23C16.4 9.9 18 11.07 18 13.5V18z"/>',
        'x' => '<path transform="translate(3 3) scale(1.12)" fill="currentColor" d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865z"/>',
        'pinterest' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="17.0" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ic-cut,#fff)">P</text>',
        'form' => '<rect x="4" y="2.5" width="14" height="19" rx="3" fill="currentColor" opacity=".5"/><path d="M8 8h6M8 12h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.5 19.5l.6-2.8 5.8-5.8 2.2 2.2-5.8 5.8z" fill="currentColor"/>',
        'pin' => '<path d="M12 1.8a7.7 7.7 0 0 0-7.7 7.7c0 5.3 5.6 7.8 7 12.3.2.6 1.2.6 1.4 0 1.4-4.5 7-7 7-12.3A7.7 7.7 0 0 0 12 1.8z" fill="currentColor"/><circle cx="12" cy="9.5" r="2.9" fill="var(--ic-cut,#fff)"/>',
        'clock' => '<circle cx="12" cy="12" r="9.5" fill="currentColor" opacity=".5"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'bag' => '<path d="M8 8V7a4 4 0 0 1 8 0v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.5" y="8" width="17" height="13.5" rx="3" fill="currentColor" opacity=".5"/><circle cx="9" cy="13" r="1.5" fill="currentColor"/><circle cx="15" cy="13" r="1.5" fill="currentColor"/>',
        'shop' => '<path d="M4 10h16v9.5A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5z" fill="currentColor" opacity=".5"/><path d="M4.5 3h15l2 5.5a2.7 2.7 0 0 1-4.75 1.5 3.2 3.2 0 0 1-4.75 0 3.2 3.2 0 0 1-4.75 0A2.7 2.7 0 0 1 2.5 8.5z" fill="currentColor"/><rect x="9.5" y="14" width="5" height="7" rx="1" fill="currentColor"/>',
        'parking' => '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor"/><text x="12" y="17.0" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ic-cut,#fff)">P</text>',
        'door' => '<rect x="5" y="2.5" width="12" height="19" rx="2.5" fill="currentColor" opacity=".5"/><path d="M3 21.5h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13.5" cy="12" r="1.5" fill="currentColor"/>',
        'check' => '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M7.8 12.2l2.9 2.9 5.5-5.5" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'note' => '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M12 11v6" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="7.5" r="1.3" fill="var(--ic-cut,#fff)"/>',
        'near' => '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 1.8V5M12 19v3.2M1.8 12H5M19 12h3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'chat' => '<path d="M3 7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5l-5 4.5V17a4 4 0 0 1-4-4z" fill="currentColor"/><path d="M8 8.5h8M8 12h5" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'close' => '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'down' => '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'forward' => '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'back' => '<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'search' => '<path d="M16 16l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        // The settings screens only.
        'up' => '<path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'plus' => '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'tick' => '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        'copy' => '<rect x="8" y="8" width="13" height="13" rx="3" fill="currentColor"/><rect x="3" y="3" width="13" height="13" rx="3" fill="currentColor" opacity=".5"/>',
        'info' => '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M12 11v6" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.3" fill="var(--ic-cut,#fff)"/>',
        'warn' => '<path d="M12 2.5l10 18H2z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 9.5v5" fill="none" stroke="var(--ic-cut,#fff)" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.2" fill="var(--ic-cut,#fff)"/>',
    ];

    const KSES = [
        'svg' => ['xmlns' => true, 'width' => true, 'height' => true, 'class' => true, 'viewbox' => true, 'aria-hidden' => true, 'focusable' => true, 'style' => true],
        'symbol' => ['id' => true, 'viewbox' => true],
        'path' => ['d' => true, 'fill' => true, 'fill-rule' => true, 'opacity' => true, 'stroke' => true, 'stroke-width' => true, 'stroke-linecap' => true, 'stroke-linejoin' => true, 'transform' => true],
        'rect' => ['x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'fill' => true, 'opacity' => true, 'stroke' => true, 'stroke-width' => true],
        'circle' => ['cx' => true, 'cy' => true, 'r' => true, 'fill' => true, 'opacity' => true, 'stroke' => true, 'stroke-width' => true, 'stroke-linecap' => true, 'stroke-linejoin' => true],
        'text' => ['x' => true, 'y' => true, 'text-anchor' => true, 'font-size' => true, 'font-weight' => true, 'fill' => true],
    ];

    /** The icons a page needs, as hidden symbols. Print through wp_kses(…, self::KSES). */
    public static function sprite(array $names = [])
    {
        $out = '';
        foreach (self::ALL as $name => $body) {
            if (!$names || in_array($name, $names, true)) {
                $out .= '<symbol id="rpch-i-' . $name . '" viewBox="0 0 24 24">' . $body . '</symbol>';
            }
        }
        return '<svg xmlns="http://www.w3.org/2000/svg" class="rpch-sprite" width="0" height="0" aria-hidden="true">' . $out . '</svg>';
    }
}
