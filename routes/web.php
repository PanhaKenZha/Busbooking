<?php

use App\Http\Controllers\BookingController;
use App\Http\Controllers\TrackingController;
use Illuminate\Support\Facades\Route;

Route::get('/', [BookingController::class, 'index']);
Route::get('/live', TrackingController::class);
Route::post('/book/{trip:code}', [BookingController::class, 'store']);
