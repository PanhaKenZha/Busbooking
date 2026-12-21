<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdminSessionController;
use App\Http\Controllers\AdminTicketController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\CouponController;
use App\Http\Controllers\CouponQuoteController;
use App\Http\Controllers\CustomerSessionController;
use App\Http\Controllers\NetworkController;
use App\Http\Controllers\PanelSettingsController;
use App\Http\Controllers\RegisteredCustomerController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\TrackingController;
use Illuminate\Support\Facades\Route;

Route::get('/', [BookingController::class, 'index'])->name('home');
Route::get('/live', TrackingController::class);
Route::post('/book/{trip:code}', [BookingController::class, 'store'])->middleware('auth')->name('book');
Route::get('/coupons/quote', CouponQuoteController::class)->middleware('throttle:20,1')->name('coupons.quote');

// Traveller accounts: booking needs one, so tickets stay together.
Route::prefix('account')->name('account.')->group(function (): void {
    Route::middleware('guest')->group(function (): void {
        Route::get('/login', [CustomerSessionController::class, 'create'])->name('login');
        Route::post('/login', [CustomerSessionController::class, 'store'])->middleware('throttle:10,1')->name('login.store');
        Route::get('/register', [RegisteredCustomerController::class, 'create'])->name('register');
        Route::post('/register', [RegisteredCustomerController::class, 'store'])->middleware('throttle:10,1')->name('register.store');
    });
    Route::middleware('auth')->group(function (): void {
        Route::post('/logout', [CustomerSessionController::class, 'destroy'])->name('logout');
        Route::get('/trips', [AccountController::class, 'trips'])->name('trips');
        Route::get('/settings', [AccountController::class, 'edit'])->name('settings');
        Route::put('/settings', [AccountController::class, 'update'])->name('update');
        Route::put('/password', [AccountController::class, 'password'])->name('password');
    });
});

Route::prefix('admin')->name('legacy.')->group(function (): void {
    Route::get('/login', [AdminSessionController::class, 'create'])->name('login');
    Route::post('/login', [AdminSessionController::class, 'store'])->middleware('throttle:5,1')->name('admin.login');
    Route::post('/logout', [AdminSessionController::class, 'destroy'])->middleware('auth')->name('admin.logout');

    Route::middleware(['auth', 'can:manage-tickets'])->group(function (): void {
        Route::get('/', [AdminTicketController::class, 'index'])->name('admin.tickets');
        Route::patch('/tickets/{reference}', [AdminTicketController::class, 'update'])->whereUuid('reference')->name('admin.tickets.update');
    });
});

Route::prefix('panel')->group(function (): void {
    Route::get('/login', [AdminSessionController::class, 'create'])->name('login');
    Route::post('/login', [AdminSessionController::class, 'store'])->middleware('throttle:5,1')->name('admin.login');
    Route::post('/logout', [AdminSessionController::class, 'destroy'])->middleware('auth')->name('admin.logout');

    Route::middleware(['auth', 'can:manage-tickets'])->group(function (): void {
        Route::get('/', [AdminTicketController::class, 'index'])->name('admin.tickets');
        Route::patch('/tickets/{reference}', [AdminTicketController::class, 'update'])->whereUuid('reference')->name('admin.tickets.update');
        Route::get('/countries', [NetworkController::class, 'index'])->name('panel.countries');
        Route::get('/locations', [NetworkController::class, 'index'])->name('panel.locations');
        Route::post('/countries/{id?}', [NetworkController::class, 'country'])->whereNumber('id')->name('panel.country.save');
        Route::post('/locations/{id?}', [NetworkController::class, 'location'])->whereNumber('id')->name('panel.location.save');
        Route::delete('/{section}/{id}', [NetworkController::class, 'destroy'])->whereIn('section', ['countries', 'locations'])->whereNumber('id')->name('panel.remove');
        Route::get('/routes', [ScheduleController::class, 'index'])->name('panel.routes');
        Route::post('/routes/{trip?}', [ScheduleController::class, 'save'])->name('panel.routes.save');
        Route::get('/payments', [PanelSettingsController::class, 'index'])->name('panel.payments');
        Route::post('/payments', [PanelSettingsController::class, 'payments'])->name('panel.payments.save');
        Route::get('/branding', [PanelSettingsController::class, 'index'])->name('panel.branding');
        Route::post('/branding', [PanelSettingsController::class, 'branding'])->name('panel.branding.save');
        Route::get('/coupons', [CouponController::class, 'index'])->name('panel.coupons');
        Route::post('/coupons/{coupon?}', [CouponController::class, 'save'])->whereNumber('coupon')->name('panel.coupons.save');
        Route::delete('/coupons/{coupon}', [CouponController::class, 'destroy'])->whereNumber('coupon')->name('panel.coupons.remove');
        Route::get('/account', [AccountController::class, 'edit'])->name('panel.account');
        Route::put('/account', [AccountController::class, 'update'])->name('panel.account.update');
        Route::put('/account/password', [AccountController::class, 'password'])->name('panel.account.password');
    });
});
