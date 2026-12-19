<?php

namespace App;

/**
 * A traveller's gender, shown on sold seats so others can choose who they
 * sit or sleep next to.
 */
enum Gender: string
{
    case Male = 'male';
    case Female = 'female';

    public function label(): string
    {
        return __(match ($this) {
            self::Male => 'ប្រុស',
            self::Female => 'ស្រី',
        });
    }
}
