<?php

if (!defined('ABSPATH')) {
    exit;
}

/** Prints the panel, its button and its data on the site. */
final class RPCH_Frontend
{
    /** @var array|null */
    private $settings;
    /** @var array|null public config, once built */
    private $config;
    private $forms = [];
    /** How many branches the panel also carries as plain text. A chain has its own page for that. */
    const TEXT_BRANCHES = 20;
    private $panel = false;
    private $printed = false;

    public function run()
    {
        add_action('wp_enqueue_scripts', [$this, 'prepare'], 99);
        add_action('wp_footer', [$this, 'footer'], 5);
    }

    public function settings()
    {
        if ($this->settings === null) {
            $this->settings = RPCH_Data::get();
        }
        return $this->settings;
    }

    /** Page builders put their own controls over the live page, so the panel stays away there. */
    public static function in_builder()
    {
        // phpcs:disable WordPress.Security.NonceVerification.Recommended -- presence checks only, nothing is read or stored.
        foreach (['et_fb', 'fl_builder', 'vc_editable', 'ct_builder', 'oxygen_iframe', 'brizy-edit', 'brizy-edit-iframe', 'tve', 'bricks', 'breakdance', 'breakdance_iframe', 'elementor-preview'] as $flag) {
            if (isset($_GET[$flag])) {
                return true;
            }
        }
        // phpcs:enable
        return false;
    }

    private static function plain_page()
    {
        return !is_admin() && !is_feed() && !is_embed() && !is_robots() && !self::in_builder()
            && !(function_exists('amp_is_request') && amp_is_request());
    }

    /** The page being shown, also when it is the shop or the posts page. */
    public static function page_id()
    {
        if (function_exists('is_shop') && is_shop()) {
            return (int) wc_get_page_id('shop');
        }
        return is_singular() || is_home() ? (int) get_queried_object_id() : 0;
    }

    public static function button_here(array $open)
    {
        $listed = in_array(self::page_id(), $open['pages'], true);
        $show = $open['rule'] === 'only' ? $listed : ($open['rule'] === 'except' ? !$listed : true);
        /** Show or hide the floating button on the current page. */
        return (bool) apply_filters('rpch_show_button', $show);
    }

    public static function register()
    {
        $js = ['in_footer' => true, 'strategy' => 'defer'];
        wp_register_style('rpch-hub', RPCH_URL . 'assets/css/hub.css', [], RPCH_VERSION);
        wp_register_script('rpch-core', RPCH_URL . 'assets/js/core.js', [], RPCH_VERSION, $js);
        wp_register_script('rpch-hub', RPCH_URL . 'assets/js/hub.js', ['rpch-core'], RPCH_VERSION, $js);
    }

    public function config()
    {
        if ($this->config === null) {
            $s = $this->settings();
            $c = RPCH_Config::build($s);
            $here = self::button_here($s['open']);
            $c['open']['fabDesktop'] = $here && $c['open']['fabDesktop'];
            $c['open']['fabMobile'] = $here && $c['open']['fabMobile'];
            $this->config = $c;
        }
        return $this->config;
    }

    /** Styles, script and data: for the panel, and for the block on a page without it. */
    public function load()
    {
        $this->style();
        $this->script();
    }

    private function style()
    {
        if (wp_style_is('rpch-hub', 'enqueued')) {
            return;
        }
        self::register();
        wp_enqueue_style('rpch-hub');
        wp_add_inline_style('rpch-hub', RPCH_Colors::css($this->settings()['design']['color']));
    }

    private function script()
    {
        if (wp_script_is('rpch-hub', 'enqueued')) {
            return;
        }
        self::register();
        wp_enqueue_script('rpch-hub');
        wp_add_inline_script('rpch-core', 'window.RPCH_CONFIG=' . wp_json_encode($this->config(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . ';', 'before');
    }

    public function prepare()
    {
        $s = $this->settings();
        if (!RPCH_Data::ready($s) || !self::plain_page()) {
            return;
        }
        $o = $this->config()['open'];
        if ($o['fabDesktop'] || $o['fabMobile'] || $o['anchors']) {
            $this->panel = true;
            // Now, not in the footer: a form plugin adds its own styles and scripts while it renders.
            $this->forms = RPCH_Forms::render_all($s);
        }
        $post = is_singular() ? get_post() : null;
        if ($post && RPCH_Block::in_content($post)) {
            $this->load();
        } elseif ($this->panel) {
            // Nothing of the panel shows before its script ran, so its styles
            // wait for the footer and do not hold back the page itself.
            $this->script();
        }
    }

    public function footer()
    {
        if (!$this->panel || $this->printed) {
            return;
        }
        $this->printed = true;
        $c = $this->config();
        $this->style();
        wp_print_styles(['rpch-hub']);
        echo wp_kses(RPCH_Icons::sprite(self::icons($c)), RPCH_Icons::KSES);
        self::frame($c, $this->forms, $this->settings());
    }

    /** Only the icons this site uses travel with the page. */
    public static function icons(array $c)
    {
        $names = ['back', 'bag', 'chat', 'close', 'clock', 'down', 'form', 'forward', 'near', 'pin', 'search', 'shop', $c['design']['icon']];
        foreach ($c['branches'] as $b) {
            foreach (['main', 'more', 'maps', 'order'] as $list) {
                foreach ($b[$list] as $item) {
                    $names[] = isset($item['icon']) ? $item['icon'] : '';
                }
            }
            $names = array_merge($names, array_column($b['notes'], 'icon'));
        }
        return array_values(array_unique(array_filter(array_merge($names, array_column($c['social'], 'icon')))));
    }

    /**
     * The panel's frame. The branches' details are inside as real text, for
     * whoever reads the page without running scripts; hub.js draws over them.
     * The root is an element of our own: WordPress removes unknown elements from
     * what authors write, so nothing in a post can pass for the panel.
     */
    public static function frame(array $c, array $forms, array $s)
    {
        echo '<rpch-hub id="rpch-root" class="rpch" dir="' . esc_attr($c['dir']) . '" lang="' . esc_attr($c['lang']) . '"><div class="rpch-fabwrap"></div>';
        echo '<div class="rpch-layer" hidden><div class="rpch-scrim" data-scrim></div>';
        echo '<div class="rpch-panel" role="dialog" aria-modal="true" aria-labelledby="rpch-title"><p class="rpch-say" role="status"></p><div class="rpch-grab" aria-hidden="true"></div><div class="rpch-top"></div><div class="rpch-body"><div class="rpch-view">';
        echo wp_kses_post(RPCH_Block::cards($s, array_slice(RPCH_Data::visible($s), 0, self::TEXT_BRANCHES), 'branches'));
        echo '</div>';
        foreach ($forms as $key => $html) {
            echo '<div class="rpch-formslot" data-rpch-form="' . esc_attr($key) . '" hidden>';
            echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the form plugin's own markup, exactly as its shortcode returns it on any page.
            echo '</div>';
        }
        echo '</div><div class="rpch-nav"></div></div></div></rpch-hub>';
    }
}
