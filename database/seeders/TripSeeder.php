<?php

namespace Database\Seeders;

use App\Models\Trip;
use App\VehicleType;
use Generator;
use Illuminate\Database\Seeder;

/**
 * Builds the daily timetable for every route in config/nhatrip.php:
 * frequent minivans on short hops, day buses on most routes and night
 * sleepers on the long ones. Departures on routes no longer in the
 * network are removed.
 */
class TripSeeder extends Seeder
{
    /**
     * Riel per minute of travel for a minivan seat; buses are cheaper and
     * sleeper berths dearer.
     */
    private const RIEL_PER_MINUTE = 140;

    private const BORDER_SURCHARGE = 40000;

    private const MINIMUM_FARE = 12000;

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $cities = config('nhatrip.cities');
        $abroad = config('nhatrip.abroad');
        $codes = [];

        foreach (config('nhatrip.routes') as [$from, $to, $minutes]) {
            foreach ([[$from, $to], [$to, $from]] as [$origin, $destination]) {
                $crossesBorder = isset($abroad[$origin]) || isset($abroad[$destination]);

                foreach ($this->timetable($minutes) as $vehicle => $times) {
                    foreach ($times as $time) {
                        $code = $cities[$origin][1].'-'.$cities[$destination][1].'-'.str_replace(':', '', $time).strtoupper($vehicle->value[0]);
                        $codes[] = $code;
                        Trip::updateOrCreate(['code' => $code], [
                            'origin' => $origin,
                            'destination' => $destination,
                            'departs_at' => $time,
                            'duration_minutes' => $minutes,
                            'vehicle' => $vehicle,
                            'fare' => $this->fare($minutes, $vehicle, $crossesBorder),
                            'pickup' => $cities[$origin][2],
                            'dropoff' => $cities[$destination][2],
                        ]);
                    }
                }
            }
        }

        Trip::query()->whereNotIn('code', $codes)->delete();
    }

    /**
     * Departure times for each vehicle type that suits a journey this long.
     *
     * @return Generator<VehicleType, list<string>>
     */
    private function timetable(int $minutes): Generator
    {
        if ($minutes <= 450) {
            yield VehicleType::Van => $minutes <= 240
                ? ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00']
                : ['07:00', '10:00', '13:00'];
        }
        if ($minutes >= 120 && $minutes <= 600) {
            yield VehicleType::Bus => $minutes <= 360
                ? ['07:30', '09:30', '12:30', '15:30']
                : ['07:15', '11:15'];
        }
        if ($minutes >= 300) {
            yield VehicleType::Sleeper => $minutes >= 540
                ? ['19:00', '20:30', '22:30']
                : ['20:30', '22:30'];
        }
    }

    private function fare(int $minutes, VehicleType $vehicle, bool $crossesBorder): int
    {
        $factor = match ($vehicle) {
            VehicleType::Sleeper => 1.2,
            VehicleType::Bus => .85,
            VehicleType::Van => 1,
        };
        $fare = $minutes * self::RIEL_PER_MINUTE * $factor + ($crossesBorder ? self::BORDER_SURCHARGE : 0);

        return (int) max(self::MINIMUM_FARE, round($fare / 1000) * 1000);
    }
}
