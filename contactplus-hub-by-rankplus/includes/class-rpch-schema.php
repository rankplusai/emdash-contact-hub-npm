<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Structured data for the branches. With Rank+ the branches join its graph;
 * without it, or when another SEO plugin owns the page's structured data, the
 * hub prints its own small script. Never both: the graph filter itself says
 * whether Rank+'s graph really ran.
 */
final class RPCH_Schema
{
    /** @var RPCH_Frontend */
    private $front;
    private $graph_ran = false;

    public function __construct(RPCH_Frontend $front)
    {
        $this->front = $front;
    }

    public function run()
    {
        add_filter('rankplus_jsonld_graph', [$this, 'join'], 30);
        add_action('wp_footer', [$this, 'print_own'], 99);
    }

    /** The branches this page is about: all on the home page and with the block, one on its own page. */
    private function here()
    {
        $s = $this->front->settings();
        if (!RPCH_Data::ready($s) || is_404() || is_search() || is_feed() || is_embed()) {
            return [];
        }
        $list = RPCH_Data::visible($s);
        if (is_front_page()) {
            return $list;
        }
        $id = is_singular() ? get_queried_object_id() : 0;
        if (!$id || post_password_required($id)) {
            return [];
        }
        $own = array_values(array_filter($list, function ($b) use ($id) {
            return $b['page'] === $id;
        }));
        return $own ?: ($s['open']['block'] && RPCH_Block::in_content(get_post($id)) ? $list : []);
    }

    /** rankplus_jsonld_graph */
    public function join($graph)
    {
        $this->graph_ran = true;
        if (!is_array($graph)) {
            return $graph;
        }
        $s = $this->front->settings();
        if (!RPCH_Data::ready($s)) {
            return $graph;
        }
        $org = '';
        foreach ($graph as $i => $node) {
            $id = is_array($node) && isset($node['@id']) ? $node['@id'] : '';
            if ($id === home_url('/') . '#organization') {
                $org = $id;
                // Rank+ adds these itself from its own details; fill in only what is missing.
                $graph[$i] = $node + self::business($s);
            } elseif ($id === home_url('/') . '#person') {
                $graph[$i] = $node + array_intersect_key(self::business($s), ['sameAs' => 1]);
            }
        }
        foreach ($this->here() as $b) {
            $node = self::branch($s, $b, $org);
            if ($node) {
                $graph[] = $node;
            }
        }
        return $graph;
    }

    public function print_own()
    {
        $list = $this->graph_ran ? [] : $this->here();
        if (!$list) {
            return;
        }
        $s = $this->front->settings();
        $org = home_url('/') . '#organization';
        $nodes = array_values(array_filter(array_map(function ($b) use ($s, $org) {
            return self::branch($s, $b, $org);
        }, $list)));
        if (!$nodes) {
            return;
        }
        array_unshift($nodes, ['@type' => 'Organization', '@id' => $org, 'name' => RPCH_Config::name($s), 'url' => home_url('/')] + self::business($s));
        echo '<script type="application/ld+json" class="rpch-schema">' . wp_json_encode(['@context' => 'https://schema.org', '@graph' => $nodes], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "</script>\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON with < > & encoded.
    }

    /** Official profiles as addresses; the owner's free link is not a profile. */
    public static function profiles(array $s)
    {
        $out = [];
        foreach (RPCH_Channels::ids('social') as $id) {
            $c = RPCH_Channels::get($id);
            $r = RPCH_Channels::resolve($id, isset($s['business']['social'][$id]) ? $s['business']['social'][$id] : '');
            if ($r['ok'] && empty($c['custom'])) {
                $out[] = $r['url'];
            }
        }
        // Rank+ splits its list of profiles at commas, so an address carries them encoded.
        return array_values(array_unique(str_replace(',', '%2C', array_merge($out, $s['business']['profiles']))));
    }

    /** What is true of the business as a whole, taken from its main branch. */
    private static function business(array $s)
    {
        $b = $s['branches'][RPCH_Data::main_index($s)];
        $logo = $s['business']['logo'] ? wp_get_attachment_image_url($s['business']['logo'], 'full') : '';
        return array_filter([
            'logo' => $logo ?: null,
            'telephone' => self::phone($s, $b),
            'email' => self::email($b),
            'address' => self::address($s, $b),
            'sameAs' => self::profiles($s) ?: null,
        ]);
    }

    private static function phone(array $s, array $b)
    {
        $r = RPCH_Channels::resolve('phone', isset($b['phones'][0]) ? $b['phones'][0]['number'] : '', ['country' => $b['country'] !== '' ? $b['country'] : $s['business']['country']]);
        return $r['ok'] ? $r['show'] : null;
    }

    private static function email(array $b)
    {
        $r = RPCH_Channels::resolve('email', $b['email']);
        return $r['ok'] ? $r['show'] : null;
    }

    private static function address(array $s, array $b)
    {
        $a = array_filter(['streetAddress' => $b['street'], 'addressLocality' => $b['city'], 'addressRegion' => $b['region'], 'postalCode' => $b['postal']], 'strlen');
        if ($b['street'] === '' && $b['city'] === '') {
            return null;
        }
        $country = $b['country'] !== '' ? $b['country'] : $s['business']['country'];
        return ['@type' => 'PostalAddress'] + $a + ($country !== '' ? ['addressCountry' => $country] : []);
    }

    /** @return array|null null for a branch with no address: that is no place a visitor can go to */
    public static function branch(array $s, array $b, $org)
    {
        $address = self::address($s, $b);
        if (!$address) {
            return null;
        }
        $name = RPCH_Config::name($s);
        $page = $b['page'] && get_post_status($b['page']) === 'publish' ? get_permalink($b['page']) : home_url('/');
        $node = [
            '@type' => $b['type'],
            '@id' => home_url('/') . '#location-' . $b['id'],
            'name' => $b['name'] === '' || $b['name'] === $name ? $name : $name . ' ' . $b['name'],
            'url' => $page,
            'address' => $address,
        ];
        if ($org !== '') {
            $node['parentOrganization'] = ['@id' => $org];
        }
        if ($b['lat'] !== '') {
            $node['geo'] = ['@type' => 'GeoCoordinates', 'latitude' => (float) $b['lat'], 'longitude' => (float) $b['lng']];
        }
        $logo = $s['business']['logo'] ? wp_get_attachment_image_url($s['business']['logo'], 'full') : '';
        $node += array_filter(['telephone' => self::phone($s, $b), 'email' => self::email($b), 'image' => $logo ?: null]);
        $hours = RPCH_Hours::any($b['hours']) ? RPCH_Hours::schema($b['hours'], $b['special'], $b['tz']) : [];
        if ($hours) {
            $node['openingHoursSpecification'] = $hours;
        }
        $actions = [];
        foreach ($b['order'] as $o) {
            $r = RPCH_Channels::resolve($o['ch'], $o['url']);
            if (!$r['ok']) {
                continue;
            }
            $booking = !empty(RPCH_Channels::get($o['ch'])['booking']);
            if ($booking && in_array($b['type'], RPCH_Data::FOOD, true) && empty($node['acceptsReservations'])) {
                $node['acceptsReservations'] = $r['url'];
            } elseif (empty(RPCH_Channels::get($o['ch'])['custom'])) {
                // The owner's own link may lead anywhere, so it makes no claim here.
                $actions[] = ['@type' => $booking ? 'ReserveAction' : 'OrderAction', 'target' => $r['url']];
            }
        }
        if ($actions) {
            $node['potentialAction'] = $actions;
        }
        return $node;
    }
}
