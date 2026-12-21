<?php

namespace App\Http\Controllers;

use App\DiscountType;
use App\Models\Coupon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/**
 * Staff create, edit, pause and remove the discount codes travellers use
 * at checkout.
 */
class CouponController extends Controller
{
    public function index(Request $request): View
    {
        $coupons = Coupon::query()->latest()->get();
        $given = DB::table('bookings')->whereNotNull('coupon')->whereNull('cancelled_at')
            ->selectRaw('coupon, sum(discount) as discount')->groupBy('coupon')->pluck('discount', 'coupon');

        return view('admin.coupons', [
            'coupons' => $coupons,
            'editing' => $request->filled('edit') ? $coupons->firstWhere('id', (int) $request->query('edit')) : null,
            'suggested' => Coupon::generateCode(),
            'given' => $given,
            'counts' => [
                'active' => $coupons->filter(fn (Coupon $coupon): bool => $coupon->problemWith(PHP_INT_MAX) === null)->count(),
                'used' => $coupons->sum('used'),
                'discount' => (int) $given->sum(),
            ],
        ]);
    }

    public function save(Request $request, ?Coupon $coupon = null): RedirectResponse
    {
        $request->merge(['code' => strtoupper(trim((string) $request->input('code')))]);
        $data = $request->validate([
            'code' => ['required', 'string', 'max:32', 'regex:/^[A-Z0-9-]{3,32}$/', Rule::unique('coupons')->ignore($coupon?->id)],
            'description' => ['nullable', 'string', 'max:120'],
            'type' => ['required', Rule::enum(DiscountType::class)],
            'value' => ['required', 'integer', 'min:1', Rule::when($request->input('type') === DiscountType::Percent->value, ['max:100'], ['max:10000000'])],
            'minimum_fare' => ['nullable', 'integer', 'min:0'],
            'max_uses' => ['nullable', 'integer', 'min:1'],
            'starts_on' => ['nullable', 'date'],
            'ends_on' => ['nullable', 'date', 'after_or_equal:starts_on'],
        ]);
        $data['minimum_fare'] ??= 0;
        $data['active'] = $request->boolean('active');
        ($coupon ?? new Coupon)->fill($data)->save();

        return to_route('panel.coupons')->with('notice', __($coupon ? 'បានកែប្រែគូប៉ុង :code។' : 'បានបង្កើតគូប៉ុង :code។', ['code' => $data['code']]));
    }

    public function destroy(Coupon $coupon): RedirectResponse
    {
        $coupon->delete();

        return to_route('panel.coupons')->with('notice', __('បានលុបគូប៉ុង :code។', ['code' => $coupon->code]));
    }
}
