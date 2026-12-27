<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Branch details as ordinary page content: a block and a shortcode that share
 * one renderer. The text is complete without scripts; hub.js adds "Open now"
 * and turns the weekly hours into this week's.
 */
final class RPCH_Block
{
    const NAME = 'contactplus-hub-by-rankplus/contact-hub';
    const TAG = 'contact_hub';
    const SHOW = ['branches', 'hours', 'order', 'navigate', 'social', 'button'];

    /** @var RPCH_Frontend */
    private $front;

    public function __construct(RPCH_Frontend $front)
    {
        $this->front = $front;
    }

    public function run()
    {
        add_shortcode(self::TAG, [$this, 'shortcode']);
        add_action('init', [$this, 'register']);
    }

    public function register()
    {
        wp_register_script('rpch-block', RPCH_URL . 'assets/js/block.js', ['wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components'], RPCH_VERSION, true);
        register_block_type(self::NAME, [
            'api_version' => 3,
            'editor_script' => 'rpch-block',
            'attributes' => ['show' => ['type' => 'string', 'default' => 'branches'], 'branch' => ['type' => 'string', 'default' => '']],
            'supports' => ['html' => false, 'align' => ['wide']],
            'render_callback' => [$this, 'render'],
        ]);
        add_action('enqueue_block_editor_assets', function () {
            $list = [];
            foreach (RPCH_Data::visible(RPCH_Data::get()) as $b) {
                $list[] = ['value' => $b['id'], 'label' => $b['name']];
            }
            wp_localize_script('rpch-block', 'RPCH_BLOCK', ['branches' => $list, 't' => [
                'title' => __('Contact Hub', 'contactplus-hub-by-rankplus'),
                'description' => __('Branches, opening hours and ways to get in touch.', 'contactplus-hub-by-rankplus'),
                'show' => __('Show', 'contactplus-hub-by-rankplus'),
                'branch' => __('Branch', 'contactplus-hub-by-rankplus'),
                'all' => __('All branches', 'contactplus-hub-by-rankplus'),
                'note' => __('Visitors see your saved Contact Hub details here.', 'contactplus-hub-by-rankplus'),
                'kinds' => self::kinds(),
            ]]);
        });
    }

    public static function kinds()
    {
        return [
            'branches' => __('Branches with hours and links', 'contactplus-hub-by-rankplus'),
            'hours' => __('Opening hours', 'contactplus-hub-by-rankplus'),
            'order' => __('Ordering links', 'contactplus-hub-by-rankplus'),
            'navigate' => __('Addresses and directions', 'contactplus-hub-by-rankplus'),
            'social' => __('Social profiles', 'contactplus-hub-by-rankplus'),
            'button' => __('A button that opens the panel', 'contactplus-hub-by-rankplus'),
        ];
    }

    public static function in_content(WP_Post $post)
    {
        return has_block(self::NAME, $post) || has_shortcode($post->post_content, self::TAG);
    }

    public function shortcode($atts)
    {
        return $this->render(shortcode_atts(['show' => 'branches', 'branch' => ''], $atts, self::TAG));
    }

    public function render($atts)
    {
        $s = $this->front->settings();
        if (!RPCH_Data::ready($s) || !$s['open']['block']) {
            return '';
        }
        $show = in_array($atts['show'], self::SHOW, true) ? $atts['show'] : 'branches';
        $list = RPCH_Data::visible($s);
        $want = (string) $atts['branch'];
        if ($want !== '') {
            $slug = RPCH_Data::slug($want);
            $list = array_values(array_filter($list, function ($b) use ($want, $slug) {
                return $b['id'] === $want || $b['slug'] === $slug;
            }));
        }
        if (!is_admin() && !(defined('REST_REQUEST') && REST_REQUEST)) {
            $this->front->load();
        }
        $html = self::cards($s, $list, $show);
        if ($html === '') {
            return '';
        }
        $c = $this->front->config();
        $n = $show === 'social' || $show === 'button' ? 1 : min(count($list), 3);
        return '<div class="rpch rpch-block is-' . esc_attr($show) . ' n' . $n . (empty($atts['align']) ? '' : ' alignwide') . '" dir="' . esc_attr($c['dir']) . '">' . $html . '</div>';
    }

    /** Escaped HTML for some branches. */
    public static function cards(array $s, array $list, $show)
    {
        $hub = $s['open']['anchors'];
        if ($show === 'button') {
            $label = $s['design']['label'] !== '' ? $s['design']['label'] : __('Contact us', 'contactplus-hub-by-rankplus');
            return $hub ? '<p><a class="rpch-cta" href="' . esc_attr(count($list) === 1 ? '#contact-hub-branch-' . $list[0]['slug'] : '#contact-hub') . '">' . esc_html($label) . '</a></p>' : '';
        }
        if ($show === 'social') {
            $li = '';
            foreach (RPCH_Channels::ids('social') as $id) {
                $r = RPCH_Channels::resolve($id, isset($s['business']['social'][$id]) ? $s['business']['social'][$id] : '');
                $li .= $r['ok'] ? '<li>' . self::a($r['url'], RPCH_Channels::get($id)['name']) . '</li>' : '';
            }
            return $li === '' ? '' : '<ul class="rpch-links">' . $li . '</ul>';
        }
        $h12 = (bool) preg_match('/[gh]/', (string) get_option('time_format', 'H:i'));
        $out = '';
        _prime_post_caches(array_filter(array_column($list, 'page')), false, false);
        foreach ($list as $b) {
            $out .= self::card($s, $b, $show, $hub, $h12);
        }
        return $out;
    }

    private static function a($url, $text)
    {
        $web = strpos($url, 'https:') === 0;
        return '<a href="' . esc_url($url, ['https', 'tel', 'sms', 'mailto']) . '"' . ($web ? ' target="_blank" rel="noopener"' : '') . '>' . esc_html($text) . '</a>';
    }

    private static function card(array $s, array $b, $show, $hub, $h12)
    {
        $address = RPCH_Data::address($b);
        $ctx = ['country' => $b['country'] !== '' ? $b['country'] : $s['business']['country']];
        $all = $show === 'branches';
        $body = '';
        $links = '';

        if (RPCH_Hours::any($b['hours']) && ($all || $show === 'hours')) {
            $body .= '<p data-rpch-status="' . esc_attr($b['id']) . '" hidden></p>';
        }
        if ($address !== '' && ($all || $show === 'navigate')) {
            $body .= '<p class="rpch-addr"><bdi>' . esc_html($address) . '</bdi></p>';
        }
        if ($all) {
            foreach ($b['notes'] as $n) {
                $body .= '<p class="rpch-note"><bdi>' . esc_html($n['text']) . '</bdi></p>';
            }
        }
        if (RPCH_Hours::any($b['hours']) && ($all || $show === 'hours')) {
            $body .= self::week($b, $h12);
        }
        if ($all) {
            foreach ($b['phones'] as $p) {
                $r = RPCH_Channels::resolve('phone', $p['number'], $ctx);
                $links .= $r['ok'] ? '<li>' . ($p['label'] !== '' ? esc_html($p['label']) . ' ' : '') . '<bdi>' . self::a($r['url'], $p['number']) . '</bdi></li>' : '';
            }
            $r = RPCH_Channels::resolve('email', $b['email']);
            $links .= $r['ok'] ? '<li>' . self::a($r['url'], $r['show']) . '</li>' : '';
        }
        if ($all || $show === 'order') {
            foreach ($b['order'] as $o) {
                $r = RPCH_Channels::resolve($o['ch'], $o['url']);
                $links .= $r['ok'] ? '<li>' . self::a($r['url'], $o['label'] !== '' ? $o['label'] : RPCH_Channels::get($o['ch'])['name']) . '</li>' : '';
            }
        }
        if ($show === 'navigate' || ($all && !$hub)) {
            foreach (RPCH_Channels::ids('navigate') as $id) {
                $url = empty($s['maps'][$id]) ? '' : RPCH_Channels::map($id, $b['lat'], $b['lng'], $address);
                $links .= $url === '' ? '' : '<li>' . self::a($url, RPCH_Channels::get($id)['name']) . '</li>';
            }
        }
        if ($all && $hub) {
            // The same words stand on every card, so the name of the link says whose they are.
            $text = __('All contact options', 'contactplus-hub-by-rankplus');
            $links .= '<li><a href="' . esc_attr('#contact-hub-branch-' . $b['slug']) . '"' . ($b['name'] === '' ? '' : ' aria-label="' . esc_attr($text . ', ' . $b['name']) . '"') . '>' . esc_html($text) . '</a></li>';
        }
        if ($body === '' && $links === '') {
            return '';
        }
        $page = $b['page'] && get_post_status($b['page']) === 'publish' && $b['page'] !== RPCH_Frontend::page_id() ? get_permalink($b['page']) : '';
        $name = esc_html($b['name'] !== '' ? $b['name'] : RPCH_Config::name($s));
        return '<article><h3>' . ($page ? '<a href="' . esc_url($page) . '">' . $name . '</a>' : $name) . '</h3>' . $body . ($links === '' ? '' : '<ul class="rpch-links">' . $links . '</ul>') . '</article>';
    }

    /** The usual week, with coming special dates under it. hub.js replaces the rows. */
    private static function week(array $b, $h12)
    {
        global $wp_locale;
        $first = (int) get_option('start_of_week', 0) % 7;
        $rows = '';
        for ($i = 0; $i < 7; $i++) {
            $d = ($first + $i) % 7;
            $rows .= '<tr><th scope="row">' . esc_html($wp_locale->get_weekday($d)) . '</th><td>' . esc_html(RPCH_Hours::text($b['hours'][$d], $h12)) . '</td></tr>';
        }
        $special = '';
        foreach (array_slice(RPCH_Hours::upcoming($b['special'], $b['tz']), 0, 6) as $x) {
            $when = date_i18n(get_option('date_format'), strtotime($x['date'] . ' 12:00 UTC')) . ($x['to'] !== '' ? ' – ' . date_i18n(get_option('date_format'), strtotime($x['to'] . ' 12:00 UTC')) : '');
            $special .= '<li>' . esc_html(($x['label'] !== '' ? $x['label'] . ', ' : '') . $when . ': ' . RPCH_Hours::text($x['ranges'], $h12)) . '</li>';
        }
        return '<table class="rpch-week" aria-label="' . esc_attr__('Opening hours', 'contactplus-hub-by-rankplus') . '"><tbody data-rpch-week="' . esc_attr($b['id']) . '">' . $rows . '</tbody></table>' . ($special === '' ? '' : '<ul class="rpch-special">' . $special . '</ul>');
    }
}
