<?php

namespace App;

/**
 * How a coupon takes money off: a share of the fare or a fixed riel amount.
 */
enum DiscountType: string
{
    case Percent = 'percent';
    case Amount = 'amount';

    public function label(): string
    {
        return __(match ($this) {
            self::Percent => 'ភាគរយ',
            self::Amount => 'ចំនួនទឹកប្រាក់',
        });
    }
}
