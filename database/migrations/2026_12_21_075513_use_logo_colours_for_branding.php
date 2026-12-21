<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Move the panel from the old default blue to the logo's royal navy,
     * leaving any colour an admin has already chosen untouched.
     */
    public function up(): void
    {
        DB::table('panel_settings')->where('color', '#3b5bdb')->update(['color' => '#1d3d8f']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('panel_settings')->where('color', '#1d3d8f')->update(['color' => '#3b5bdb']);
    }
};
