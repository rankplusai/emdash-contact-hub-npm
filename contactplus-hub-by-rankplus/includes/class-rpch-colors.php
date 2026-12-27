<?php

if (!defined('ABSPATH')) {
    exit;
}

/** Colours that stay readable, whatever colour the owner picks. */
final class RPCH_Colors
{
    private static function rgb($hex)
    {
        return array_map('hexdec', str_split(ltrim($hex, '#'), 2));
    }

    public static function mix($a, $b, $t)
    {
        $x = self::rgb($a);
        $y = self::rgb($b);
        $out = '#';
        foreach ($x as $i => $v) {
            $out .= sprintf('%02x', (int) round($v + ($y[$i] - $v) * $t));
        }
        return $out;
    }

    private static function lum($hex)
    {
        $v = array_map(function ($n) {
            $n /= 255;
            return $n <= 0.03928 ? $n / 12.92 : pow(($n + 0.055) / 1.055, 2.4);
        }, self::rgb($hex));
        return 0.2126 * $v[0] + 0.7152 * $v[1] + 0.0722 * $v[2];
    }

    public static function contrast($a, $b)
    {
        $x = self::lum($a);
        $y = self::lum($b);
        return (max($x, $y) + 0.05) / (min($x, $y) + 0.05);
    }

    public static function on($bg)
    {
        foreach (['#ffffff', '#14181f'] as $text) {
            if (self::contrast($text, $bg) >= 4.5) {
                return $text;
            }
        }
        return '#000000';
    }

    /** Move a colour toward black or white until it reads on the surface. */
    public static function readable($color, $surface, $ratio)
    {
        $toward = self::lum($surface) > 0.4 ? '#000000' : '#ffffff';
        for ($t = 0; $t <= 1; $t += 0.04) {
            $c = self::mix($color, $toward, $t);
            if (self::contrast($c, $surface) >= $ratio) {
                return $c;
            }
        }
        return $toward;
    }

    /** The custom properties hub.css reads, for one theme. */
    public static function tokens($color, $dark)
    {
        $surface = $dark ? '#17191e' : '#ffffff';
        $c = self::readable($color, $surface, $dark ? 3 : 1.25);
        $soft = self::mix($surface, $c, $dark ? 0.22 : 0.09);
        // The same text also sits on a tint of the button colour. Toward the text
        // colour looks better; where that costs too much contrast, away from it.
        $on = self::on($c);
        $tint = self::mix($c, $on, 0.2);
        if (self::contrast($on, $tint) < 4.5) {
            $tint = self::mix($c, $on === '#ffffff' ? '#000000' : '#ffffff', 0.18);
        }
        return [
            '--c' => $c,
            '--on' => $on,
            '--c-ink' => self::readable($color, $soft, 4.6),
            '--c-soft' => $soft,
            '--c-line' => self::mix($surface, $c, $dark ? 0.45 : 0.24),
            '--on-soft' => $tint,
        ];
    }

    public static function css($color)
    {
        $rule = function ($dark) use ($color) {
            $s = '';
            foreach (self::tokens($color, $dark) as $k => $v) {
                $s .= $k . ':' . $v . ';';
            }
            return $s;
        };
        return '.rpch{' . $rule(false) . '}.rpch.is-dark{' . $rule(true) . '}';
    }
}
