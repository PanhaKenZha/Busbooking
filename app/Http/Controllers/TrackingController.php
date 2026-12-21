<?php

namespace App\Http\Controllers;

use App\Models\Trip;
use App\Place;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

/**
 * Every vehicle on the road right now, for the live map. Positions are
 * estimated from the timetable: how far through its journey time each
 * departure is. Overnight runs that left yesterday are included.
 */
class TrackingController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $now = now()->toImmutable();
        $days = [$now->subDay()->toDateString(), $now->toDateString()];

        $vehicles = Trip::query()->where('on_sale', true)->orderBy('departs_at')->get()
            ->flatMap(fn (Trip $trip): Collection => collect($days)
                ->filter(fn (string $day): bool => $trip->departureOn($day)->lte($now) && $trip->arrivalOn($day)->gt($now))
                ->map(fn (string $day): array => [
                    'code' => $trip->code,
                    'vehicle' => $trip->vehicle->value,
                    'label' => $trip->vehicle->label(),
                    'from' => $trip->origin,
                    'to' => $trip->destination,
                    'route' => Place::route($trip->origin, $trip->destination),
                    'departs' => $trip->time(),
                    'arrives' => $trip->arrivalOn($day)->format('H:i'),
                    'progress' => round($trip->departureOn($day)->diffInMinutes($now) / $trip->duration_minutes, 4),
                    'minutesLeft' => (int) ceil($now->diffInMinutes($trip->arrivalOn($day))),
                ]))
            ->values();

        return response()->json([
            'updated' => $now->format('H:i'),
            'cities' => collect(config('nhatrip.coordinates'))
                ->map(fn (array $point, string $city): array => ['key' => $city, 'name' => Place::name($city), 'other' => Place::otherName($city), 'at' => $point])
                ->values(),
            'vehicles' => $vehicles,
        ]);
    }
}
