<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $table->timestamp('cancelled_at')->nullable();
            $table->unsignedBigInteger('cancelled_by')->nullable();
            $table->unsignedBigInteger('collected_by')->nullable();
            // NULL permits multiple historical tickets while enforcing one live reservation.
            $table->boolean('active_seat')->nullable()->virtualAs('CASE WHEN cancelled_at IS NULL THEN 1 ELSE NULL END');
            $table->unique(['service', 'day', 'seat', 'active_seat'], 'unique_live_seat');
            $table->dropUnique(['service', 'day', 'seat']);
            $table->index(['day', 'id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $table->unique(['service', 'day', 'seat']);
            $table->dropUnique('unique_live_seat');
            $table->dropIndex(['day', 'id']);
            $table->dropColumn(['active_seat', 'collected_by', 'cancelled_by', 'cancelled_at']);
        });
    }
};
