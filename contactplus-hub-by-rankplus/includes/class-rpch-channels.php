<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * The channel registry. Adding a platform means adding one entry to all() and
 * one icon to RPCH_Icons: visitors' links, the settings screens' checks and
 * the structured data all come from this list.
 *
 * kind: phone (a number), email, link (an address on `hosts`), map (built from
 * the branch's place, nothing to fill in).
 */
final class RPCH_Channels
{
    const MAX = 500;

    public static function all()
    {
        return [
            'phone'      => ['group' => 'contact', 'per' => 'branch', 'kind' => 'phone', 'name' => __('Phone', 'contactplus-hub-by-rankplus'), 'verb' => __('Call', 'contactplus-hub-by-rankplus'), 'url' => 'tel:{tel}', 'star' => true, 'example' => _x('(212) 555-0142', 'example phone number', 'contactplus-hub-by-rankplus')],
            'whatsapp'   => ['group' => 'contact', 'per' => 'branch', 'kind' => 'phone', 'name' => 'WhatsApp', 'url' => 'https://wa.me/{digits}', 'text' => '?text=', 'example' => _x('(212) 555-0142', 'example phone number', 'contactplus-hub-by-rankplus')],
            'email'      => ['group' => 'contact', 'per' => 'branch', 'kind' => 'email', 'name' => __('Email', 'contactplus-hub-by-rankplus'), 'url' => 'mailto:', 'example' => 'hello@example.com'],
            'sms'        => ['group' => 'contact', 'per' => 'branch', 'kind' => 'phone', 'name' => __('Text message', 'contactplus-hub-by-rankplus'), 'url' => 'sms:{tel}', 'example' => _x('(212) 555-0142', 'example phone number', 'contactplus-hub-by-rankplus')],
            'telegram'   => ['group' => 'contact', 'per' => 'business', 'kind' => 'link', 'name' => 'Telegram', 'hosts' => ['t.me'], 'handle' => 'https://t.me/', 'example' => '@yourname'],
            'messenger'  => ['group' => 'contact', 'per' => 'business', 'kind' => 'link', 'name' => 'Messenger', 'hosts' => ['m.me'], 'handle' => 'https://m.me/', 'example' => 'm.me/yourpage'],

            'waze'       => ['group' => 'navigate', 'kind' => 'map', 'name' => 'Waze', 'url' => 'https://waze.com/ul?', 'll' => 'll={ll}&navigate=yes', 'q' => 'q={q}'],
            'googlemaps' => ['group' => 'navigate', 'kind' => 'map', 'name' => 'Google Maps', 'url' => 'https://www.google.com/maps/dir/?api=1&', 'll' => 'destination={ll}', 'q' => 'destination={q}'],
            'applemaps'  => ['group' => 'navigate', 'kind' => 'map', 'name' => 'Apple Maps', 'url' => 'https://maps.apple.com/directions?', 'll' => 'destination={ll}', 'q' => 'destination={q}'],

            'wolt'       => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => 'Wolt', 'hosts' => ['wolt.com'], 'example' => 'wolt.com/…'],
            'doordash'   => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => 'DoorDash', 'hosts' => ['doordash.com'], 'example' => 'doordash.com/store/…'],
            'ubereats'   => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => 'Uber Eats', 'hosts' => ['ubereats.com'], 'example' => 'ubereats.com/store/…'],
            'tenbis'     => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => _x('10bis', 'food delivery service', 'contactplus-hub-by-rankplus'), 'hosts' => ['10bis.co.il'], 'example' => '10bis.co.il/next/restaurants/…'],
            'tabit'      => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => _x('Tabit', 'restaurant ordering service', 'contactplus-hub-by-rankplus'), 'hosts' => ['tabitisrael.co.il', 'tbit.be', 'tabit.cloud'], 'example' => 'tabitisrael.co.il/…'],
            'ontopo'     => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => _x('Ontopo', 'table booking service', 'contactplus-hub-by-rankplus'), 'hosts' => ['ontopo.com'], 'booking' => true, 'example' => 'ontopo.com/…'],
            'orderlink'  => ['group' => 'order', 'per' => 'branch', 'kind' => 'link', 'name' => __('Your own link', 'contactplus-hub-by-rankplus'), 'icon' => 'custom', 'custom' => true, 'example' => 'example.com/order'],

            'instagram'  => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'Instagram', 'hosts' => ['instagram.com'], 'handle' => 'https://www.instagram.com/', 'example' => '@yourname'],
            'facebook'   => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'Facebook', 'hosts' => ['facebook.com', 'fb.com'], 'handle' => 'https://www.facebook.com/', 'example' => 'facebook.com/yourpage'],
            'tiktok'     => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'TikTok', 'hosts' => ['tiktok.com'], 'handle' => 'https://www.tiktok.com/@', 'example' => '@yourname'],
            'youtube'    => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'YouTube', 'hosts' => ['youtube.com', 'youtu.be'], 'handle' => 'https://www.youtube.com/@', 'example' => '@yourchannel'],
            'linkedin'   => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'LinkedIn', 'hosts' => ['linkedin.com'], 'example' => 'linkedin.com/company/…'],
            'x'          => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'X', 'hosts' => ['x.com', 'twitter.com'], 'handle' => 'https://x.com/', 'example' => '@yourname'],
            'pinterest'  => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => 'Pinterest', 'hosts' => ['pinterest.com', 'pin.it'], 'handle' => 'https://www.pinterest.com/', 'example' => 'pinterest.com/yourname'],
            'sociallink' => ['group' => 'social', 'per' => 'business', 'kind' => 'link', 'name' => __('Your own link', 'contactplus-hub-by-rankplus'), 'icon' => 'custom', 'custom' => true, 'example' => 'example.com/news'],
        ];
    }

    /** @return string[] channel ids of one group, in registry order */
    public static function ids($group)
    {
        return array_keys(array_filter(self::all(), function ($c) use ($group) {
            return $c['group'] === $group;
        }));
    }

    public static function get($id)
    {
        $all = self::all();
        return is_string($id) && isset($all[$id]) ? $all[$id] : null;
    }

    /**
     * Turn what the owner typed into a link.
     *
     * @param array $ctx country (ISO), message (WhatsApp text)
     * @return array ok, url, show; or ok=false and why: empty|star|bad|host|home
     */
    public static function resolve($id, $raw, array $ctx = [])
    {
        $c = self::get($id);
        $raw = is_scalar($raw) ? trim((string) $raw) : '';
        if (!$c || $c['kind'] === 'map' || strlen($raw) > self::MAX) {
            return ['ok' => false, 'why' => 'bad'];
        }
        if ($raw === '') {
            return ['ok' => false, 'why' => 'empty'];
        }
        if ($c['kind'] === 'phone') {
            $n = self::phone($raw, isset($ctx['country']) ? $ctx['country'] : '');
            if (!$n['ok']) {
                return ['ok' => false, 'why' => 'bad'];
            }
            if ($n['digits'] === '' && empty($c['star'])) {
                return ['ok' => false, 'why' => 'star'];
            }
            $url = strtr($c['url'], ['{tel}' => $n['tel'], '{digits}' => $n['digits']]);
            if (isset($c['text']) && !empty($ctx['message'])) {
                $url .= $c['text'] . rawurlencode($ctx['message']);
            }
            return ['ok' => true, 'url' => $url, 'show' => $n['tel']];
        }
        if ($c['kind'] === 'email') {
            // is_email() alone would let through characters that end a mailto address.
            if (!preg_match('/^[^\s@<>"\'?&]+@[^\s@<>"\'?&]+\.[^\s@<>"\'?&]{2,}$/', $raw) || !is_email($raw)) {
                return ['ok' => false, 'why' => 'bad'];
            }
            return ['ok' => true, 'url' => $c['url'] . $raw, 'show' => $raw];
        }
        return self::link($c, $raw);
    }

    /** A pasted address is good when it is a web address on a host we expect. */
    private static function link(array $c, $raw)
    {
        $bad = ['ok' => false, 'why' => 'bad'];
        if (!empty($c['handle']) && preg_match('/^@?[A-Za-z0-9_.\-]{2,60}$/', $raw) && ($raw[0] === '@' || strpos($raw, '.') === false)) {
            $raw = $c['handle'] . ltrim($raw, '@');
        }
        if (!preg_match('/^[a-z][a-z0-9+.\-]*:/i', $raw)) {
            $raw = 'https://' . ltrim($raw, '/');
        }
        // Anything two readers could read differently is refused outright.
        if (!preg_match('#^https?://([^/?\#]+)([^\s<>"\'\\\\]*)$#iu', $raw, $m)) {
            return $bad;
        }
        $host = strtolower($m[1]);
        if (!preg_match('/^(?:[\p{L}\p{N}](?:[\p{L}\p{N}\-]*[\p{L}\p{N}])?\.)+[\p{L}][\p{L}\p{N}\-]*$/u', $host)) {
            return $bad;
        }
        $rest = $m[2] === '' ? '/' : ($m[2][0] === '/' ? $m[2] : '/' . $m[2]);
        if (!empty($c['hosts'])) {
            $known = false;
            foreach ($c['hosts'] as $h) {
                $known = $known || $host === $h || substr($host, -strlen($h) - 1) === '.' . $h;
            }
            if (!$known) {
                return ['ok' => false, 'why' => 'host', 'host' => $c['hosts'][0]];
            }
            if (preg_match('#^/+(?:\#.*)?$#', $rest)) {
                return ['ok' => false, 'why' => 'home'];
            }
        }
        $path = (string) preg_replace('/[?#].*$/', '', $rest);
        return ['ok' => true, 'url' => 'https://' . $host . $rest, 'show' => preg_replace('/^www\./', '', $host) . ($path === '/' ? '' : $path)];
    }

    /** A map link for a place, or '' when there is nothing to point at. */
    public static function map($id, $lat, $lng, $address)
    {
        $c = self::get($id);
        if (!$c || $c['kind'] !== 'map') {
            return '';
        }
        if ($lat !== '' && $lng !== '') {
            return $c['url'] . strtr($c['ll'], ['{ll}' => $lat . ',' . $lng]);
        }
        return $address === '' ? '' : $c['url'] . strtr($c['q'], ['{q}' => rawurlencode($address)]);
    }

    /**
     * '050-1234567' in Israel becomes 972501234567.
     *
     * @return array ok, digits ('' for a star number), tel
     */
    public static function phone($raw, $country)
    {
        $bad = ['ok' => false, 'digits' => '', 'tel' => ''];
        // Digits typed on an Arabic or Persian keyboard are digits.
        $raw = strtr((string) $raw, ['٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9', '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9']);
        if (preg_match('/\p{L}/u', $raw)) {
            return $bad;
        }
        $s = (string) preg_replace('/[^\d+*]/', '', $raw);
        if (preg_match('/^\*\d{3,5}$/', $s)) {
            return ['ok' => true, 'digits' => '', 'tel' => $s];
        }
        if (!preg_match('/^\+?\d+$/', $s)) {
            return $bad;
        }
        $rule = isset(RPCH_Countries::PHONE[$country]) ? RPCH_Countries::PHONE[$country] : '||';
        list($cc, $trunk, $lengths) = explode('|', $rule);
        $lengths = $lengths === '' ? [] : array_map('intval', explode(',', $lengths));
        $service = isset(RPCH_Countries::SERVICE[$country]) ? array_map('intval', explode(',', RPCH_Countries::SERVICE[$country])) : [];
        $fits = function ($n, $cut = false) use ($lengths, $service) {
            // Service numbers such as 1-800 are written without the leading 0.
            return in_array(strlen($n), $lengths, true) || (!$cut && preg_match('/^[189]/', $n) && in_array(strlen($n), $service, true));
        };
        if ($s[0] === '+' || strpos($s, '00') === 0) {
            $digits = $s[0] === '+' ? substr($s, 1) : substr($s, 2);
        } elseif ($cc === '') {
            return $bad;
        } else {
            $cut = $trunk !== '' && strpos($s, $trunk) === 0 ? substr($s, strlen($trunk)) : $s;
            if ($cut !== $s && $fits($cut, true)) {
                $digits = $cc . $cut;
            } elseif (strpos($s, $cc) === 0 && $fits(substr($s, strlen($cc)))) {
                $digits = $s;
            } else {
                $digits = $cc . $s;
            }
        }
        if ($cc !== '' && strpos($digits, $cc) === 0) {
            $national = substr($digits, strlen($cc));
            // +972 (0)50… is a common way to write a number.
            $zero = $trunk === '0' && $national !== '' && $national[0] === '0';
            $national = $zero ? substr($national, 1) : $national;
            if (!$fits($national, $zero)) {
                return $bad;
            }
            $digits = $cc . $national;
        }
        if (!preg_match('/^[1-9]\d{6,14}$/', $digits)) {
            return $bad;
        }
        return ['ok' => true, 'digits' => $digits, 'tel' => '+' . $digits];
    }
}
