<?php

namespace App;

enum VehicleType: string
{
    case Sleeper = 'sleeper';
    case Bus = 'bus';
    case Van = 'van';

    /**
     * Number of bookable seats or berths on the vehicle.
     */
    public function capacity(): int
    {
        return match ($this) {
            self::Sleeper => 36,
            self::Bus => 45,
            self::Van => 15,
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::Sleeper => 'រថយន្តក្រុងគ្រែគេង',
            self::Bus => 'រថយន្តក្រុងកៅអី',
            self::Van => 'ឡានមីនីវ៉ាន់',
        };
    }

    /**
     * Short word for a single seat on this vehicle.
     */
    public function seatNoun(): string
    {
        return $this === self::Sleeper ? 'គ្រែ' : 'កៅអី';
    }

    /**
     * @return list<string>
     */
    public function amenities(): array
    {
        return match ($this) {
            self::Sleeper => ['ម៉ាស៊ីនត្រជាក់', 'Wi-Fi', 'USB', 'ភួយ និងខ្នើយ', 'ទឹកសុទ្ធ', 'បង្គន់'],
            self::Bus => ['ម៉ាស៊ីនត្រជាក់', 'Wi-Fi', 'USB', 'ទឹកសុទ្ធ', 'នំ'],
            self::Van => ['ម៉ាស៊ីនត្រជាក់', 'USB', 'ទឹកសុទ្ធ'],
        };
    }

    /**
     * Turns a stored seat number into the label printed on the ticket:
     * sleeper berths are split into lower (L) and upper (U) decks.
     */
    public function seatLabel(int $seat): string
    {
        if ($this !== self::Sleeper) {
            return (string) $seat;
        }

        return match (true) {
            $seat <= 16 => $seat.'L',
            $seat <= 32 => ($seat - 16).'U',
            $seat <= 34 => ($seat - 16).'L',
            default => ($seat - 18).'U',
        };
    }
}
