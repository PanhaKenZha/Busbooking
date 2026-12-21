<?php

namespace Tests\Feature;

use App\Models\Trip;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LanguageTest extends TestCase
{
    use RefreshDatabase;

    private const TOMORROW = '2026-12-20';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-19 10:00:00');
        $this->actingAs(User::factory()->create());
    }

    public function test_the_page_is_in_khmer_by_default(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->get('/?day='.self::TOMORROW)
            ->assertOk()
            ->assertSee('<html lang="km">', false)
            ->assertSee('ភ្នំពេញ · ស្ថានីយផ្សារធំថ្មី')
            ->assertSee('/flags/km.svg', false)
            ->assertSee('/flags/en.svg', false)
            ->assertSeeText('ជ្រើសរើសកៅអី');
    }

    public function test_travellers_can_read_the_page_in_english_and_it_is_remembered(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->get('/?lang=en&day='.self::TOMORROW)
            ->assertOk()
            ->assertSee('<html lang="en">', false)
            ->assertSee('Phnom Penh · Central Market Terminal')
            ->assertSeeText('15/15 seats left')
            ->assertSeeText('Choose seat')
            ->assertSee('data-route="Phnom Penh → Siem Reap"', false)
            ->assertSee('Payment partners')
            ->assertSee('aria-label="Previous vehicle"', false);

        $this->get('/?day='.self::TOMORROW)->assertSee('<html lang="en">', false);
        $this->get('/?lang=km')->assertSee('<html lang="km">', false);
    }

    public function test_the_footer_shows_each_payment_partner_logo_and_the_theme_switch(): void
    {
        $response = $this->get('/?lang=en')->assertOk()
            ->assertSee('aria-label="Switch light or dark mode"', false);

        foreach (config('nhatrip.payment_partners') as [$name, $kind, $logo]) {
            $this->assertFileExists(public_path('partners/'.$logo));
            $response->assertSee('src="/partners/'.$logo.'"', false);
        }
    }

    public function test_an_unknown_language_falls_back_to_khmer(): void
    {
        $this->get('/?lang=fr')->assertOk()->assertSee('<html lang="km">', false);
    }

    public function test_an_english_booking_issues_an_english_ticket(): void
    {
        Trip::factory()->create(['code' => 'PNH-REP-2030S', 'departs_at' => '20:30']);

        $this->get('/?lang=en');
        $this->post('/book/PNH-REP-2030S', ['day' => self::TOMORROW, 'passenger' => 'Guest', 'gender' => 'male', 'phone' => '012 345 678', 'email' => 'guest@example.com', 'payment' => 'card', 'seats' => [17]])
            ->assertSessionHas('ticket');

        $this->get('/')
            ->assertSee('Berth 1U confirmed')
            ->assertSee('Guest · Male · 012 345 678')
            ->assertSee('Paid with Visa / Mastercard card')
            ->assertSee('Old Market Terminal');
    }

    public function test_routes_abroad_are_marked_as_border_crossings(): void
    {
        Trip::factory()->create(['code' => 'PNH-PKZ-1900S', 'destination' => 'ប៉ាក់សេ', 'departs_at' => '19:00', 'duration_minutes' => 720]);

        $this->get('/?'.http_build_query(['to' => 'ប៉ាក់សេ', 'day' => self::TOMORROW]))->assertSee('ឆ្លងព្រំដែន · ឡាវ');
        $this->get('/?'.http_build_query(['to' => 'ប៉ាក់សេ', 'day' => self::TOMORROW, 'lang' => 'en']))->assertSee('Crosses the border · Laos');
    }

    public function test_the_network_reaches_laos_and_vietnam_but_not_thailand(): void
    {
        $this->assertEqualsCanonicalizing(['ឡាវ', 'វៀតណាម'], array_values(array_unique(config('nhatrip.abroad'))));
        $this->assertArrayNotHasKey('បាងកក', config('nhatrip.cities'));
    }
}
