<?php

namespace App\Http\Middleware;

use App\PaymentMethod;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class LoadNetwork
{
    public function handle(Request $request, Closure $next): Response
    {
        $settings = DB::table('panel_settings')->find(1);
        $cities = $coordinates = $abroad = [];
        $rows = DB::table('locations as l')->join('countries as c', 'c.id', '=', 'l.country_id')
            ->orderBy('l.id')->get(['l.*', 'c.name as country', 'c.english as country_en']);
        foreach ($rows as $row) {
            $cities[$row->name] = [$row->english, $row->code, $row->terminal, $row->terminal_en];
            $coordinates[$row->name] = [(float) $row->latitude, (float) $row->longitude];
            if ($row->country !== 'កម្ពុជា') {
                $abroad[$row->name] = app()->getLocale() === 'en' ? $row->country_en : $row->country;
            }
        }
        $methods = json_decode($settings->methods, true, flags: JSON_THROW_ON_ERROR);
        $logos = collect($methods)->flatMap(fn (string $method): array => PaymentMethod::from($method)->logos());
        config([
            'nhatrip.cities' => $cities, 'nhatrip.coordinates' => $coordinates, 'nhatrip.abroad' => $abroad,
            'nhatrip.brand' => $settings->brand, 'nhatrip.color' => $settings->color,
            'nhatrip.logo' => $settings->logo ?? '/assets/nhatrip/logo-mark.png',
            'nhatrip.custom_logo' => $settings->logo !== null || $settings->brand !== 'NhaTrip',
            'nhatrip.methods' => $methods,
            'nhatrip.enabled_partners' => array_filter(config('nhatrip.payment_partners'), fn (array $partner): bool => $logos->contains($partner[2])),
        ]);

        return $next($request);
    }
}
