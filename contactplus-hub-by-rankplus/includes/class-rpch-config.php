<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * What the visitor's browser gets: finished links and texts, nothing to check
 * or build again. Empty and invalid values are already gone. Every string here
 * is plain text; hub.js writes it with textContent.
 */
final class RPCH_Config
{
    /**
     * @param array $s       settings
     * @param bool  $draft   the admin's preview: forms are named, not checked
     */
    public static function build(array $s, $draft = false)
    {
        global $wp_locale;
        $h12 = (bool) preg_match('/[gh]/', (string) get_option('time_format', 'H:i'));
        $branches = [];
        foreach (RPCH_Data::visible($s) as $b) {
            $branches[] = self::branch($s, $b, $draft);
        }
        $social = [];
        foreach (RPCH_Channels::ids('social') as $id) {
            $social[] = self::item($id, isset($s['business']['social'][$id]) ? $s['business']['social'][$id] : '');
        }
        $locale = determine_locale();
        $cfg = [
            'lang' => str_replace('_', '-', (string) preg_replace('/^([a-z]{2,3}(?:_[A-Z]{2})?).*$/', '$1', $locale)),
            'dir' => is_rtl() ? 'rtl' : 'ltr',
            'h12' => $h12,
            'weekStart' => (int) get_option('start_of_week', 0) % 7,
            'days' => array_map([$wp_locale, 'get_weekday'], range(0, 6)),
            'name' => self::name($s),
            'logo' => $s['business']['logo'] ? (string) wp_get_attachment_image_url($s['business']['logo'], 'thumbnail') : '',
            'mainBranch' => $s['business']['mainBranch'],
            'branches' => $branches,
            'social' => array_values(array_filter($social)),
            'open' => array_intersect_key($s['open'], ['fabDesktop' => 1, 'fabMobile' => 1, 'anchors' => 1]),
            'design' => array_diff_key($s['design'], ['color' => 1]),
            'a11y' => self::a11y_side(),
            'credit' => $s['credit'] === true,
            't' => self::texts(),
        ];
        /** The public settings, right before they are printed in the page. */
        return (array) apply_filters('rpch_public_config', $cfg);
    }

    public static function name(array $s)
    {
        return $s['business']['name'] !== '' ? $s['business']['name'] : wp_specialchars_decode(get_bloginfo('name'), ENT_QUOTES);
    }

    /**
     * The side our accessibility button is on, or ''. The toolbar in Rank+
     * comes first: while it is on, the standalone plugin shows none.
     */
    public static function a11y_side()
    {
        if (class_exists('RankPlus_Accessibility') && get_option('rankplus_accessibility_enabled', '0') === '1') {
            return get_option('rankplus_accessibility_position', 'left') === 'right' ? 'right' : 'left';
        }
        if (defined('RPWA_VERSION') && get_option('rpwa_enabled', '0') === '1') {
            return get_option('rpwa_position', 'left') === 'right' ? 'right' : 'left';
        }
        return '';
    }

    /** One link for the panel, or null. */
    private static function item($id, $raw, array $ctx = [], $label = '')
    {
        $c = RPCH_Channels::get($id);
        $r = RPCH_Channels::resolve($id, $raw, $ctx);
        if (!$c || !$r['ok']) {
            return null;
        }
        $value = $r['show'];
        if ($c['kind'] === 'phone') {
            $value = trim((string) $raw);
        } elseif ($c['group'] === 'order') {
            $value = empty($c['booking']) ? __('Order online', 'contactplus-hub-by-rankplus') : __('Book a table', 'contactplus-hub-by-rankplus');
        }
        return [
            'id' => $id,
            'icon' => isset($c['icon']) ? $c['icon'] : $id,
            'label' => $label !== '' ? $label : (isset($c['verb']) ? $c['verb'] : $c['name']),
            'value' => $value,
            'url' => $r['url'],
            'booking' => !empty($c['booking']),
        ];
    }

    private static function branch(array $s, array $b, $draft)
    {
        $biz = $s['business'];
        $ctx = [
            'country' => $b['country'] !== '' ? $b['country'] : $biz['country'],
            'message' => $b['message'] !== '' ? $b['message'] : $biz['message'],
        ];
        $address = RPCH_Data::address($b);

        $maps = [];
        foreach (RPCH_Channels::ids('navigate') as $id) {
            $url = empty($s['maps'][$id]) ? '' : RPCH_Channels::map($id, $b['lat'], $b['lng'], $address);
            if ($url !== '') {
                $c = RPCH_Channels::get($id);
                $maps[$id] = ['id' => $id, 'icon' => $id, 'label' => $c['name'], 'value' => $address !== '' ? $address : __('Directions', 'contactplus-hub-by-rankplus'), 'url' => $url, 'booking' => false];
            }
        }
        $contact = [];
        foreach (RPCH_Channels::ids('contact') as $id) {
            $c = RPCH_Channels::get($id);
            $raw = $id === 'phone' ? (isset($b['phones'][0]) ? $b['phones'][0]['number'] : '') : ($c['per'] === 'business' ? $biz[$id] : $b[$id]);
            $contact[$id] = self::item($id, $raw, $ctx);
        }
        $order = [];
        foreach ($b['order'] as $o) {
            $order[] = self::item($o['ch'], $o['url'], [], $o['label']);
        }
        $order = array_values(array_filter($order));

        $form = RPCH_Forms::choice($s, $b);
        if ($form !== '' && !$draft && !RPCH_Forms::usable($form, $s, $b)) {
            $form = '';
        }

        $main = [];
        foreach ($s['main'] as $id) {
            $item = null;
            if ($id === 'form') {
                $item = $form === '' ? null : ['id' => 'form'];
            } elseif (isset($maps[$id])) {
                $item = $maps[$id];
            } elseif (!empty($contact[$id])) {
                $item = $contact[$id];
            } else {
                foreach ($order as $o) {
                    $item = $item ?: ($o['id'] === $id ? $o : null);
                }
            }
            if ($item) {
                $main[] = $item;
            }
        }
        $used = array_column($main, 'id');
        $more = [];
        foreach ($contact as $id => $item) {
            if ($item && !in_array($id, $used, true)) {
                $more[] = $id === 'phone' ? ['label' => __('Phone', 'contactplus-hub-by-rankplus')] + $item : $item;
            }
            foreach ($id === 'phone' ? array_slice($b['phones'], 1) : [] as $p) {
                $more[] = self::item('phone', $p['number'], $ctx, $p['label'] !== '' ? $p['label'] : __('Phone', 'contactplus-hub-by-rankplus'));
            }
        }

        return [
            'id' => $b['id'], 'slug' => $b['slug'], 'name' => $b['name'] !== '' ? $b['name'] : ($b['city'] !== '' ? $b['city'] : self::name($s)),
            'address' => $address, 'lat' => $b['lat'] === '' ? null : (float) $b['lat'], 'lng' => $b['lng'] === '' ? null : (float) $b['lng'],
            // From yesterday: its hours may run past midnight into today.
            'tz' => $b['tz'], 'hours' => $b['hours'], 'special' => RPCH_Hours::upcoming($b['special'], $b['tz'], 'yesterday'),
            'notes' => $b['notes'], 'main' => $main, 'more' => array_values(array_filter($more)), 'maps' => array_values($maps), 'order' => $order,
            'form' => $form === '' ? '' : RPCH_Forms::key($form, $s, $b),
        ];
    }

    public static function texts()
    {
        return [
            'dialog' => __('Contact options', 'contactplus-hub-by-rankplus'),
            'close' => __('Close', 'contactplus-hub-by-rankplus'),
            'back' => __('Back', 'contactplus-hub-by-rankplus'),
            'openHub' => __('Open contact options', 'contactplus-hub-by-rankplus'),
            'closeHub' => __('Close contact options', 'contactplus-hub-by-rankplus'),
            'contact' => __('Contact', 'contactplus-hub-by-rankplus'),
            'orderTab' => _x('Order', 'tab', 'contactplus-hub-by-rankplus'),
            'hoursTab' => _x('Hours', 'tab', 'contactplus-hub-by-rankplus'),
            'formTab' => _x('Message', 'tab', 'contactplus-hub-by-rankplus'),
            'branches' => __('Branches', 'contactplus-hub-by-rankplus'),
            'change' => __('Change branch', 'contactplus-hub-by-rankplus'),
            'choose' => __('Choose a branch', 'contactplus-hub-by-rankplus'),
            'chooseHours' => __('Opening hours: which branch?', 'contactplus-hub-by-rankplus'),
            'chooseOrder' => __('Order: which branch?', 'contactplus-hub-by-rankplus'),
            'chooseNavigate' => __('Directions: which branch?', 'contactplus-hub-by-rankplus'),
            'chooseForm' => __('Message: which branch?', 'contactplus-hub-by-rankplus'),
            'find' => __('Search by city or street', 'contactplus-hub-by-rankplus'),
            'near' => __('Nearest to me', 'contactplus-hub-by-rankplus'),
            'nearing' => __('Finding your location…', 'contactplus-hub-by-rankplus'),
            'nearNote' => __('Your location stays in this browser. We do not save it.', 'contactplus-hub-by-rankplus'),
            'nearFail' => __('We could not get your location. Search or choose from the list.', 'contactplus-hub-by-rankplus'),
            /* translators: %s: what the visitor searched for */
            'none' => __('No branch matches “%s”.', 'contactplus-hub-by-rankplus'),
            'showAll' => __('Show all branches', 'contactplus-hub-by-rankplus'),
            /* translators: %s: distance in kilometres */
            'km' => __('%s km', 'contactplus-hub-by-rankplus'),
            'nearest' => __('Nearest', 'contactplus-hub-by-rankplus'),
            'order' => __('Order online', 'contactplus-hub-by-rankplus'),
            'orderOrBook' => __('Order or book', 'contactplus-hub-by-rankplus'),
            'book' => __('Book a table', 'contactplus-hub-by-rankplus'),
            'hours' => __('Opening hours', 'contactplus-hub-by-rankplus'),
            'form' => __('Send a message', 'contactplus-hub-by-rankplus'),
            'formHint' => __('Write to us here', 'contactplus-hub-by-rankplus'),
            'social' => __('Follow us', 'contactplus-hub-by-rankplus'),
            'location' => __('Address', 'contactplus-hub-by-rankplus'),
            /* translators: %s: a clock time */
            'zone' => __('Hours are in local time. It is now %s there.', 'contactplus-hub-by-rankplus'),
            'open' => __('Open now', 'contactplus-hub-by-rankplus'),
            'soon' => __('Closing soon', 'contactplus-hub-by-rankplus'),
            'closed' => __('Closed', 'contactplus-hub-by-rankplus'),
            'always' => __('24 hours a day', 'contactplus-hub-by-rankplus'),
            'all24' => __('Open 24 hours', 'contactplus-hub-by-rankplus'),
            /* translators: %s: a clock time. Follows "Closing soon". */
            'soonAt' => __('at %s', 'contactplus-hub-by-rankplus'),
            /* translators: %s: a clock time. Follows "Open now". */
            'closesAt' => __('closes at %s', 'contactplus-hub-by-rankplus'),
            /* translators: 1: weekday, 2: clock time */
            'closesDay' => __('closes %1$s at %2$s', 'contactplus-hub-by-rankplus'),
            /* translators: %s: a clock time. Follows "Closed". */
            'opensAt' => __('opens at %s', 'contactplus-hub-by-rankplus'),
            /* translators: %s: a clock time */
            'opensTomorrow' => __('opens tomorrow at %s', 'contactplus-hub-by-rankplus'),
            /* translators: 1: weekday, 2: clock time */
            'opensDay' => __('opens %1$s at %2$s', 'contactplus-hub-by-rankplus'),
            /* translators: 1: date, 2: clock time */
            'opensDate' => __('opens on %1$s at %2$s', 'contactplus-hub-by-rankplus'),
        ];
    }
}
