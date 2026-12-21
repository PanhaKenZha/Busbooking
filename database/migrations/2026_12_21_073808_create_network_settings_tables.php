<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('countries', function (Blueprint $table): void {
            $table->id();
            $table->string('name')->unique();
            $table->string('english')->unique();
        });
        Schema::create('locations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('country_id')->constrained()->restrictOnDelete();
            $table->string('name')->unique();
            $table->string('english');
            $table->string('code', 3)->unique();
            $table->string('terminal');
            $table->string('terminal_en');
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
        });
        Schema::create('panel_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('brand')->default('NhaTrip');
            $table->string('color', 7)->default('#3b5bdb');
            $table->longText('logo')->nullable();
            $table->json('methods');
        });
        DB::table('panel_settings')->insert(['id' => 1, 'methods' => json_encode(['khqr', 'aba', 'acleda', 'wing', 'card', 'cash'])]);
        foreach (['កម្ពុជា' => 'Cambodia', 'ឡាវ' => 'Laos', 'វៀតណាម' => 'Vietnam'] as $name => $english) {
            $ids[$name] = DB::table('countries')->insertGetId(compact('name', 'english'));
        }
        foreach (config('nhatrip.cities') as $name => [$english,$code,$terminal,$terminal_en]) {
            [$latitude,$longitude] = config('nhatrip.coordinates')[$name];
            $country_id = $ids[config('nhatrip.abroad')[$name] ?? 'កម្ពុជា'];
            DB::table('locations')->insert(compact('name', 'english', 'code', 'terminal', 'terminal_en', 'latitude', 'longitude', 'country_id'));
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('locations');
        Schema::dropIfExists('countries');
        Schema::dropIfExists('panel_settings');
    }
};
