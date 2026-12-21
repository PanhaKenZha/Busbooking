<?php

namespace Tests\Feature;

use App\Models\Trip;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PanelManagementTest extends TestCase
{
    use RefreshDatabase;

    private function loginStaff(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
    }

    public function test_panel_login_and_permissions(): void
    {
        $this->get('/panel')->assertRedirect('/panel/login');
        $this->get('/panel/login')->assertOk()->assertSee('/panel/login');
        $this->actingAs(User::factory()->create())->post('/panel/branding')->assertForbidden();
        $this->actingAs(User::factory()->create())->get('/panel/routes')->assertForbidden();
        $this->loginStaff();
        foreach (['', '/locations', '/countries', '/routes', '/payments', '/branding'] as $path) {
            $this->get('/panel'.$path)->assertOk()->assertSee('/panel/locations');
        }
    }

    public function test_panel_switches_to_english_and_offers_dark_mode(): void
    {
        $this->get('/panel/login?lang=en')->assertOk()->assertSee('Sign in to the panel')->assertSee('hreflang="km"', false);
        $this->loginStaff();
        $this->get('/panel')->assertOk()
            ->assertSee('<html lang="en">', false)
            ->assertSee('id="theme"', false)
            ->assertSee('nhatrip-theme', false)
            ->assertSee('All tickets')
            ->assertSee('Bookings, last 7 days')
            ->assertDontSee('សំបុត្រទាំងអស់');
        foreach (['/routes' => 'Trips and fares', '/coupons' => 'Discount coupons', '/locations' => 'Locations and stations',
            '/countries' => 'Add country', '/payments' => 'Payment methods at checkout', '/branding' => 'Brand identity', '/account' => 'Change password'] as $path => $text) {
            $this->get('/panel'.$path)->assertOk()->assertSee($text);
        }
        $this->get('/panel?lang=km')->assertSee('<html lang="km">', false)->assertSee('សំបុត្រទាំងអស់');
    }

    public function test_places_flow_into_checkout_and_tracking(): void
    {
        $this->loginStaff();
        $this->post('/panel/countries', ['name' => 'សិង្ហបុរី', 'english' => 'Singapore'])->assertSessionHasNoErrors();
        $country = DB::table('countries')->where('english', 'Singapore')->value('id');
        $data = ['name' => 'សិង្ហបុរី', 'english' => 'Singapore', 'country_id' => $country, 'terminal' => 'ស្ថានីយ', 'terminal_en' => 'Terminal West', 'latitude' => 1.3, 'longitude' => 103.85, 'code' => 'SIN'];
        $this->post('/panel/locations', $data)->assertSessionHasNoErrors();
        $this->get('/?lang=en')->assertSee('Singapore');
        $this->get('/live')->assertJsonFragment(['at' => [1.3, 103.85]]);
        $this->delete('/panel/countries/'.$country)->assertSessionHasErrors();
        $id = DB::table('locations')->where('code', 'SIN')->value('id');
        $this->post('/panel/locations/'.$id, ['terminal_en' => 'East'] + $data)->assertSessionHasNoErrors();
        $this->assertDatabaseHas('locations', ['code' => 'SIN', 'terminal_en' => 'East']);
        $this->delete('/panel/locations/'.$id)->assertSessionHasNoErrors();
        $this->delete('/panel/countries/'.$country)->assertSessionHasNoErrors();
        $this->assertDatabaseMissing('countries', ['id' => $country]);
    }

    public function test_schedule_fare_changes_preserve_existing_sales_and_suspension_blocks_booking(): void
    {
        $this->loginStaff();
        $schedule = ['origin' => 'ភ្នំពេញ', 'destination' => 'សៀមរាប', 'vehicle' => 'van', 'departs_at' => '12:30', 'duration_minutes' => 320, 'fare' => 55000, 'on_sale' => 1];
        $this->post('/panel/routes', $schedule)->assertSessionHasNoErrors();
        $trip = Trip::sole();
        $this->get('/panel/routes?edit='.$trip->id)->assertOk();
        $this->get('/')->assertSee('data-fare="55000"', false);
        $booking = ['seat' => 1, 'passenger' => 'Test', 'email' => 'a@example.com', 'phone' => '012345678', 'payment' => 'cash', 'gender' => 'male', 'day' => today()->addDay()->toDateString()];
        $this->post('/book/'.$trip->code, $booking)->assertSessionHas('ticket');
        $this->post('/panel/routes/'.$trip->id, ['fare' => 60000] + $schedule)->assertSessionHasNoErrors();
        $this->assertDatabaseHas('bookings', ['fare' => 55000]);
        $this->assertDatabaseHas('trips', ['fare' => 60000]);
        $this->post('/book/'.$trip->code, ['quoted_fare' => 55000, 'seat' => 2] + $booking)->assertSessionHasErrors('quoted_fare');
        $this->post('/panel/routes/'.$trip->id, ['departs_at' => '12:31'] + $schedule)->assertSessionHasErrors();
        $this->post('/panel/routes/'.$trip->id, ['on_sale' => 0] + $schedule)->assertSessionHasNoErrors();
        $this->get('/')->assertDontSee($trip->code);
        $this->post('/book/'.$trip->code, ['seat' => 2] + $booking)->assertSessionHasErrors('service');
        $this->assertDatabaseCount('bookings', 1);
    }

    public function test_payment_selection_and_brand_settings_are_enforced(): void
    {
        $this->loginStaff();
        $trip = Trip::factory()->create();
        $this->post('/panel/payments', ['methods' => []])->assertSessionHasErrors('methods');
        $this->post('/panel/payments', ['methods' => ['cash']])->assertSessionHasNoErrors();
        $this->post('/book/'.$trip->code, ['payment' => 'aba', 'day' => today()->addDay()->toDateString()])->assertSessionHasErrors('payment');
        $this->post('/panel/branding', ['brand' => 'Test Express', 'color' => '#324987'])->assertSessionHasNoErrors();
        $this->get('/')->assertSee('Test Express')->assertSee('#324987')->assertDontSee('name="payment" value="aba"', false);
        $this->post('/panel/branding', ['brand' => 'test', 'color' => 'red;'])->assertSessionHasErrors('color');
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=');
        $branding = ['brand' => 'Express', 'color' => '#344590'];
        $this->post('/panel/branding', $branding + ['logo' => UploadedFile::fake()->createWithContent('logo.png', $png)])->assertSessionHasNoErrors();
        $this->get('/panel')->assertSee('data:image/png;base64,');
        $this->post('/panel/branding', $branding + ['logo' => UploadedFile::fake()->createWithContent('bad.svg', '<svg/>')])->assertSessionHasErrors('logo');
        $this->post('/panel/branding', $branding + ['reset_logo' => 1])->assertSessionHasNoErrors();
        $this->get('/panel')->assertSee('logo-mark.png');
    }
}
