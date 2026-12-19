<?php

namespace App;

/**
 * How a traveller pays for a booking: a Cambodian bank app or KHQR, a Visa or
 * Mastercard card, or cash at the terminal before boarding.
 */
enum PaymentMethod: string
{
    case Khqr = 'khqr';
    case Aba = 'aba';
    case Acleda = 'acleda';
    case Wing = 'wing';
    case Card = 'card';
    case Cash = 'cash';

    public function label(): string
    {
        return match ($this) {
            self::Khqr => 'KHQR',
            self::Aba => 'ABA Pay',
            self::Acleda => 'ACLEDA',
            self::Wing => 'Wing Bank',
            self::Card => __('កាត Visa / Mastercard'),
            self::Cash => __('សាច់ប្រាក់'),
        };
    }

    /**
     * One line under the label saying how this method works.
     */
    public function hint(): string
    {
        return __(match ($this) {
            self::Khqr => 'ស្កេនជាមួយកម្មវិធីធនាគារណាមួយ',
            self::Aba => 'បង់ក្នុង ABA Mobile',
            self::Acleda => 'បង់ក្នុង ACLEDA mobile',
            self::Wing => 'បង់ក្នុង Wing Bank',
            self::Card => 'កាតឥណពន្ធ ឬឥណទាន',
            self::Cash => 'បង់នៅបញ្ជរមុនឡើងរថយន្ត',
        });
    }

    /**
     * Logo files in public/partners shown beside the method.
     *
     * @return list<string>
     */
    public function logos(): array
    {
        return match ($this) {
            self::Khqr => ['khqr.svg'],
            self::Aba => ['aba.webp'],
            self::Acleda => ['acleda.webp'],
            self::Wing => ['wing.svg'],
            self::Card => ['visa.svg', 'mastercard.svg'],
            self::Cash => ['cash.svg'],
        };
    }

    /**
     * Whether the fare is paid while booking rather than at the terminal.
     */
    public function paysNow(): bool
    {
        return $this !== self::Cash;
    }
}
