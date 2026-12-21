<?php

namespace Database\Factories;

use App\DiscountType;
use App\Models\Coupon;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Coupon>
 */
class CouponFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => strtoupper(fake()->unique()->bothify('NHA-??##??')),
            'description' => 'Khmer New Year offer',
            'type' => DiscountType::Percent,
            'value' => 10,
            'minimum_fare' => 0,
            'max_uses' => null,
            'starts_on' => null,
            'ends_on' => null,
            'active' => true,
        ];
    }

    public function amount(int $riel): static
    {
        return $this->state(['type' => DiscountType::Amount, 'value' => $riel]);
    }

    public function expired(): static
    {
        return $this->state(['ends_on' => now()->subDay()->toDateString()]);
    }

    public function usedUp(): static
    {
        return $this->state(['max_uses' => 1, 'used' => 1]);
    }
}
