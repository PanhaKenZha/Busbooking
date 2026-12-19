<?php

namespace App;

use Illuminate\Support\Facades\App;

/**
 * Names of the cities and terminals NhaTrip serves in the reader's
 * language. Cities are stored by their Khmer name.
 */
final class Place
{
    public static function name(string $city): string
    {
        return self::english() ? config("nhatrip.cities.$city.0", $city) : $city;
    }

    /**
     * The city in the other language, shown beside the name so both
     * Khmer and English readers recognise it.
     */
    public static function otherName(string $city): string
    {
        return self::english() ? $city : config("nhatrip.cities.$city.0", $city);
    }

    public static function terminal(string $city): string
    {
        return config('nhatrip.cities.'.$city.'.'.(self::english() ? 3 : 2), '');
    }

    /**
     * The country of a city across the border, or null for Cambodia.
     */
    public static function country(string $city): ?string
    {
        $country = config('nhatrip.abroad')[$city] ?? null;

        return $country === null ? null : __($country);
    }

    public static function route(string $from, ?string $to): string
    {
        return self::name($from).' → '.($to === null ? __('គ្រប់ទិសដៅ') : self::name($to));
    }

    private static function english(): bool
    {
        return App::getLocale() === 'en';
    }
}
