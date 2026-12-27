<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Forms come from the form plugin the site already uses. One small adapter per
 * plugin: is it here, which forms it has, does this one still exist, its HTML.
 * A choice is stored as 'plugin:id' or 'shortcode'.
 */
final class RPCH_Forms
{
    const IDS = ['cf7', 'wpforms', 'gravity', 'fluent', 'forminator', 'ninja', 'elementor'];

    public static function name($id)
    {
        $names = ['cf7' => 'Contact Form 7', 'wpforms' => 'WPForms', 'gravity' => 'Gravity Forms', 'fluent' => 'Fluent Forms', 'forminator' => 'Forminator', 'ninja' => 'Ninja Forms', 'elementor' => 'Elementor'];
        return isset($names[$id]) ? $names[$id] : '';
    }

    public static function active($id)
    {
        switch ($id) {
            case 'cf7':
                return class_exists('WPCF7_ContactForm');
            case 'wpforms':
                return function_exists('wpforms') && post_type_exists('wpforms');
            case 'gravity':
                return class_exists('GFAPI');
            case 'fluent':
                return function_exists('fluentFormApi');
            case 'forminator':
                return class_exists('Forminator_API');
            case 'ninja':
                return function_exists('Ninja_Forms');
            case 'elementor':
                return did_action('elementor/loaded') && class_exists('\Elementor\Plugin');
        }
        return false;
    }

    /** What the owner can choose from: [plugin id => [name, forms => [[value, title]]]] */
    public static function available()
    {
        $out = [];
        foreach (self::IDS as $id) {
            if (self::active($id)) {
                $out[$id] = ['name' => self::name($id), 'forms' => self::listing($id)];
            }
        }
        return $out;
    }

    private static function listing($id)
    {
        $forms = [];
        try {
            if ($id === 'gravity') {
                foreach ((array) GFAPI::get_forms(true, false, 'title') as $f) {
                    $forms[$f['id']] = $f['title'];
                }
            } elseif ($id === 'fluent') {
                $found = fluentFormApi('forms')->forms(['status' => 'published', 'per_page' => 200, 'sort_column' => 'title', 'sort_by' => 'ASC']);
                foreach (isset($found['data']) ? $found['data'] : [] as $f) {
                    $f = (array) $f;
                    $forms[$f['id']] = $f['title'];
                }
            } elseif ($id === 'ninja') {
                foreach ((array) Ninja_Forms()->form()->get_forms() as $f) {
                    $forms[$f->get_id()] = $f->get_setting('title');
                }
            } else {
                foreach (get_posts(self::query($id) + ['update_post_meta_cache' => false, 'update_post_term_cache' => false, 'posts_per_page' => 200, 'orderby' => 'title', 'order' => 'ASC', 'suppress_filters' => false]) as $p) {
                    $forms[$p->ID] = $p->post_title;
                }
            }
        } catch (Throwable $e) {
            $forms = [];
        }
        $out = [];
        foreach ($forms as $n => $title) {
            /* translators: %d: form number */
            $out[] = [$id . ':' . (int) $n, trim((string) $title) !== '' ? wp_strip_all_tags((string) $title) : sprintf(__('Form %d', 'contactplus-hub-by-rankplus'), $n)];
        }
        return $out;
    }

    private static function query($id)
    {
        if ($id === 'elementor') {
            // A saved section or container, not a header, popup or page.
            // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- the owner's own template list, admin and one id at a time.
            return ['post_type' => 'elementor_library', 'post_status' => 'publish', 'tax_query' => [['taxonomy' => 'elementor_library_type', 'field' => 'slug', 'terms' => ['section', 'container', 'page']]]];
        }
        $types = ['cf7' => 'wpcf7_contact_form', 'wpforms' => 'wpforms', 'forminator' => 'forminator_forms'];
        return ['post_type' => $types[$id], 'post_status' => 'publish'];
    }

    /** Which form a branch uses: its own, none, or the business default. */
    public static function choice(array $s, array $b)
    {
        return $b['form'] === 'none' ? '' : ($b['form'] !== '' ? $b['form'] : $s['business']['form']);
    }

    private static function shortcode(array $s, array $b)
    {
        return $b['form'] === 'shortcode' ? $b['shortcode'] : $s['business']['shortcode'];
    }

    /** The name of the place in the panel that holds this form. */
    public static function key($form, array $s, array $b)
    {
        return $form === 'shortcode' ? 'sc-' . substr(md5(self::shortcode($s, $b)), 0, 10) : str_replace(':', '-', $form);
    }

    public static function usable($form, array $s, array $b)
    {
        return self::problem($form, $s, $b) === '';
    }

    /** Why a chosen form cannot be shown: '' (it can), 'plugin', 'form' or 'shortcode'. */
    public static function problem($form, array $s, array $b)
    {
        if ($form === 'shortcode') {
            return preg_match('/^\[\s*([^\s\]\/]+)/', self::shortcode($s, $b), $m) && shortcode_exists($m[1]) && strpos($m[1], 'contact_hub') !== 0 ? '' : 'shortcode';
        }
        list($id, $n) = array_pad(explode(':', $form), 2, 0);
        $n = (int) $n;
        if (!self::active($id)) {
            return 'plugin';
        }
        static $seen = [];
        if (!isset($seen[$form])) {
            $seen[$form] = self::exists($id, $n);
        }
        return $seen[$form] ? '' : 'form';
    }

    private static function exists($id, $n)
    {
        try {
            switch ($id) {
                case 'gravity':
                    $f = GFAPI::get_form($n);
                    return $f && !empty($f['is_active']) && empty($f['is_trash']);
                case 'fluent':
                    $f = fluentFormApi('forms')->find($n);
                    return $f && $f->status === 'published';
                case 'ninja':
                    return (string) Ninja_Forms()->form($n)->get()->get_setting('title') !== '';
            }
            $p = get_post($n);
            $q = self::query($id);
            return $p && $p->post_type === $q['post_type'] && $p->post_status === 'publish';
        } catch (Throwable $e) {
            return false;
        }
    }

    /** Every form visitors can reach, once: [key => html]. */
    public static function render_all(array $s)
    {
        $out = [];
        foreach (RPCH_Data::visible($s) as $b) {
            $form = self::choice($s, $b);
            if ($form === '' || !self::usable($form, $s, $b)) {
                continue;
            }
            $key = self::key($form, $s, $b);
            if (!isset($out[$key])) {
                $out[$key] = self::render($form, self::shortcode($s, $b));
            }
        }
        return array_filter($out, function ($html) {
            return trim($html) !== '';
        });
    }

    private static function render($form, $shortcode)
    {
        list($id, $n) = array_pad(explode(':', $form), 2, 0);
        $n = (int) $n;
        $codes = [
            'cf7' => '[contact-form-7 id="' . $n . '"]',
            'wpforms' => '[wpforms id="' . $n . '" title="false"]',
            'gravity' => '[gravityform id="' . $n . '" title="false" description="false" ajax="true"]',
            'fluent' => '[fluentform id="' . $n . '"]',
            'forminator' => '[forminator_form id="' . $n . '"]',
            'ninja' => '[ninja_form id="' . $n . '"]',
            'shortcode' => $shortcode,
        ];
        ob_start();
        try {
            $html = $id === 'elementor'
                ? \Elementor\Plugin::$instance->frontend->get_builder_content_for_display($n, true)
                : do_shortcode($codes[$id]);
        } catch (Throwable $e) {
            $html = '';
        }
        // Some plugins print instead of returning.
        return ob_get_clean() . $html;
    }

    /** Broken choices, for the owner: [[branch id ('' for the default form), its name, problem]] */
    public static function broken(array $s)
    {
        $out = [];
        $biz = RPCH_Data::blank_branch('');
        if ($s['business']['form'] !== '' && ($p = self::problem($s['business']['form'], $s, $biz)) !== '') {
            $out[] = ['id' => '', 'branch' => '', 'why' => $p];
        }
        foreach ($s['branches'] as $b) {
            if ($b['form'] !== '' && $b['form'] !== 'none' && ($p = self::problem($b['form'], $s, $b)) !== '') {
                $out[] = ['id' => $b['id'], 'branch' => $b['name'] !== '' ? $b['name'] : ($b['city'] !== '' ? $b['city'] : RPCH_Config::name($s)), 'why' => $p];
            }
        }
        return $out;
    }
}
