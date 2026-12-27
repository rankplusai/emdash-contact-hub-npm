<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * The settings: one option, one sanitizer. sanitize() rebuilds the whole array
 * key by key, so nothing unknown is ever stored and every reader can trust the
 * shape. The format itself knows nothing about WordPress apart from the logo
 * and page ids.
 */
final class RPCH_Data
{
    const OPTION = 'rpch_settings';
    const VERSION = 1;
    const MAX_BRANCHES = 200;
    const PARTS = ['hours', 'order', 'navigate', 'form', 'social', 'branches'];
    const NOTE_ICONS = ['note', 'parking', 'door', 'check'];

    /** schema.org types that are a LocalBusiness, checked against its vocabulary file. */
    const FOOD = ['Bakery', 'BarOrPub', 'CafeOrCoffeeShop', 'FastFoodRestaurant', 'IceCreamShop', 'Restaurant', 'Winery'];

    public static function types()
    {
        return [
            'LocalBusiness' => __('Local business', 'contactplus-hub-by-rankplus'),
            'Restaurant' => __('Restaurant', 'contactplus-hub-by-rankplus'),
            'CafeOrCoffeeShop' => __('Café', 'contactplus-hub-by-rankplus'),
            'Bakery' => __('Bakery', 'contactplus-hub-by-rankplus'),
            'BarOrPub' => __('Bar or pub', 'contactplus-hub-by-rankplus'),
            'FastFoodRestaurant' => __('Fast food', 'contactplus-hub-by-rankplus'),
            'IceCreamShop' => __('Ice cream shop', 'contactplus-hub-by-rankplus'),
            'Winery' => __('Winery', 'contactplus-hub-by-rankplus'),
            'Store' => __('Store', 'contactplus-hub-by-rankplus'),
            'ClothingStore' => __('Clothing store', 'contactplus-hub-by-rankplus'),
            'ShoeStore' => __('Shoe store', 'contactplus-hub-by-rankplus'),
            'JewelryStore' => __('Jewelry store', 'contactplus-hub-by-rankplus'),
            'BookStore' => __('Bookstore', 'contactplus-hub-by-rankplus'),
            'ToyStore' => __('Toy store', 'contactplus-hub-by-rankplus'),
            'ElectronicsStore' => __('Electronics store', 'contactplus-hub-by-rankplus'),
            'FurnitureStore' => __('Furniture store', 'contactplus-hub-by-rankplus'),
            'HomeGoodsStore' => __('Home goods store', 'contactplus-hub-by-rankplus'),
            'HardwareStore' => __('Hardware store', 'contactplus-hub-by-rankplus'),
            'SportingGoodsStore' => __('Sporting goods store', 'contactplus-hub-by-rankplus'),
            'PetStore' => __('Pet store', 'contactplus-hub-by-rankplus'),
            'Florist' => __('Florist', 'contactplus-hub-by-rankplus'),
            'GroceryStore' => __('Grocery store', 'contactplus-hub-by-rankplus'),
            'ConvenienceStore' => __('Convenience store', 'contactplus-hub-by-rankplus'),
            'BeautySalon' => __('Beauty salon', 'contactplus-hub-by-rankplus'),
            'HairSalon' => __('Hair salon', 'contactplus-hub-by-rankplus'),
            'NailSalon' => __('Nail salon', 'contactplus-hub-by-rankplus'),
            'DaySpa' => __('Spa', 'contactplus-hub-by-rankplus'),
            'ExerciseGym' => __('Gym', 'contactplus-hub-by-rankplus'),
            'Dentist' => __('Dental clinic', 'contactplus-hub-by-rankplus'),
            'MedicalClinic' => __('Medical clinic', 'contactplus-hub-by-rankplus'),
            'Physician' => __('Doctor', 'contactplus-hub-by-rankplus'),
            'Optician' => __('Optician', 'contactplus-hub-by-rankplus'),
            'Pharmacy' => __('Pharmacy', 'contactplus-hub-by-rankplus'),
            'AutoRepair' => __('Auto repair shop', 'contactplus-hub-by-rankplus'),
            'AutoDealer' => __('Car dealer', 'contactplus-hub-by-rankplus'),
            'AutoRental' => __('Car rental', 'contactplus-hub-by-rankplus'),
            'GasStation' => __('Gas station', 'contactplus-hub-by-rankplus'),
            'AccountingService' => __('Accountant', 'contactplus-hub-by-rankplus'),
            'Attorney' => __('Lawyer', 'contactplus-hub-by-rankplus'),
            'InsuranceAgency' => __('Insurance agency', 'contactplus-hub-by-rankplus'),
            'RealEstateAgent' => __('Real estate agency', 'contactplus-hub-by-rankplus'),
            'TravelAgency' => __('Travel agency', 'contactplus-hub-by-rankplus'),
            'Hotel' => __('Hotel', 'contactplus-hub-by-rankplus'),
            'BedAndBreakfast' => __('Guest house', 'contactplus-hub-by-rankplus'),
            'ChildCare' => __('Child care', 'contactplus-hub-by-rankplus'),
            'Electrician' => __('Electrician', 'contactplus-hub-by-rankplus'),
            'Plumber' => __('Plumber', 'contactplus-hub-by-rankplus'),
            'HVACBusiness' => __('Heating and cooling', 'contactplus-hub-by-rankplus'),
            'GeneralContractor' => __('Building contractor', 'contactplus-hub-by-rankplus'),
            'Locksmith' => __('Locksmith', 'contactplus-hub-by-rankplus'),
            'MovingCompany' => __('Moving company', 'contactplus-hub-by-rankplus'),
            'DryCleaningOrLaundry' => __('Laundry', 'contactplus-hub-by-rankplus'),
            'SelfStorage' => __('Self storage', 'contactplus-hub-by-rankplus'),
        ];
    }

    public static function defaults()
    {
        return [
            'version' => self::VERSION,
            'setupDone' => false,
            'business' => ['name' => '', 'logo' => 0, 'country' => '', 'mainBranch' => 'main', 'message' => '', 'form' => '', 'shortcode' => '', 'telegram' => '', 'messenger' => '', 'social' => [], 'profiles' => []],
            'maps' => ['waze' => true, 'googlemaps' => true, 'applemaps' => true],
            'main' => ['phone', 'whatsapp', 'googlemaps', 'form'],
            'branches' => [self::blank_branch('main')],
            'open' => ['fabDesktop' => true, 'fabMobile' => true, 'anchors' => true, 'block' => true, 'rule' => 'all', 'pages' => []],
            'design' => ['color' => '#1a66e8', 'shape' => 'pill', 'icon' => 'chat', 'label' => '', 'size' => 'm', 'side' => 'auto', 'bottomDesktop' => 24, 'bottomMobile' => 20, 'theme' => 'light'],
            'credit' => false,
        ];
    }

    public static function blank_branch($id)
    {
        return [
            'id' => $id, 'slug' => $id, 'hidden' => false, 'type' => 'LocalBusiness', 'name' => '',
            'street' => '', 'city' => '', 'region' => '', 'postal' => '', 'country' => '', 'lat' => '', 'lng' => '', 'tz' => 'UTC',
            'phones' => [], 'whatsapp' => '', 'sms' => '', 'email' => '', 'message' => '',
            'hours' => array_fill(0, 7, []), 'special' => [], 'notes' => [], 'order' => [],
            'form' => '', 'shortcode' => '', 'page' => 0,
        ];
    }

    /** The stored settings, always in full shape. */
    public static function get()
    {
        $stored = get_option(self::OPTION, null);
        return is_array($stored) ? self::sanitize($stored) : self::defaults();
    }

    /** Whether visitors get anything at all. */
    public static function ready(array $s)
    {
        return $s['setupDone'] === true;
    }

    /** Clean and store. $from says who saves, so the Rank+ link does not answer itself. */
    public static function save($input, $from = 'admin')
    {
        $clean = self::sanitize($input);
        update_option(self::OPTION, $clean);
        /**
         * The hub's settings were saved.
         *
         * @param array  $clean the stored settings
         * @param string $from  'admin' or 'rankplus'
         */
        do_action('rpch_saved', $clean, $from);
        return self::get();
    }

    /** @return array|null the main branch: the chosen one, else the first */
    public static function main_index(array $s)
    {
        foreach ($s['branches'] as $i => $b) {
            if ($b['id'] === $s['business']['mainBranch']) {
                return $i;
            }
        }
        return 0;
    }

    /** Branches visitors may see, in order. */
    public static function visible(array $s)
    {
        return array_values(array_filter($s['branches'], function ($b) {
            return !$b['hidden'];
        }));
    }

    /** The address as one line, for people. */
    public static function address(array $b)
    {
        return implode(', ', array_filter([$b['street'], $b['city'], $b['region'] === '' ? '' : trim($b['region'] . ' ' . $b['postal'])], 'strlen'));
    }

    // ------------------------------------------------------------------

    private static function arr($v)
    {
        return is_array($v) ? $v : [];
    }

    private static function text($v, $max = 190)
    {
        return is_scalar($v) ? trim(mb_substr(sanitize_text_field((string) $v), 0, $max)) : '';
    }

    /** What was typed into a link or number field. Percent codes stay: they are part of addresses. */
    private static function typed($v)
    {
        if (!is_scalar($v)) {
            return '';
        }
        $v = wp_strip_all_tags(wp_check_invalid_utf8((string) $v), true);
        return trim(mb_substr((string) preg_replace('/[\x00-\x1F\x7F]/', '', $v), 0, RPCH_Channels::MAX));
    }

    private static function pick($v, array $allowed, $default)
    {
        return is_scalar($v) && in_array((string) $v, $allowed, true) ? (string) $v : $default;
    }

    private static function bool($v)
    {
        return $v === true || $v === 1 || $v === '1' || $v === 'true';
    }

    private static function country($v)
    {
        $v = is_scalar($v) ? strtoupper((string) $v) : '';
        return isset(RPCH_Countries::PHONE[$v]) ? $v : '';
    }

    private static function coord($v, $limit)
    {
        $v = is_scalar($v) ? str_replace(',', '.', trim((string) $v)) : '';
        return is_numeric($v) && abs((float) $v) <= $limit ? (string) round((float) $v, 7) : '';
    }

    private static function date($v)
    {
        return is_string($v) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1]) ? $v : '';
    }

    /** '', 'none', 'shortcode' or 'plugin:id'. */
    private static function form($v, $branch)
    {
        $v = is_scalar($v) ? (string) $v : '';
        if ($v === 'shortcode' || ($branch && $v === 'none') || preg_match('/^(' . implode('|', RPCH_Forms::IDS) . '):[1-9]\d{0,18}$/', $v)) {
            return $v;
        }
        return '';
    }

    /** WordPress fills in for mb_substr on a server without mbstring, but not for this one. */
    public static function lower($v)
    {
        return function_exists('mb_strtolower') ? mb_strtolower($v) : strtolower($v);
    }

    /** Lower-case letters and digits of any script, joined by hyphens. */
    public static function slug($v)
    {
        $v = is_scalar($v) ? self::lower(wp_check_invalid_utf8((string) $v)) : '';
        return trim(mb_substr(trim((string) preg_replace('/[^\p{L}\p{M}\p{N}]+/u', '-', $v), '-'), 0, 60), '-');
    }

    private static function unique($want, array $taken)
    {
        $n = 2;
        $try = $want;
        while (in_array($try, $taken, true)) {
            $try = $want . '-' . $n++;
        }
        return $try;
    }

    public static function sanitize($in)
    {
        $in = self::arr($in);
        $d = self::defaults();
        $biz = self::arr(isset($in['business']) ? $in['business'] : null) + $d['business'];
        $get = function ($group) use ($in, $d) {
            return self::arr(isset($in[$group]) ? $in[$group] : null) + $d[$group];
        };

        $out = $d;
        $out['setupDone'] = self::bool(isset($in['setupDone']) ? $in['setupDone'] : false);
        $out['credit'] = self::bool($in['credit'] ?? false);

        $social = [];
        foreach (RPCH_Channels::ids('social') as $id) {
            $v = self::typed(isset($biz['social'][$id]) ? $biz['social'][$id] : '');
            if ($v !== '') {
                $social[$id] = $v;
            }
        }
        $profiles = [];
        foreach (self::arr($biz['profiles']) as $p) {
            $p = esc_url_raw(self::typed($p), ['http', 'https']);
            if ($p !== '' && count($profiles) < 20) {
                $profiles[$p] = $p;
            }
        }

        $branches = [];
        $ids = [];
        $slugs = [];
        foreach (array_slice(array_values(self::arr(isset($in['branches']) ? $in['branches'] : null)), 0, self::MAX_BRANCHES) as $b) {
            $b = self::branch(self::arr($b));
            $b['id'] = self::unique($b['id'] !== '' ? $b['id'] : 'branch', $ids);
            $b['slug'] = self::unique($b['slug'] !== '' ? $b['slug'] : $b['id'], $slugs);
            $ids[] = $b['id'];
            $slugs[] = $b['slug'];
            $branches[] = $b;
        }
        $out['branches'] = $branches ?: $d['branches'];

        $out['business'] = [
            'name' => self::text($biz['name']),
            'logo' => max(0, (int) (is_scalar($biz['logo']) ? $biz['logo'] : 0)),
            'country' => self::country($biz['country']),
            'mainBranch' => is_scalar($biz['mainBranch']) ? (string) $biz['mainBranch'] : '',
            'message' => self::text($biz['message'], 500),
            'form' => self::form($biz['form'], false),
            'shortcode' => self::shortcode($biz['shortcode']),
            'telegram' => self::typed($biz['telegram']),
            'messenger' => self::typed($biz['messenger']),
            'social' => $social,
            'profiles' => array_values($profiles),
        ];
        // The main branch always exists and is never hidden.
        $main = self::main_index($out);
        $out['business']['mainBranch'] = $out['branches'][$main]['id'];
        $out['branches'][$main]['hidden'] = false;

        foreach ($get('maps') as $id => $on) {
            if (isset($d['maps'][$id])) {
                $out['maps'][$id] = self::bool($on);
            }
        }

        $may = array_merge(array_diff(array_keys(RPCH_Channels::all()), RPCH_Channels::ids('social')), ['form']);
        $out['main'] = array_slice(array_values(array_unique(array_filter(
            isset($in['main']) && is_array($in['main']) ? $in['main'] : $d['main'],
            function ($id) use ($may) {
                return is_string($id) && in_array($id, $may, true);
            }
        ))), 0, 4);

        $open = $get('open');
        foreach (['fabDesktop', 'fabMobile', 'anchors', 'block'] as $k) {
            $out['open'][$k] = self::bool($open[$k]);
        }
        $out['open']['rule'] = self::pick($open['rule'], ['all', 'only', 'except'], 'all');
        $out['open']['pages'] = array_slice(array_values(array_unique(array_filter(array_map('absint', array_filter(self::arr($open['pages']), 'is_scalar'))))), 0, 200);

        $g = $get('design');
        $color = is_string($g['color']) ? sanitize_hex_color(strtolower($g['color'])) : '';
        $out['design'] = [
            'color' => $color && strlen($color) === 7 ? $color : $d['design']['color'],
            'shape' => self::pick($g['shape'], ['pill', 'circle', 'square'], 'pill'),
            'icon' => self::pick($g['icon'], ['chat', 'phone', 'pin', 'shop'], 'chat'),
            'label' => self::text($g['label'], 40),
            'size' => self::pick($g['size'], ['s', 'm', 'l'], 'm'),
            'side' => self::pick($g['side'], ['auto', 'left', 'right'], 'auto'),
            'bottomDesktop' => min(400, max(8, (int) (is_scalar($g['bottomDesktop']) ? $g['bottomDesktop'] : 24))),
            'bottomMobile' => min(400, max(8, (int) (is_scalar($g['bottomMobile']) ? $g['bottomMobile'] : 20))),
            'theme' => self::pick($g['theme'], ['light', 'dark', 'auto'], 'light'),
        ];
        return $out;
    }

    private static function zones()
    {
        static $zones = null;
        if ($zones === null) {
            $zones = array_flip(timezone_identifiers_list());
        }
        return $zones;
    }

    private static function shortcode($v)
    {
        $v = self::text($v, 300);
        return $v !== '' && $v[0] === '[' && substr($v, -1) === ']' ? $v : '';
    }

    private static function branch(array $in)
    {
        $in += self::blank_branch('');
        $b = [
            'id' => substr((string) preg_replace('/[^a-z0-9\-]/', '', is_scalar($in['id']) ? strtolower((string) $in['id']) : ''), 0, 40),
            'slug' => self::slug($in['slug']),
            'hidden' => self::bool($in['hidden']),
            'type' => self::pick($in['type'], array_keys(self::types()), 'LocalBusiness'),
            'name' => self::text($in['name'], 120),
            'street' => self::text($in['street']),
            'city' => self::text($in['city'], 100),
            'region' => self::text($in['region'], 100),
            'postal' => self::text($in['postal'], 20),
            'country' => self::country($in['country']),
            'lat' => self::coord($in['lat'], 90),
            'lng' => self::coord($in['lng'], 180),
            'tz' => is_string($in['tz']) && isset(self::zones()[$in['tz']]) ? $in['tz'] : 'UTC',
            'phones' => [], 'whatsapp' => self::typed($in['whatsapp']), 'sms' => self::typed($in['sms']), 'email' => self::typed($in['email']),
            'message' => self::text($in['message'], 500),
            'hours' => [], 'special' => [], 'notes' => [], 'order' => [],
            'form' => self::form($in['form'], true), 'shortcode' => self::shortcode($in['shortcode']),
            'page' => max(0, (int) (is_scalar($in['page']) ? $in['page'] : 0)),
        ];
        // One coordinate without the other points nowhere.
        if ($b['lat'] === '' || $b['lng'] === '') {
            $b['lat'] = $b['lng'] = '';
        }
        foreach (array_slice(self::arr($in['phones']), 0, 5) as $p) {
            $p = self::arr($p) + ['number' => '', 'label' => ''];
            $number = self::typed($p['number']);
            if ($number !== '') {
                $b['phones'][] = ['number' => $number, 'label' => self::text($p['label'], 60)];
            }
        }
        $hours = self::arr($in['hours']);
        for ($d = 0; $d < 7; $d++) {
            $b['hours'][$d] = RPCH_Hours::ranges(isset($hours[$d]) ? $hours[$d] : null);
        }
        foreach (array_slice(self::arr($in['special']), 0, 100) as $s) {
            $s = self::arr($s) + ['date' => '', 'to' => '', 'label' => '', 'ranges' => []];
            $date = self::date($s['date']);
            $to = self::date($s['to']);
            if ($date !== '') {
                $b['special'][] = ['date' => $date, 'to' => $to > $date ? $to : '', 'label' => self::text($s['label'], 60), 'ranges' => RPCH_Hours::ranges($s['ranges'])];
            }
        }
        foreach (array_slice(self::arr($in['notes']), 0, 12) as $n) {
            $n = self::arr($n) + ['icon' => 'note', 'text' => ''];
            $text = self::text($n['text']);
            if ($text !== '') {
                $b['notes'][] = ['icon' => self::pick($n['icon'], self::NOTE_ICONS, 'note'), 'text' => $text];
            }
        }
        $services = RPCH_Channels::ids('order');
        foreach (array_slice(self::arr($in['order']), 0, 12) as $o) {
            $o = self::arr($o) + ['ch' => '', 'url' => '', 'label' => ''];
            $url = self::typed($o['url']);
            if ($url !== '' && is_string($o['ch']) && in_array($o['ch'], $services, true)) {
                $b['order'][] = ['ch' => $o['ch'], 'url' => $url, 'label' => self::text($o['label'], 60)];
            }
        }
        return $b;
    }
}
