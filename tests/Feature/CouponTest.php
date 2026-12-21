<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Trip;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CouponTest extends TestCase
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
        return ['day' => self::TOMORROW, 'passenger' => 'Sok Dara', 'gender' => 'female', 'phone' => '012 345 678', 'email' => 'dara@example.com', 'payment' => 'aba'];
    }

    public function test_admins_create_coupons_with_codes_in_capitals(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));

        $this->get('/panel/coupons')->assertOk()->assertSee('បង្កើតគូប៉ុងថ្មី')->assertSee('NHA-', false);
        $this->post('/panel/coupons', ['code' => 'newyear-26', 'type' => 'percent', 'value' => 15, 'active' => 1, 'max_uses' => 100])
            ->assertRedirect('/panel/coupons');
        $this->assertDatabaseHas('coupons', ['code' => 'NEWYEAR-26', 'value' => 15, 'active' => true, 'used' => 0]);

        $this->post('/panel/coupons', ['code' => 'NEWYEAR-26', 'type' => 'percent', 'value' => 10])->assertSessionHasErrors('code');
        $this->post('/panel/coupons', ['code' => 'TOO-MUCH', 'type' => 'percent', 'value' => 120])->assertSessionHasErrors('value');
        $this->post('/panel/coupons', ['code' => 'LATE', 'type' => 'amount', 'value' => 5000, 'starts_on' => '2027-01-10', 'ends_on' => '2027-01-01'])->assertSessionHasErrors('ends_on');
    }

    public function test_admins_edit_pause_and_remove_coupons(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $coupon = Coupon::factory()->create(['code' => 'SALE10']);

        $this->post('/panel/coupons/'.$coupon->id, ['code' => 'SALE10', 'type' => 'amount', 'value' => 8000])->assertRedirect('/panel/coupons');
        $this->assertDatabaseHas('coupons', ['code' => 'SALE10', 'type' => 'amount', 'value' => 8000, 'active' => false]);

        $this->delete('/panel/coupons/'.$coupon->id)->assertRedirect('/panel/coupons');
        $this->assertDatabaseMissing('coupons', ['code' => 'SALE10']);
    }

    public function test_only_admins_reach_the_coupon_page(): void
    {
        $this->get('/panel/coupons')->assertRedirect('/panel/login');
        $this->actingAs(User::factory()->create())->get('/panel/coupons')->assertForbidden();
    }

    public function test_the_checkout_quotes_a_coupon_before_paying(): void
    {
        Coupon::factory()->create(['code' => 'SALE10']);
        Coupon::factory()->expired()->create(['code' => 'OLD']);
        Coupon::factory()->amount(5000)->create(['code' => 'BIG', 'minimum_fare' => 100000]);

        $this->getJson('/coupons/quote?code=sale10&amount=96000')->assertOk()
            ->assertJson(['code' => 'SALE10', 'offer' => '10%', 'discount' => 9600, 'total' => 86400]);
        $this->getJson('/coupons/quote?code=OLD&amount=96000')->assertUnprocessable()->assertJsonPath('message', 'គូប៉ុងនេះផុតកំណត់ហើយ។');
        $this->getJson('/coupons/quote?code=BIG&amount=96000')->assertUnprocessable();
        $this->getJson('/coupons/quote?code=NOPE&amount=96000')->assertUnprocessable()->assertJsonPath('message', 'រកមិនឃើញគូប៉ុងនេះទេ។');
    }

    public function test_a_coupon_discounts_the_booking_and_counts_one_use(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00', 'fare' => 50000]);
        $coupon = Coupon::factory()->amount(15001)->create(['code' => 'SAVE15']);

        $this->actingAs(User::factory()->create())
            ->post('/book/PNH-REP-1300V', $this->booking() + ['seats' => [3, 4], 'coupon' => 'save15'])
            ->assertSessionHas('ticket');

        $this->assertSame(1, $coupon->fresh()->used);
        $this->assertSame(15001, (int) DB::table('bookings')->where('coupon', 'SAVE15')->sum('discount'));
        $this->get('/?day='.self::TOMORROW)->assertSee('គូប៉ុង SAVE15 · បញ្ចុះ 15,001 ៛')->assertSee('84,999 ៛');
    }

    public function test_a_used_up_coupon_stops_the_booking(): void
    {
        Trip::factory()->van()->create(['code' => 'PNH-REP-1300V', 'departs_at' => '13:00']);
        Coupon::factory()->usedUp()->create(['code' => 'ONCE']);

        $this->actingAs(User::factory()->create())
            ->post('/book/PNH-REP-1300V', $this->booking() + ['seat' => 3, 'coupon' => 'ONCE'])
            ->assertSessionHasErrors('coupon');
        $this->assertDatabaseCount('bookings', 0);
    }

    public function test_generated_codes_are_unique_and_readable(): void
    {
        $code = Coupon::generateCode();

        $this->assertMatchesRegularExpression('/^NHA-[A-Z2-9]{6}$/', $code);
        $this->assertDoesNotMatchRegularExpression('/[01OIL]/', substr($code, 4));
    }
}
