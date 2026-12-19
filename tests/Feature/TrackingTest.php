<?php

namespace Tests\Feature;

use App\Models\Trip;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class TrackingTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_vehicles_between_departure_and_arrival_are_on_the_map(): void
    {
        $this->travelTo(Carbon::parse('2026-12-19 10:00'));
        Trip::factory()->bus()->create(['code' => 'MORNING', 'departs_at' => '07:00', 'duration_minutes' => 360]);
        Trip::factory()->create(['code' => 'OVERNIGHT', 'departs_at' => '23:00', 'duration_minutes' => 720]);
        Trip::factory()->create(['code' => 'ARRIVED', 'departs_at' => '22:00', 'duration_minutes' => 720]);
        Trip::factory()->van()->create(['code' => 'LATER', 'departs_at' => '12:00']);

        $response = $this->getJson('/live')->assertOk();

        $this->assertSame(['MORNING', 'OVERNIGHT'], $response->json('vehicles.*.code'));
        $this->assertEqualsWithDelta(.5, $response->json('vehicles.0.progress'), .001);
        $this->assertSame(180, $response->json('vehicles.0.minutesLeft'));
        $this->assertSame('13:00', $response->json('vehicles.0.arrives'));
        $this->assertEqualsWithDelta(11 / 12, $response->json('vehicles.1.progress'), .001);
        $this->assertSame('11:00', $response->json('vehicles.1.arrives'));
    }

    public function test_the_map_knows_where_every_city_is(): void
    {
        $cities = $this->getJson('/live')->assertOk()->json('cities');

        $this->assertCount(count(config('nhatrip.cities')), $cities);
        $this->assertSame(['key' => 'ភ្នំពេញ', 'name' => 'ភ្នំពេញ', 'other' => 'Phnom Penh', 'at' => [11.5696, 104.921]], $cities[0]);
        $this->assertSame('Phnom Penh', $this->getJson('/live?lang=en')->json('cities.0.name'));
    }
}
