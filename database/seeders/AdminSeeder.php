<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        $admin = User::query()->firstOrNew(['email' => 'admin@gmail.com']);
        if ($admin->exists) {
            return;
        }

        $admin->name = 'NhaTrip Admin';
        $admin->password = 'admin123';
        $admin->is_admin = true;
        $admin->save();
    }
}
