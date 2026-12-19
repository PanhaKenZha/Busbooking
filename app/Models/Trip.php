<?php

namespace App\Models;

use App\VehicleType;
use Carbon\CarbonImmutable;
use Database\Factories\TripFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * A daily scheduled departure on one route with one vehicle type.
 */
#[Fillable(['code', 'origin', 'destination', 'departs_at', 'duration_minutes', 'vehicle', 'fare', 'pickup', 'dropoff'])]
class Trip extends Model
{
    /** @use HasFactory<TripFactory> */
    use HasFactory;

    /**
     * Time-of-day groups used by the search filters, keyed by the hour each
     * one starts.
     *
     * @var array<string, array{0: string, 1: int}>
     */
    public const PERIODS = [
        'morning' => ['ព្រឹក', 5],
        'afternoon' => ['រសៀល', 12],
        'evening' => ['ល្ងាច', 17],
        'night' => ['យប់', 20],
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'vehicle' => VehicleType::class,
            'fare' => 'integer',
            'duration_minutes' => 'integer',
        ];
    }

    /**
     * Store departure times in one format so they sort as text.
     */
    protected function departsAt(): Attribute
    {
        return Attribute::make(set: fn (string $value): string => Carbon::parse($value)->format('H:i:s'));
    }

    public function time(): string
    {
        return substr($this->departs_at, 0, 5);
    }

    public function departureOn(string $day): CarbonImmutable
    {
        return CarbonImmutable::parse($day.' '.$this->departs_at);
    }

    public function arrivalOn(string $day): CarbonImmutable
    {
        return $this->departureOn($day)->addMinutes($this->duration_minutes);
    }

    public function hasDepartedOn(string $day): bool
    {
        return now()->gte($this->departureOn($day));
    }

    /**
     * Number of nights between departure and arrival, for the "+1" badge.
     */
    public function daysLaterOn(string $day): int
    {
        return (int) $this->departureOn($day)->startOfDay()->diffInDays($this->arrivalOn($day)->startOfDay());
    }

    public function durationLabel(): string
    {
        $hours = intdiv($this->duration_minutes, 60);
        $minutes = $this->duration_minutes % 60;

        return trim(($hours ? __(':hoursម៉ោង', ['hours' => $hours]).' ' : '').($minutes ? __(':minutesនាទី', ['minutes' => $minutes]) : ''));
    }

    public function period(): string
    {
        $hour = (int) substr($this->departs_at, 0, 2);

        return match (true) {
            $hour < self::PERIODS['morning'][1] || $hour >= self::PERIODS['night'][1] => 'night',
            $hour >= self::PERIODS['evening'][1] => 'evening',
            $hour >= self::PERIODS['afternoon'][1] => 'afternoon',
            default => 'morning',
        };
    }

    /**
     * Approximate fare in US dollars, the currency most travellers compare in.
     */
    public function dollars(): float
    {
        return round($this->fare / config('nhatrip.riel_per_dollar'), 1);
    }
}
