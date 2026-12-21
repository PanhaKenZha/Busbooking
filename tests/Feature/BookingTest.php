<?php

namespace Tests\Feature;

use App\Models\Trip;
use App\Models\User;
use App\PaymentMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    private const TOMORROW = '2026-12-20';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-19 10:00:00');
        $this->actingAs(User::factory()->create());
    }

    /**
     * @return array<string, mixed>
     */
    private function passenger(): array
    {
        return ['day' => self::TOMORROW, 'passenger' => 'Guest', 'gender' => 'female', 'phone' => '012 345 678', 'email' => 'guest@example.com', 'payment' => 'cash'];
    }

    public function test_a_valid_gender_is_required_to_book(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', ['gender' => ''] + $this->passenger() + ['seat' => 2])->assertSessionHasErrors('gender');
        $this->post('/book/PNH-REP-1300V', ['gender' => 'other'] + $this->passenger() + ['seat' => 2])->assertSessionHasErrors('gender');
        $this->assertDatabaseCount('bookings', 0);
    }

    public function test_paying_by_bank_app_marks_the_booking_paid_on_the_ticket(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', ['payment' => 'aba'] + $this->passenger() + ['seats' => [3, 4]])->assertSessionHas('ticket');

        $this->assertDatabaseHas('bookings', ['seat' => 3, 'payment' => 'aba']);
        $this->assertNotNull(DB::table('bookings')->where('seat', 4)->value('paid_at'));
        $this->get('/?day='.self::TOMORROW)->assertSee('បានបង់តាម ABA Pay');
    }

    public function test_cash_bookings_are_paid_when_boarding(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', $this->passenger() + ['seat' => 2])->assertSessionHas('ticket');

        $this->assertDatabaseHas('bookings', ['seat' => 2, 'payment' => 'cash', 'paid_at' => null]);
        $this->get('/?day='.self::TOMORROW)->assertSee('បង់ពេលឡើងរថយន្ត')->assertDontSee('បានបង់តាម');
    }

    public function test_a_known_payment_method_is_required_to_book(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', ['payment' => ''] + $this->passenger() + ['seat' => 2])->assertSessionHasErrors('payment');
        $this->post('/book/PNH-REP-1300V', ['payment' => 'paypal'] + $this->passenger() + ['seat' => 2])->assertSessionHasErrors('payment');
        $this->assertDatabaseCount('bookings', 0);
    }

    public function test_the_checkout_offers_every_payment_method_without_posting_card_details(): void
    {
        $response = $this->get('/')->assertOk();

        foreach (PaymentMethod::cases() as $method) {
            $response->assertSee('name="payment" value="'.$method->value.'"', false);
        }
        $response->assertSee('id="cardNumber"', false)->assertDontSee('name="card', false);
    }

    public function test_sold_seats_carry_the_travellers_gender_to_the_seat_picker(): void
    {
        Trip::factory()->create(['code' => 'PNH-REP-2030S', 'departs_at' => '20:30']);

        $this->post('/book/PNH-REP-2030S', $this->passenger() + ['seats' => [17]])->assertSessionHas('ticket');
        $this->post('/book/PNH-REP-2030S', ['gender' => 'male'] + $this->passenger() + ['seats' => [18]])->assertSessionHas('ticket');

        $this->assertDatabaseHas('bookings', ['service' => 'PNH-REP-2030S', 'seat' => 17, 'gender' => 'female']);
        $this->get('/?day='.self::TOMORROW)
            ->assertSee('Guest · ប្រុស · 012 345 678')
            ->assertSee('data-reserved="{&quot;17&quot;:&quot;female&quot;,&quot;18&quot;:&quot;male&quot;}"', false);
    }

    public function test_group_reservation_never_partially_books_a_conflicting_selection(): void
    {
        Trip::factory()->create(['code' => 'PNH-REP-2030S', 'departs_at' => '20:30', 'fare' => 60000]);

        $this->post('/book/PNH-REP-2030S', $this->passenger() + ['seats' => [17, 18]])->assertSessionHas('ticket');
        $this->get('/')->assertSee('គ្រែ 1U បានកក់រួចរាល់')->assertSee('គ្រែ 2U បានកក់រួចរាល់')->assertSee('120,000 ៛');
        $this->post('/book/PNH-REP-2030S', $this->passenger() + ['seats' => [19, 18]])->assertSessionHasErrors();
        $this->post('/book/PNH-REP-2030S', $this->passenger() + ['seats' => [20, 20]])->assertSessionHasErrors();
        $this->assertDatabaseCount('bookings', 2);
    }

    public function test_search_lists_only_the_requested_route_with_fares_and_seats_left(): void
    {
        Trip::factory()->create(['code' => 'PNH-REP-2030S', 'departs_at' => '20:30', 'fare' => 60000]);
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);
        Trip::factory()->create(['code' => 'PNH-KOS-0800V', 'destination' => 'ព្រះសីហនុ']);

        $this->get('/?'.http_build_query(['from' => 'ភ្នំពេញ', 'to' => 'សៀមរាប', 'day' => self::TOMORROW]))
            ->assertOk()
            ->assertSee('PNH-REP-2030S')
            ->assertSee('PNH-REP-1300V')
            ->assertDontSee('PNH-KOS-0800V')
            ->assertSee('60,000 ៛')
            ->assertSeeText('នៅសល់ 36/36 គ្រែ')
            ->assertSeeText('នៅសល់ 15/15 កៅអី');
    }

    public function test_the_page_opens_on_the_most_popular_route(): void
    {
        Trip::factory()->create(['code' => 'PNH-REP-2030S', 'departs_at' => '20:30']);

        $this->get('/')->assertOk()->assertSee('PNH-REP-2030S');
    }

    public function test_results_can_be_filtered_by_vehicle_and_sorted_by_price(): void
    {
        Trip::factory()->create(['code' => 'PNH-REP-2030S', 'departs_at' => '20:30', 'fare' => 60000]);
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00', 'fare' => 50000]);
        Trip::factory()->bus()->create(['code' => 'PNH-REP-1530B', 'departs_at' => '15:30', 'fare' => 43000]);

        $this->get('/?vehicle=van')->assertSee('PNH-REP-1300V')->assertDontSee('PNH-REP-2030S')->assertDontSee('PNH-REP-1530B');
        $this->get('/?sort=price')->assertSeeInOrder(['PNH-REP-1530B', 'PNH-REP-1300V', 'PNH-REP-2030S']);
        $this->get('/?vehicle=train')->assertSessionHasErrors('vehicle');
    }

    public function test_booking_a_minivan_seat_issues_a_ticket_and_reduces_the_seats_left(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', $this->passenger() + ['seat' => 1])->assertSessionHas('ticket');
        $this->assertDatabaseHas('bookings', ['service' => 'PNH-REP-1300V', 'seat' => 1, 'phone' => '012 345 678']);
        $this->get('/?day='.self::TOMORROW)
            ->assertSee('កៅអី 1 បានកក់រួចរាល់')
            ->assertSee('ស្ថានីយផ្សារធំថ្មី')
            ->assertSeeText('នៅសល់ 14/15 កៅអី');

        $this->post('/book/PNH-REP-1300V', $this->passenger() + ['seat' => 1])->assertSessionHasErrors();
        $this->assertDatabaseCount('bookings', 1);
    }

    public function test_seat_numbers_are_limited_by_the_vehicle_capacity(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);
        Trip::factory()->bus()->create(['code' => 'PNH-REP-1530B', 'departs_at' => '15:30']);

        $this->post('/book/PNH-REP-1300V', $this->passenger() + ['seat' => 16])->assertSessionHasErrors('seat');
        $this->post('/book/PNH-REP-1530B', $this->passenger() + ['seat' => 45])->assertSessionHas('ticket');
        $this->post('/book/PNH-REP-1530B', $this->passenger() + ['seat' => 46])->assertSessionHasErrors('seat');
        $this->assertDatabaseCount('bookings', 1);
    }

    public function test_a_phone_number_is_required_to_book(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);

        $this->post('/book/PNH-REP-1300V', ['phone' => ''] + $this->passenger() + ['seat' => 2])->assertSessionHasErrors('phone');
        $this->post('/book/PNH-REP-1300V', ['phone' => 'call me'] + $this->passenger() + ['seat' => 2])->assertSessionHasErrors('phone');
        $this->assertDatabaseCount('bookings', 0);
    }

    public function test_a_departed_trip_is_hidden_and_cannot_be_booked(): void
    {
        Trip::factory()->departedToday()->create(['code' => 'PNH-REP-0000V']);
        $today = ['day' => '2026-12-19'];

        $this->get('/?'.http_build_query($today))->assertDontSee('PNH-REP-0000V');
        $this->post('/book/PNH-REP-0000V', $today + $this->passenger() + ['seat' => 1])->assertSessionHasErrors();
        $this->assertDatabaseCount('bookings', 0);
    }

    public function test_an_unknown_trip_cannot_be_booked(): void
    {
        $this->post('/book/NOPE', $this->passenger() + ['seat' => 1])->assertNotFound();
    }
}
