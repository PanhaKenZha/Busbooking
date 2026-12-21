<?php

namespace Tests\Feature;

use App\Models\Trip;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CustomerAccountTest extends TestCase
{
    use RefreshDatabase;

    private const TOMORROW = '2026-12-20';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-19 10:00:00');
    }

    /**
     * @return array<string, mixed>
     */
    private function booking(): array
    {
        return ['day' => self::TOMORROW, 'passenger' => 'Sok Dara', 'gender' => 'female', 'phone' => '012 345 678', 'email' => 'dara@example.com', 'payment' => 'cash'];
    }

    public function test_guests_must_sign_in_before_booking(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', $this->booking() + ['seat' => 1])->assertRedirect('/account/login');
        $this->assertDatabaseCount('bookings', 0);
        $this->get('/')->assertSee('href="'.route('account.login').'"', false)->assertSee('data-part="account"', false);
    }

    public function test_the_sign_in_and_sign_up_pages_render_for_guests_only(): void
    {
        $this->get('/account/login')->assertOk()
            ->assertSee('name="password"', false)
            ->assertSee('aria-current="page"', false)
            ->assertSee('class="auth-home"', false)
            ->assertDontSee('class="topbar"', false)
            ->assertDontSee('class="site-foot"', false);
        $this->get('/account/register')->assertOk()
            ->assertSee('name="password_confirmation"', false)
            ->assertSee('data-strength', false)
            ->assertSee('ខ្សោយ');
        $this->from('/account/login')->followingRedirects()
            ->post('/account/login', ['email' => 'nobody@example.com', 'password' => 'wrong-pass'])
            ->assertSee('aria-invalid="true"', false)
            ->assertSee('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។');

        $this->actingAs(User::factory()->create())->get('/account/login')->assertRedirect('/');
    }

    public function test_a_traveller_can_register_and_is_signed_in(): void
    {
        $this->post('/account/register', [
            'name' => 'Sok Dara', 'email' => 'dara@example.com', 'phone' => '012 345 678',
            'password' => 'secret-pass-1', 'password_confirmation' => 'secret-pass-1',
        ])->assertRedirect('/');

        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', ['email' => 'dara@example.com', 'phone' => '012 345 678', 'is_admin' => false]);
        $this->get('/')->assertSee('SD')->assertSee(route('account.trips'), false);
    }

    public function test_registration_rejects_a_taken_email_and_a_mismatched_password(): void
    {
        User::factory()->create(['email' => 'dara@example.com']);

        $this->post('/account/register', [
            'name' => 'Sok Dara', 'email' => 'dara@example.com', 'phone' => '012 345 678',
            'password' => 'secret-pass-1', 'password_confirmation' => 'other-pass-1',
        ])->assertSessionHasErrors(['email', 'password']);
        $this->assertGuest();
    }

    public function test_the_checkout_can_sign_in_without_leaving_the_page(): void
    {
        User::factory()->create(['name' => 'Sok Dara', 'email' => 'dara@example.com', 'phone' => '099 888 777', 'password' => 'secret-pass-1']);

        $this->postJson('/account/login', ['email' => 'dara@example.com', 'password' => 'wrong-pass'])->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/account/login', ['email' => 'dara@example.com', 'password' => 'secret-pass-1'])
            ->assertOk()
            ->assertJsonPath('user.name', 'Sok Dara')
            ->assertJsonPath('user.phone', '099 888 777')
            ->assertJsonStructure(['token']);
        $this->assertAuthenticated();
    }

    public function test_a_booking_belongs_to_the_traveller_and_shows_in_their_trips(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);
        $traveller = User::factory()->create();
        $someoneElse = User::factory()->create();

        $this->actingAs($traveller)->post('/book/PNH-REP-1300V', $this->booking() + ['seats' => [3, 4]])->assertSessionHas('ticket');
        $this->actingAs($someoneElse)->post('/book/PNH-REP-1300V', ['passenger' => 'Other Rider'] + $this->booking() + ['seat' => 9])->assertSessionHas('ticket');

        $this->assertSame(2, DB::table('bookings')->where('user_id', $traveller->id)->count());
        $this->actingAs($traveller)->get('/account/trips')
            ->assertOk()
            ->assertSee('ភ្នំពេញ → សៀមរាប')
            ->assertSee('កៅអី 3, 4')
            ->assertSee('100,000 ៛')
            ->assertDontSee('កៅអី 9');
    }

    public function test_account_pages_need_a_signed_in_traveller(): void
    {
        $this->get('/account/trips')->assertRedirect('/account/login');
        $this->get('/account/settings')->assertRedirect('/account/login');
    }

    public function test_a_traveller_can_update_details_and_change_password(): void
    {
        $traveller = User::factory()->create(['password' => 'secret-pass-1']);

        $this->actingAs($traveller)->put('/account/settings', ['name' => 'Chan Sophea', 'email' => 'sophea@example.com', 'phone' => '010 222 333'])
            ->assertSessionHasNoErrors();
        $this->assertDatabaseHas('users', ['id' => $traveller->id, 'name' => 'Chan Sophea', 'phone' => '010 222 333']);

        $this->put('/account/password', ['current_password' => 'wrong', 'password' => 'new-pass-123', 'password_confirmation' => 'new-pass-123'])
            ->assertSessionHasErrors('current_password');
        $this->put('/account/password', ['current_password' => 'secret-pass-1', 'password' => 'new-pass-123', 'password_confirmation' => 'new-pass-123'])
            ->assertSessionHasNoErrors();
        $this->assertTrue(Hash::check('new-pass-123', $traveller->fresh()->password));
    }

    public function test_signing_out_returns_home_as_a_guest(): void
    {
        $this->actingAs(User::factory()->create())->post('/account/logout')->assertRedirect('/');
        $this->assertGuest();
    }

    public function test_admins_manage_their_own_account_in_the_panel(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAs($admin)->get('/panel/account')->assertOk()->assertSee('គណនីរបស់ខ្ញុំ')->assertSee($admin->email);
        $this->put('/panel/account', ['name' => 'Panel Admin', 'email' => $admin->email])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('users', ['id' => $admin->id, 'name' => 'Panel Admin']);
        $this->actingAs(User::factory()->create())->get('/panel/account')->assertForbidden();
    }
}
