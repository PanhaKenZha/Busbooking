<?php

namespace Tests\Feature;

use App\Models\Trip;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminTicketTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['is_admin' => true]);
    }

    private function book(int $seat = 17, string $payment = 'cash'): string
    {
        $trip = Trip::query()->first() ?? Trip::factory()->create();
        $this->actingAs(User::factory()->create())->post('/book/'.$trip->code, [
            'day' => today()->addDay()->toDateString(), 'passenger' => 'Sample Guest',
            'gender' => 'female', 'phone' => '012345678', 'email' => 'guest@example.com',
            'payment' => $payment, 'seat' => $seat,
        ])->assertSessionHas('ticket');
        $this->app['auth']->forgetGuards();

        return DB::table('bookings')->latest('id')->value('reference');
    }

    public function test_only_admins_can_access_and_change_tickets(): void
    {
        $reference = $this->book();
        $this->get('/admin')->assertRedirect('/admin/login');
        $user = User::factory()->create();
        $this->post('/admin/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->actingAs($user)->get('/admin')->assertForbidden();
        $this->patch('/admin/tickets/'.$reference, ['action' => 'cancel', 'confirm' => 1])->assertForbidden();
        $this->assertDatabaseHas('bookings', ['reference' => $reference, 'cancelled_at' => null]);
    }

    public function test_admin_creation_login_search_and_logout(): void
    {
        $this->artisan('admin:create')->expectsQuestion('Name', 'Operator')
            ->expectsQuestion('Email', 'staff@example.com')
            ->expectsQuestion('Password (at least 12 characters)', 'new-test-password')
            ->expectsQuestion('Confirm password', 'new-test-password')->assertSuccessful();
        $reference = $this->book();
        $this->post('/admin/login', ['email' => 'staff@example.com', 'password' => 'new-test-password'])->assertRedirect('/admin');
        $this->get('/admin?q='.$reference)->assertOk()->assertSee($reference)->assertSee('1U');
        $this->get('/admin?status=paid')->assertDontSee($reference);
        $this->post('/admin/logout')->assertRedirect('/admin/login');
        $this->assertGuest();
    }

    public function test_dashboard_summarises_the_week_takings_and_next_departures(): void
    {
        $reference = $this->book(17);
        $this->book(18);
        $trip = Trip::query()->first();
        $this->actingAs($this->admin())->patch('/admin/tickets/'.$reference, ['action' => 'collect', 'confirm' => 1])->assertSessionHas('notice');
        $takings = (int) DB::table('bookings')->where('reference', $reference)->value('fare');

        $this->get('/admin')->assertOk()
            ->assertSee('ការកក់ 7 ថ្ងៃចុងក្រោយ')
            ->assertSee('aria-label="ថ្ងៃនេះ · 2 សំបុត្រ"', false)
            ->assertSee('<dd>'.number_format($takings).' ៛</dd>', false)
            ->assertSee('ស្អែក')
            ->assertSee('<b>2</b>/'.$trip->vehicle->capacity(), false);
    }

    public function test_cash_collection_requires_confirmation_and_cannot_be_repeated(): void
    {
        $reference = $this->book();
        $admin = $this->admin();
        $url = '/admin/tickets/'.$reference;
        $this->actingAs($admin)->patch($url, ['action' => 'collect'])->assertSessionHasErrors('confirm');
        $this->patch($url, ['action' => 'collect', 'confirm' => 1])->assertSessionHas('notice');
        $this->assertDatabaseHas('bookings', ['reference' => $reference, 'collected_by' => $admin->id]);
        $this->get('/admin?status=paid')->assertSee($reference);
        $this->patch($url, ['action' => 'collect', 'confirm' => 1])->assertSessionHasErrors('action');
    }

    public function test_cancellation_keeps_history_and_releases_only_the_selected_seat(): void
    {
        $reference = $this->book();
        $other = $this->book(18);
        $url = '/admin/tickets/'.$reference;
        $this->actingAs($this->admin())->patch($url, ['action' => 'cancel'])->assertSessionHasErrors('confirm');
        $this->patch($url, ['action' => 'cancel', 'confirm' => 1])->assertSessionHas('notice');
        $this->patch($url, ['action' => 'collect', 'confirm' => 1])->assertNotFound();
        $this->get('/admin?status=cancelled')->assertSee($reference)->assertDontSee($other);
        $this->get('/')->assertSee('data-reserved="{&quot;18&quot;:&quot;female&quot;}"', false);
        $this->assertNotSame($reference, $this->book());
        $this->assertDatabaseCount('bookings', 3);
    }

    public function test_passenger_corrections_and_departure_cutoff(): void
    {
        $url = '/admin/tickets/'.$this->book(5, 'aba');
        $this->actingAs($this->admin())->patch($url, ['action' => 'edit'])->assertSessionHasErrors('phone');
        $this->patch($url, ['action' => 'edit', 'passenger' => 'Updated Guest', 'email' => 'new@example.net', 'phone' => '098765432'])->assertSessionHas('notice');
        $this->assertDatabaseHas('bookings', ['passenger' => 'Updated Guest']);
        $this->travel(2)->days();
        $this->patch($url, ['action' => 'cancel', 'confirm' => 1])->assertSessionHasErrors('action');
    }
}
