<?php

namespace Database\Factories;

use App\Models\Trip;
use App\VehicleType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Trip>
 */
class TripFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => strtoupper(fake()->unique()->bothify('???-???-####')),
            'origin' => 'ភ្នំពេញ',
            'destination' => 'សៀមរាប',
            'departs_at' => fake()->randomElement(['07:00', '09:30', '13:00', '20:30']),
            'duration_minutes' => 360,
            'vehicle' => VehicleType::Sleeper,
            'fare' => 48000,
            'pickup' => 'ស្ថានីយផ្សារធំថ្មី',
            'dropoff' => 'ស្ថានីយផ្សារចាស់',
        ];
    }

    public function van(): static
    {
        return $this->state(['vehicle' => VehicleType::Van, 'fare' => 50000]);
    }

    public function bus(): static
    {
        return $this->state(['vehicle' => VehicleType::Bus, 'fare' => 43000]);
    }

    /**
     * A trip that has already left today, so it can no longer be booked.
     */
    public function departedToday(): static
    {
        return $this->state(['departs_at' => '00:00']);
    }
}
