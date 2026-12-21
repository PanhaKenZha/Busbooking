<?php

namespace App\Http\Controllers;

use App\Models\Trip;
use App\PaymentMethod;
use App\Place;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View;

/**
 * A signed-in person's own account: their trips on the website, and their
 * name, contact details and password on the website and in the panel.
 */
class AccountController extends Controller
{
    public function trips(Request $request): View
    {
        $rows = DB::table('bookings')->where('user_id', $request->user()->id)->orderByDesc('day')->orderByDesc('id')->get();
        $trips = Trip::query()->whereIn('code', $rows->pluck('service')->unique())->get()->keyBy('code');
        $bookings = $rows->groupBy(fn (object $row): string => $row->service.'|'.$row->day.'|'.$row->created_at)
            ->map(function ($seats) use ($trips): array {
                $first = $seats->first();
                $trip = $trips->get($first->service);
                $live = $seats->whereNull('cancelled_at');

                return [
                    'trip' => $trip,
                    'route' => $trip ? Place::route($trip->origin, $trip->destination) : $first->service,
                    'day' => $first->day,
                    'departed' => $trip?->hasDepartedOn($first->day) ?? true,
                    'cancelled' => $live->isEmpty(),
                    'seats' => $seats->sortBy('seat')->map(fn (object $row): string => $trip?->vehicle->seatLabel((int) $row->seat) ?? (string) $row->seat)->values()->all(),
                    'reference' => $first->reference,
                    'payment' => PaymentMethod::tryFrom($first->payment ?? ''),
                    'paid' => $first->paid_at !== null,
                    'coupon' => $first->coupon,
                    'total' => $live->sum(fn (object $row): int => (int) $row->fare - (int) $row->discount),
                ];
            })->values();

        return view('account.trips', [
            'upcoming' => $bookings->reject(fn (array $booking): bool => $booking['departed'] || $booking['cancelled']),
            'past' => $bookings->filter(fn (array $booking): bool => $booking['departed'] || $booking['cancelled']),
        ]);
    }

    public function edit(Request $request): View
    {
        return view($request->routeIs('panel.*') ? 'admin.account' : 'account.settings', ['user' => $request->user()]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();
        $user->update($request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:254', Rule::unique('users')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'regex:/^\+?[0-9 ()-]{8,20}$/'],
        ]));

        return back()->with('notice', __('បានរក្សាទុកព័ត៌មានគណនី។'));
    }

    public function password(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);
        $request->user()->update(['password' => $data['password']]);
        $request->session()->regenerate();

        return back()->with('notice', __('បានប្ដូរពាក្យសម្ងាត់។'));
    }
}
