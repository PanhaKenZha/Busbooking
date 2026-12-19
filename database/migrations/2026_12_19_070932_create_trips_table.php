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
        Schema::create('trips', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('origin');
            $table->string('destination');
            $table->time('departs_at');
            $table->unsignedSmallInteger('duration_minutes');
            $table->string('vehicle');
            $table->unsignedInteger('fare');
            $table->string('pickup');
            $table->string('dropoff');
            $table->timestamps();
            $table->index(['origin', 'destination']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('trips');
    }
};
