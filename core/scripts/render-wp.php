<?php
/**
 * Prints core/wp-render.json: the WordPress plugin's lists, texts and test
 * cases, produced by the plugin's own classes with the WordPress functions
 * they call replaced by the stand-ins below.
 *
 *   npm run wp     (render-wp.mjs, which passes the WordPress plugin's folder)
 *
 * PHP 7.4 or later with mbstring. A notice, warning or deprecation stops the
 * run, and nothing is printed unless all of it worked.
 */

error_reporting(E_ALL);
ini_set('display_errors', 'stderr');
set_error_handler(function ($severity, $message, $file, $line) {
    throw new ErrorException($message, 0, $severity, $file, $line);
});
set_exception_handler(function ($e) {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    fwrite(STDERR, 'render-wp: ' . $e->getMessage() . ' (' . $e->getFile() . ':' . $e->getLine() . ")\n");
    exit(1);
});

define('ABSPATH', __DIR__ . '/');
if (!is_dir($argv[1] ?? '')) {
    throw new RuntimeException('run it with npm run wp');
}
define('PLUGIN_DIR', $argv[1] . '/');
define('SITE', 'https://example.com');
define('LOGO', 77);

/** What the stand-ins answer; each case sets its own. */
final class Wp
{
    /** @var array<string, mixed> */
    public static $options = ['time_format' => 'H:i', 'start_of_week' => 0];
    /** @var bool a translation call answers with its .po key (context, EOT, text) */
    public static $keys = false;
    /** @var int the page on screen; 0 is the home page */
    public static $page = 0;
}

final class Wp_Days
{
    public function get_weekday($d)
    {
        return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][$d];
    }
}
$GLOBALS['wp_locale'] = new Wp_Days();

function __($text, $domain = '')
{
    return $text;
}
function _x($text, $context, $domain = '')
{
    return Wp::$keys ? $context . "\4" . $text : $text;
}
function apply_filters($tag, $value)
{
    return $value;
}
function get_option($name, $default = false)
{
    return array_key_exists($name, Wp::$options) ? Wp::$options[$name] : $default;
}
function wp_strip_all_tags($text, $breaks = false)
{
    $text = strip_tags((string) preg_replace('@<(script|style)[^>]*?>.*?</\\1>@si', '', (string) $text));
    return trim($breaks ? (string) preg_replace('/[\r\n\t ]+/', ' ', $text) : $text);
}
function wp_check_invalid_utf8($text)
{
    return mb_check_encoding($text, 'UTF-8') ? $text : '';
}
function sanitize_text_field($text)
{
    // Without what WordPress does to a lone "<" and to "%41": core/src/text.ts keeps both.
    return trim((string) preg_replace('/[\r\n\t ]+/', ' ', wp_strip_all_tags(wp_check_invalid_utf8((string) $text))));
}
function sanitize_hex_color($color)
{
    return preg_match('/^#([a-f0-9]{3}){1,2}$/i', (string) $color) ? $color : null;
}
function esc_url_raw($url, $schemes = null)
{
    return preg_match('#^(' . implode('|', $schemes ?: ['https?']) . ')://[^\s<>"]+$#', (string) $url) ? $url : '';
}
function is_email($email)
{
    return filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : false;
}
function absint($n)
{
    return abs((int) $n);
}
function wp_json_encode($value, $flags = 0)
{
    return json_encode($value, $flags | JSON_THROW_ON_ERROR);
}
function wp_specialchars_decode($text, $quotes = 0)
{
    return htmlspecialchars_decode((string) $text, ENT_QUOTES);
}
function get_bloginfo($what = 'name')
{
    return '';
}
function home_url($path = '')
{
    return SITE . $path;
}
function determine_locale()
{
    return 'en_US';
}
function is_rtl()
{
    return false;
}
class WP_Post
{
    public $post_content = '';
}
function get_post($id = 0)
{
    return new WP_Post();
}
function get_post_status($id)
{
    return 'publish';
}
function get_permalink($id)
{
    return SITE . '/branch-' . $id . '/';
}
function wp_get_attachment_image_url($id, $size = '')
{
    return $id === LOGO ? SITE . '/logo.png' : false;
}
function is_front_page()
{
    return Wp::$page === 0;
}
function is_singular()
{
    return Wp::$page !== 0;
}
function get_queried_object_id()
{
    return Wp::$page;
}
function post_password_required($id = 0)
{
    return false;
}
function is_404()
{
    return false;
}
function is_search()
{
    return false;
}
function is_feed()
{
    return false;
}
function is_embed()
{
    return false;
}
function has_shortcode($text, $tag)
{
    return false;
}
function has_block($name, $post = null)
{
    return false;
}

$classes = ['block', 'channels', 'colors', 'config', 'countries', 'data', 'forms', 'frontend', 'hours', 'icons', 'schema', 'strings'];
$sources = [];
foreach ($classes as $class) {
    $sources[] = 'includes/class-rpch-' . $class . '.php';
    require_once PLUGIN_DIR . end($sources);
}
array_push($sources, 'assets/js/core.js', 'assets/js/hub.js', 'assets/css/hub.css');
foreach (['he_IL', 'ar', 'ru_RU', 'de_DE'] as $locale) {
    $sources[] = 'languages/contactplus-hub-by-rankplus-' . $locale . '.po';
}

/** One case for each argument list. */
function cases(callable $fn, array $lists)
{
    return array_map(function ($in) use ($fn) {
        return ['in' => $in, 'out' => $fn(...$in)];
    }, $lists);
}

// ---------------------------------------------------------------------------
// links

$typed = [
    'phone' => ['(212) 555-0142', '*2345', '*12', '', 'call us', '123'],
    'whatsapp' => ['050-555-0142', '*2345', '+1 212 555 0142'],
    'sms' => ['050-555-0142', '*2345'],
    'email' => ['hello@example.com', 'hello@example', 'a b@example.com', 'a@example.com?bcc=b@example.com', 'mailto:a@example.com', '<a@example.com>', ''],
    'telegram' => ['@yourname', 'yourname', 't.me/yourname', 'https://t.me/', 'https://telegram.org/x', 'https://t.me/yourname?start=1'],
    'messenger' => ['m.me/yourpage', 'yourpage', 'https://facebook.com/x'],
    'wolt' => ['wolt.com/en/usa/chicago/restaurant/x', 'https://wolt.com', 'https://notwolt.com/x', 'https://wolt.com.example.com/x'],
    'doordash' => ['https://www.doordash.com/store/x-1/'],
    'ubereats' => ['http://www.ubereats.com/store/x'],
    'tenbis' => ['https://www.10bis.co.il/next/restaurants/menu/delivery/1'],
    'tabit' => ['https://tbit.be/abc', 'https://tabit.cloud/x'],
    'ontopo' => ['https://ontopo.com/he/il/page/1'],
    'orderlink' => ['example.com/order', 'https://example.com', 'חנות.קום/הזמנה', 'javascript:alert(1)', 'https://user:pw@example.com/x', 'https://example.com:8443/x', 'https://example.com\\@evil.example/x', 'https://127.0.0.1/x', 'https://localhost/x', 'ftp://example.com/x', 'https://-a.com/x', 'https://example.com/a b', 'https://example.com/"x"', '//example.com/x', 'data:text/html,x', 'https://EXAMPLE.com/Path?q=1#top', 'https://example.com?q=1', 'https://example.com/' . str_repeat('a', 490)],
    'instagram' => ['@yourname', 'your.name', '@your.name', 'instagram.com/yourname', 'https://instagram.com/', 'https://instagram.com/#x', 'https://evilinstagram.com/x', 'https://instagram.com.evil.example/x', 'https://l.instagram.com/x'],
    'facebook' => ['facebook.com/yourpage', 'fb.com/yourpage', 'https://m.facebook.com/profile.php?id=1'],
    'tiktok' => ['@yourname', 'yourname'],
    'youtube' => ['@yourchannel', 'https://youtu.be/abc'],
    'linkedin' => ['linkedin.com/company/x', 'yourname', '@yourname'],
    'x' => ['@yourname', 'twitter.com/yourname', 'https://x.com/i/a'],
    'pinterest' => ['pinterest.com/yourname', 'https://pin.it/x'],
    'sociallink' => ['example.com/news', ' example.com/news '],
    'waze' => ['x'],
    'nothing' => ['x'],
];
$lists = [];
foreach ($typed as $id => $values) {
    foreach ($values as $value) {
        $lists[] = [$id, $value, ['country' => $id === 'phone' ? 'US' : 'IL']];
    }
}
array_push($lists, ['phone', '050-555-0142', []], ['whatsapp', '050-555-0142', ['country' => 'IL', 'message' => 'Hi! Is it open? 100% שלום & more']], ['whatsapp', '050-555-0142', ['country' => 'IL', 'message' => "It's (a) *test*~"]]);
$resolve = cases(['RPCH_Channels', 'resolve'], $lists);

$phone = cases(['RPCH_Channels', 'phone'], [
    ['050-1234567', 'IL'], ['0501234567', 'IL'], ['+972 (0)50 123 4567', 'IL'], ['00972501234567', 'IL'], ['972501234567', 'IL'], ['501234567', 'IL'],
    ['1-800-123-456', 'IL'], ['*6050', 'IL'], ['*605012', 'IL'], ['٠٥٠١٢٣٤٥٦٧', 'IL'], ['۰۵۰۱۲۳۴۵۶۷', 'IL'], ['050-12345', 'IL'], ['050-1234567 x5', 'IL'],
    ['(212) 555-0142', 'US'], ['1 212 555 0142', 'US'], ['+44 20 7946 0958', 'US'], ['911', 'US'], ['020 7946 0958', 'GB'], ['+7 495 123-45-67', 'RU'], ['8 495 123-45-67', 'RU'],
    ['030 901820', 'DE'], ['06 1234 5678', 'IT'], ['0212 555 01 42', 'TR'], ['050-1234567', ''], ['+972501234567', ''], ['+0501234567', ''], ['+1', ''], ['', 'IL'], ['++972', 'IL'], ['+1234567890123456', ''],
]);

$map = cases(['RPCH_Channels', 'map'], [
    ['waze', '32.8', '34.98', '1 Panorama Rd'], ['googlemaps', '32.8', '34.98', ''], ['applemaps', '-32.8', '34.98', ''],
    ['waze', '', '', '1 Panorama Rd, Haifa'], ['googlemaps', '', '', "St. John's (rear) & Co, חיפה"], ['applemaps', '', '', ''], ['phone', '1', '1', 'x'],
]);

// ---------------------------------------------------------------------------
// hours, colours, names in links

$time = cases(['RPCH_Hours', 'time'], [['7'], ['730'], ['0730'], ['7:30'], ['7.30'], ['07 30'], [' 9 '], ['24'], ['24:00'], ['24:01'], ['25'], ['9:60'], ['9am'], [''], ['12345'], [null], [7]]);
$ranges = cases(['RPCH_Hours', 'ranges'], [
    [null], ['x'], [[['9', '17']]], [[['16', '21'], ['7', '13']]], [[['18', '2']]], [[['8', '8']]], [[['0', '24']]], [[['24:00', '6']]], [[['9', '0']]],
    [[['9', 'x'], ['10', '11'], 'x', ['12']]], [[['1', '2'], ['3', '4'], ['5', '6'], ['7', '8'], ['9', '10'], ['11', '12'], ['13', '14']]],
]);
$colors = array_map(function ($hex) {
    return ['in' => [$hex], 'out' => ['css' => RPCH_Colors::css($hex), 'on' => RPCH_Colors::on($hex), 'contrast' => round(RPCH_Colors::contrast($hex, '#ffffff'), 6)]];
}, ['#1a66e8', '#0b7a4b', '#5b2245', '#c2410c', '#ffd84d', '#16181d', '#ffffff', '#000000', '#777777', '#ff0000', '#00ffcc', '#f0f0f0']);
$slug = cases(['RPCH_Data', 'slug'], [['Haifa Center'], ['  תל אביב - צפון  '], ['São Paulo'], ['a//b..c'], [''], ['---'], [str_repeat('ab ', 40)], [5], ['Straße 9'], [['x']]]);

// ---------------------------------------------------------------------------
// settings

$evil = '<script>alert(1)</script><img src=x onerror=alert(1)>';
$haifa = ['id' => 'haifa', 'slug' => 'haifa', 'type' => 'Bakery', 'name' => 'Haifa', 'street' => '1 Panorama Rd', 'city' => 'Haifa', 'lat' => '32.8', 'lng' => '34.98', 'tz' => 'Asia/Jerusalem',
    'phones' => [['number' => '04-555-0142', 'label' => ''], ['number' => '04-555-0143', 'label' => 'Kitchen'], ['number' => '04-555-0144', 'label' => ''], ['number' => 'nonsense', 'label' => 'Bad']],
    'whatsapp' => '050-555-0142', 'email' => 'haifa@example.com', 'sms' => '050-555-0142', 'message' => 'Hi Haifa',
    'hours' => [[['07:00', '13:00'], ['16:00', '21:00']], [['07:00', '13:00'], ['16:00', '21:00']], [], [['00:00', '24:00']], [['18:00', '02:00']], [], []],
    'special' => [['date' => '2099-12-31', 'to' => '2100-01-02', 'label' => 'New Year', 'ranges' => []], ['date' => '2099-05-01', 'to' => '', 'label' => 'Short day', 'ranges' => [['09:00', '13:00']]], ['date' => '2001-01-01', 'to' => '', 'label' => 'Long ago', 'ranges' => []]],
    'notes' => [['icon' => 'parking', 'text' => 'Free parking'], ['icon' => 'check', 'text' => 'Kosher']],
    'order' => [['ch' => 'wolt', 'url' => 'wolt.com/x', 'label' => ''], ['ch' => 'ontopo', 'url' => 'https://ontopo.com/x', 'label' => ''], ['ch' => 'orderlink', 'url' => 'example.com/order', 'label' => 'Order here'], ['ch' => 'wolt', 'url' => 'https://example.com/x', 'label' => 'Bad']],
    'page' => 5];
$ny = ['id' => 'ny', 'slug' => 'new-york', 'type' => 'Store', 'name' => 'New York', 'street' => '210 Bedford Ave', 'city' => 'Brooklyn', 'region' => 'NY', 'postal' => '11211', 'country' => 'US', 'tz' => 'America/New_York', 'phones' => [['number' => '(212) 555-0142', 'label' => 'Orders']], 'order' => [['ch' => 'ontopo', 'url' => 'https://ontopo.com/ny', 'label' => '']], 'form' => 'none'];
$full = [
    'setupDone' => true, 'credit' => false,
    'business' => ['name' => 'Tamar & Rye', 'logo' => LOGO, 'country' => 'IL', 'mainBranch' => 'haifa', 'message' => 'Hello', 'form' => 'cf7:12', 'telegram' => '@tamar', 'messenger' => 'm.me/tamar', 'social' => ['instagram' => '@tamar.rye', 'facebook' => 'https://evil.example/x', 'sociallink' => 'example.com/news'], 'profiles' => ['https://example.org/a,b', 'https://example.org/a,b']],
    'main' => ['phone', 'whatsapp', 'googlemaps', 'form'],
    'branches' => [$haifa, $ny, ['id' => 'secret', 'name' => 'Secret branch', 'city' => 'Nowhere', 'hidden' => true, 'phones' => [['number' => '04-555-0199', 'label' => '']]]],
];
$small = ['setupDone' => true, 'business' => ['name' => 'One', 'country' => 'US'], 'branches' => [['id' => 'main', 'phones' => [['number' => '(212) 555-0142', 'label' => '']]]]];
$over = function (array $change) use ($full) {
    return array_replace_recursive($full, $change);
};
$settings = [
    $full, $small, null, 'x', [], ['branches' => 'x', 'business' => 3, 'design' => false, 'open' => 'y', 'main' => 1, 'maps' => 'z'], ['branches' => [null, 'a', 7]],
    [
        'extra' => 1, 'setupDone' => 'yes', 'credit' => '1',
        'business' => ['name' => $evil . 'Name', 'country' => 'zz', 'mainBranch' => 'gone', 'message' => $evil, 'social' => ['instagram' => $evil, 'nope' => 'x'], 'profiles' => ['javascript:alert(1)', 'https://example.com/me', ['x']]],
        'main' => ['phone', 'phone', 'instagram', 'form', ['x'], 'email', 'waze', 'whatsapp'],
        'maps' => ['waze' => '0', 'other' => 1],
        'open' => ['rule' => 'never', 'anchors' => 0],
        'design' => ['color' => 'red;}body{display:none', 'shape' => 'star', 'label' => str_repeat('א', 90), 'size' => 'xl', 'side' => 'top', 'bottomDesktop' => 9999, 'bottomMobile' => [], 'theme' => 'pink'],
        'branches' => [
            ['id' => 'A b/..', 'slug' => 'Haifa Center', 'hidden' => true, 'type' => 'Person', 'name' => $evil . 'B', 'lat' => '32,8', 'lng' => '', 'tz' => 'Mars/Base', 'form' => 'none',
                'phones' => [['number' => " 04-1\t2 ", 'label' => '<b>x</b> 100% ok'], 'x', ['label' => 'no number']], 'special' => [['date' => '2099-02-30'], ['date' => '2099-02-03', 'to' => '2099-02-01'], 'x'], 'notes' => [['icon' => 'bomb', 'text' => 'a  b'], ['text' => '  ']], 'order' => [['ch' => 'instagram', 'url' => 'x'], ['ch' => 'wolt', 'url' => ''], ['ch' => 'wolt', 'url' => 'https://wolt.com/%D7%90', 'label' => $evil]]],
            ['id' => 'ab', 'slug' => 'haifa-center', 'lat' => '91', 'lng' => '10', 'country' => 'us'],
            ['id' => 'AB!', 'slug' => '', 'lat' => ' 32.12345678 ', 'lng' => '-0.50'],
            ['id' => '', 'slug' => '***', 'lat' => '1e1', 'lng' => '5'],
        ],
    ],
    ['design' => ['color' => '#ABCDEF', 'bottomDesktop' => '12px', 'bottomMobile' => '-5', 'label' => ' Hi '], 'maps' => ['waze' => false, 'googlemaps' => 'true', 'applemaps' => 1]],
    ['design' => ['color' => '#abc'], 'credit' => true, 'main' => []],
];
$sanitize = array_map(function ($in) {
    return ['in' => $in, 'out' => RPCH_Data::sanitize($in)];
}, $settings);

$config = array_map(function ($raw) {
    Wp::$options['time_format'] = $raw['h12'] ? 'g:i a' : 'H:i';
    Wp::$options['start_of_week'] = $raw['weekStart'];
    $s = RPCH_Data::sanitize($raw['settings']);
    return ['in' => $s, 'h12' => $raw['h12'], 'weekStart' => $raw['weekStart'], 'out' => RPCH_Config::build($s, true)];
}, [
    ['settings' => $full, 'h12' => false, 'weekStart' => 0],
    ['settings' => $small, 'h12' => true, 'weekStart' => 1],
    ['settings' => $over(['main' => ['wolt', 'ontopo', 'email', 'telegram'], 'maps' => ['waze' => false], 'business' => ['form' => '']]), 'h12' => false, 'weekStart' => 6],
    ['settings' => $over(['main' => ['applemaps', 'messenger', 'sms', 'doordash']]), 'h12' => false, 'weekStart' => 0],
    ['settings' => ['setupDone' => true, 'branches' => [['id' => 'a', 'city' => 'Chicago'], ['id' => 'b']]], 'h12' => false, 'weekStart' => 0],
]);

$schema = array_map(function ($raw) {
    list($in, Wp::$page) = $raw;
    $s = RPCH_Data::sanitize($in);
    Wp::$options[RPCH_Data::OPTION] = $s;
    ob_start();
    (new RPCH_Schema(new RPCH_Frontend()))->print_own();
    $html = (string) ob_get_clean();
    $data = preg_match('#^<script[^>]*>(.*)</script>\s*$#s', $html, $m) ? json_decode($m[1], true, 32, JSON_THROW_ON_ERROR) : null;
    return ['in' => $s, 'page' => Wp::$page, 'out' => $data];
}, [
    [$full, 0], [$full, 5], [$full, 9], [$small, 0], [$over(['setupDone' => false]), 0],
    [$over(['branches' => [['type' => 'Restaurant', 'hours' => [[['00:00', '24:00']]]], ['email' => 'ny@example.com', 'lat' => '40.7', 'lng' => '-73.9']]]), 0],
]);
Wp::$page = 0;

// ---------------------------------------------------------------------------
// lists and texts, by their .po keys

$zones = [];
foreach (array_keys(RPCH_Countries::PHONE) as $code) {
    try {
        $list = DateTimeZone::listIdentifiers(DateTimeZone::PER_COUNTRY, $code);
    } catch (ValueError $e) {
        $list = [];
    }
    if (is_array($list) && count($list) === 1) {
        $zones[$code] = $list[0];
    }
}
Wp::$keys = true;
$hashes = [];
foreach ($sources as $file) {
    $hashes[$file] = hash_file('sha256', PLUGIN_DIR . $file);
}
echo json_encode([
    'sources' => $hashes,
    'channels' => RPCH_Channels::all(),
    'countries' => ['phone' => RPCH_Countries::PHONE, 'service' => RPCH_Countries::SERVICE],
    'zoneOf' => $zones,
    'types' => RPCH_Data::types(),
    'food' => RPCH_Data::FOOD,
    'noteIcons' => RPCH_Data::NOTE_ICONS,
    'icons' => RPCH_Icons::sprite(),
    'texts' => RPCH_Config::texts(),
    'adminTexts' => array_keys(RPCH_Strings::all()),
    'cases' => compact('resolve', 'phone', 'map', 'time', 'ranges', 'colors', 'slug', 'sanitize', 'config', 'schema'),
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), "\n";
