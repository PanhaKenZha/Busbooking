<?php

namespace App\Http\Controllers;

use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Tells the checkout what a coupon takes off before the traveller pays.
 * The booking itself checks the coupon again when it is saved.
 */
class CouponQuoteController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:32'],
            'amount' => ['required', 'integer', 'min:0'],
        ]);
        $coupon = Coupon::findByCode($data['code']);
        $problem = $coupon ? $coupon->problemWith($data['amount']) : __('រកមិនឃើញគូប៉ុងនេះទេ។');
        if ($problem !== null) {
            return response()->json(['message' => $problem], 422);
        }
        $discount = $coupon->discountFor($data['amount']);

        return response()->json([
            'code' => $coupon->code,
            'offer' => $coupon->offer(),
            'discount' => $discount,
            'total' => $data['amount'] - $discount,
        ]);
    }
}
