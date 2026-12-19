<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('service');
            $table->date('day');
            $table->unsignedSmallInteger('seat');
            $table->string('passenger');
            $table->string('email');
            $table->uuid('reference')->unique();
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['service', 'day', 'seat']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
