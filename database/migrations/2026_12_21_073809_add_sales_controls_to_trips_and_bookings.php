<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table): void {
            $table->boolean('on_sale')->default(true);
        });
        Schema::table('bookings', function (Blueprint $table): void {
            $table->unsignedInteger('fare')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $table->dropColumn('fare');
        });
        Schema::table('trips', function (Blueprint $table): void {
            $table->dropColumn('on_sale');
        });
    }
};
