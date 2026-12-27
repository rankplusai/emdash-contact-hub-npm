<?php

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Opening hours on the server: cleaning, plain text and schema.org. Whether a
 * branch is open right now is worked out in the browser (assets/js/core.js),
 * because pages are cached.
 */
final class RPCH_Hours
{
    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    /** '7', '730', '7:30' or '07:30' as HH:MM; '' when it is no time. 24:00 ends a day. */
    public static function time($v)
    {
        if (!is_scalar($v) || !preg_match('/^\s*(\d{1,2})[:.\s]?(\d{2})?\s*$/', (string) $v, $m)) {
            return '';
        }
        $h = (int) $m[1];
        $n = isset($m[2]) ? (int) $m[2] : 0;
        return $h > 24 || $n > 59 || ($h === 24 && $n) ? '' : sprintf('%02d:%02d', $h, $n);
    }

    /** @return array up to six [from, to] pairs, in order */
    public static function ranges($in)
    {
        $out = [];
        foreach (is_array($in) ? $in : [] as $r) {
            if (!is_array($r) || !isset($r[0], $r[1])) {
                continue;
            }
            $a = self::time($r[0]);
            $b = self::time($r[1]);
            if ($a === '' || $b === '') {
                continue;
            }
            $a = $a === '24:00' ? '00:00' : $a;
            // Same time twice is a whole day.
            if ($a === $b || ($a === '00:00' && $b === '00:00')) {
                $a = '00:00';
                $b = '24:00';
            }
            $out[] = [$a, $b === '00:00' ? '24:00' : $b];
            if (count($out) === 6) {
                break;
            }
        }
        sort($out);
        return $out;
    }

    public static function any(array $hours)
    {
        return (bool) array_filter($hours);
    }

    /** A clock time the way the site writes times. */
    public static function clock($hhmm, $h12)
    {
        $hhmm = $hhmm === '24:00' ? '00:00' : $hhmm;
        if (!$h12) {
            return $hhmm;
        }
        $h = (int) substr($hhmm, 0, 2);
        return ($h % 12 ?: 12) . ':' . substr($hhmm, 3) . ' ' . ($h < 12 ? 'AM' : 'PM');
    }

    /** '07:00–13:00, 16:00–21:00', 'Open 24 hours' or 'Closed' */
    public static function text(array $ranges, $h12)
    {
        if (!$ranges) {
            return __('Closed', 'contactplus-hub-by-rankplus');
        }
        return implode(', ', array_map(function ($r) use ($h12) {
            return $r[0] === '00:00' && $r[1] === '24:00'
                ? __('Open 24 hours', 'contactplus-hub-by-rankplus')
                : self::clock($r[0], $h12) . '–' . self::clock($r[1], $h12);
        }, $ranges));
    }

    /** Special dates that are not over yet on $day ('now', or 'yesterday'), soonest first. */
    public static function upcoming(array $special, $tz, $day = 'now')
    {
        $today = self::today($tz, $day);
        $list = array_values(array_filter($special, function ($s) use ($today) {
            return ($s['to'] !== '' ? $s['to'] : $s['date']) >= $today;
        }));
        usort($list, function ($a, $b) {
            return strcmp($a['date'], $b['date']);
        });
        return $list;
    }

    public static function today($tz, $day = 'now')
    {
        try {
            return (new DateTime($day, new DateTimeZone($tz)))->format('Y-m-d');
        } catch (Exception $e) {
            return gmdate('Y-m-d', (int) strtotime($day));
        }
    }

    /**
     * openingHoursSpecification: equal days share an entry, a range past
     * midnight is one entry, 24 hours is 00:00 to 23:59, a closed special
     * date opens and closes at 00:00 (Google's documented forms).
     */
    public static function schema(array $hours, array $special, $tz)
    {
        $by = [];
        foreach ($hours as $dow => $ranges) {
            foreach ($ranges as $r) {
                $by[$r[0] . '-' . $r[1]][] = self::DAYS[$dow];
            }
        }
        $out = [];
        foreach ($by as $key => $days) {
            list($a, $b) = explode('-', $key);
            $out[] = ['@type' => 'OpeningHoursSpecification', 'dayOfWeek' => $days, 'opens' => $a, 'closes' => $b === '24:00' ? '23:59' : $b];
        }
        foreach (self::upcoming($special, $tz) as $s) {
            $on = ['validFrom' => $s['date'], 'validThrough' => $s['to'] !== '' ? $s['to'] : $s['date']];
            foreach ($s['ranges'] ?: [['00:00', '00:00']] as $r) {
                $out[] = ['@type' => 'OpeningHoursSpecification', 'opens' => $r[0], 'closes' => $r[1] === '24:00' ? '23:59' : $r[1]] + $on;
            }
        }
        return $out;
    }
}
