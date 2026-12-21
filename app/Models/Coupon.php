<?php

namespace App\Models;

use App\DiscountType;
use Database\Factories\CouponFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * A discount code travellers enter at checkout.
 */
#[Fillable(['code', 'description', 'type', 'value', 'minimum_fare', 'max_uses', 'starts_on', 'ends_on', 'active'])]
class Coupon extends Model
{
    /** @use HasFactory<CouponFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => DiscountType::class,
            'value' => 'integer',
            'minimum_fare' => 'integer',
            'max_uses' => 'integer',
            'used' => 'integer',
            'starts_on' => 'immutable_date',
            'ends_on' => 'immutable_date',
            'active' => 'boolean',
        ];
    }

    /**
     * Codes are stored and matched in capitals, so travellers can type them any way.
     */
    public static function findByCode(string $code): ?self
    {
        return self::query()->where('code', Str::upper(trim($code)))->first();
    }

    /**
     * A fresh, readable code such as NHA-7K2QX9 that no other coupon uses.
     */
    public static function generateCode(string $prefix = 'NHA'): string
    {
        do {
            $code = Str::upper($prefix.'-'.Str::random(6));
            $code = strtr($code, ['0' => '7', 'O' => 'Q', '1' => '8', 'I' => 'K', 'L' => 'M']);
        } while (self::query()->where('code', $code)->exists());

        return $code;
    }

    /**
     * Why this coupon cannot be used on a booking of the given total, or
     * null when it can.
     */
    public function problemWith(int $total): ?string
    {
        $today = today()->toImmutable();

        return match (true) {
            ! $this->active => __('គូប៉ុងនេះត្រូវបានផ្អាក។'),
            $this->starts_on !== null && $today->lessThan($this->starts_on) => __('គូប៉ុងនេះមិនទាន់អាចប្រើបានទេ។'),
            $this->ends_on !== null && $today->greaterThan($this->ends_on) => __('គូប៉ុងនេះផុតកំណត់ហើយ។'),
            $this->max_uses !== null && $this->used >= $this->max_uses => __('គូប៉ុងនេះត្រូវបានប្រើអស់ហើយ។'),
            $total < $this->minimum_fare => __('ការកក់ត្រូវមានតម្លៃយ៉ាងហោចណាស់ :amount ៛ ដើម្បីប្រើគូប៉ុងនេះ។', ['amount' => number_format($this->minimum_fare)]),
            default => null,
        };
    }

    /**
     * The riel taken off a booking total, never more than the total itself.
     */
    public function discountFor(int $total): int
    {
        $discount = match ($this->type) {
            DiscountType::Percent => intdiv($total * min($this->value, 100), 100),
            DiscountType::Amount => $this->value,
        };

        return min($discount, $total);
    }

    /**
     * Short description of the offer, such as "10%" or "5,000 ៛".
     */
    public function offer(): string
    {
        return $this->type === DiscountType::Percent ? $this->value.'%' : number_format($this->value).' ៛';
    }
}
