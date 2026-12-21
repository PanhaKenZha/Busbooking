<?php

namespace App\Http\Controllers;

use App\Gender;
use App\Models\Coupon;
use App\Models\Trip;
use App\PaymentMethod;
use App\Place;
use App\VehicleType;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class BookingController extends Controller
{
    private const DEFAULT_ROUTE = ['ភ្នំពេញ', 'សៀមរាប'];

    private const DAYS_SHOWN = 7;

    private function day(Request $request): string
    {
        $request->validate(['day' => [$request->isMethod('post') ? 'required' : 'sometimes', 'date_format:Y-m-d', 'after_or_equal:today']]);

        return $request->input('day', today()->addDay()->toDateString());
    }

    public function index(Request $request): View
    {
        $day = $this->day($request);
        $cities = array_keys(config('nhatrip.cities'));
        $filters = $request->validate([
            'from' => ['nullable', Rule::in($cities)],
            'to' => ['nullable', Rule::in($cities)],
            'vehicle' => ['nullable', Rule::enum(VehicleType::class)],
            'period' => ['nullable', Rule::in(array_keys(Trip::PERIODS))],
            'sort' => ['nullable', Rule::in(['time', 'price', 'duration'])],
        ]);
        $from = $filters['from'] ?? self::DEFAULT_ROUTE[0];
        $to = $filters['to'] ?? ($request->filled('from') ? null : self::DEFAULT_ROUTE[1]);

        $routeTrips = Trip::query()->where('on_sale', true)
            ->where('origin', $from)
            ->when($to, fn ($query) => $query->where('destination', $to))
            ->orderBy('departs_at')
            ->get();
        $available = $routeTrips->reject(fn (Trip $trip) => $trip->hasDepartedOn($day))->values();
        // Sold seats per departure, keyed by seat number with the traveller's
        // gender (null for bookings made before gender was asked).
        $reserved = DB::table('bookings')
            ->whereNull('cancelled_at')
            ->where('day', $day)
            ->whereIn('service', $available->pluck('code'))
            ->get(['service', 'seat', 'gender'])
            ->groupBy('service')
            ->map(fn (Collection $seats) => $seats->mapWithKeys(fn (object $booking) => [(int) $booking->seat => $booking->gender]));

        $trips = $available
            ->when($filters['vehicle'] ?? null, fn (Collection $trips, string $vehicle) => $trips->filter(fn (Trip $trip) => $trip->vehicle->value === $vehicle))
            ->when($filters['period'] ?? null, fn (Collection $trips, string $period) => $trips->filter(fn (Trip $trip) => $trip->period() === $period))
            ->sortBy(match ($filters['sort'] ?? 'time') {
                'price' => fn (Trip $trip) => $trip->fare,
                'duration' => fn (Trip $trip) => $trip->duration_minutes,
                default => fn (Trip $trip) => $trip->departs_at,
            })
            ->values();

        $totalSeats = $trips->sum(fn (Trip $trip) => $trip->vehicle->capacity());
        $stats = [
            'departures' => $trips->count(),
            'vehicles' => $trips->pluck('vehicle')->unique()->count(),
            'seats' => $totalSeats,
            'free' => $totalSeats - $trips->sum(fn (Trip $trip) => $reserved->get($trip->code)?->count() ?? 0),
        ];

        return view('trips', [
            'day' => $day,
            'from' => $from,
            'to' => $to,
            'cities' => config('nhatrip.cities'),
            'popular' => config('nhatrip.popular'),
            'filters' => $filters,
            'trips' => $trips,
            'reserved' => $reserved,
            'stats' => $stats,
            'vehicleCounts' => $available->countBy(fn (Trip $trip) => $trip->vehicle->value),
            'periodCounts' => $available->countBy(fn (Trip $trip) => $trip->period()),
            'dates' => $this->dateStrip($routeTrips),
            'network' => [
                'cities' => count($cities),
                'routes' => Trip::query()->where('on_sale', true)->distinct()->get(['origin', 'destination'])->count(),
                'departures' => Trip::query()->where('on_sale', true)->count(),
            ],
        ]);
    }

    public function store(Request $request, Trip $trip): RedirectResponse
    {
        $day = $this->day($request);
        if ($trip->hasDepartedOn($day)) {
            return redirect('/')->withErrors(__('រថយន្តនេះបានចេញដំណើរហើយ។'));
        }
        $capacity = $trip->vehicle->capacity();
        $data = $request->validate([
            'seats' => ['required_without:seat', 'array', 'min:1', 'max:'.$capacity],
            'seats.*' => ['required', 'integer', 'distinct', 'between:1,'.$capacity],
            'seat' => ['required_without:seats', 'integer', 'between:1,'.$capacity],
            'passenger' => ['required', 'string', 'max:100'],
            'gender' => ['required', Rule::enum(Gender::class)],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9 ()-]{8,20}$/'],
            'email' => ['required', 'email', 'max:254'],
            'payment' => ['required', Rule::enum(PaymentMethod::class), Rule::in(config('nhatrip.methods'))],
            'quoted_fare' => ['sometimes', 'integer', 'in:'.$trip->fare],
            'coupon' => ['nullable', 'string', 'max:32'],
        ]);
        $payment = PaymentMethod::from($data['payment']);
        $seats = $data['seats'] ?? [$data['seat']];
        $rows = [];
        foreach ($seats as $seat) {
            $rows[] = [
                'seat' => $seat,
                'service' => $trip->code,
                'day' => $day,
                'passenger' => $data['passenger'],
                'gender' => $data['gender'],
                'phone' => $data['phone'],
                'email' => $data['email'],
                'payment' => $payment->value,
                'fare' => $trip->fare,
                'paid_at' => $payment->paysNow() ? now() : null,
                'reference' => (string) Str::uuid(),
                'user_id' => $request->user()->id,
                'coupon' => null,
                'discount' => 0,
            ];
        }
        $subtotal = $trip->fare * count($rows);
        try {
            $discount = DB::transaction(function () use ($trip, &$rows, $data, $subtotal): int {
                $latest = Trip::query()->lockForUpdate()->findOrFail($trip->id);
                if (! $latest->on_sale || $latest->code !== $trip->code || $latest->fare !== $trip->fare) {
                    throw ValidationException::withMessages(['service' => __('ជើងរថយន្ត ឬតម្លៃបានផ្លាស់ប្តូរ។ សូមស្វែងរកឡើងវិញ។')]);
                }
                $discount = filled($data['coupon'] ?? null) ? $this->redeem($data['coupon'], $subtotal, $rows) : 0;
                DB::table('bookings')->insert($rows);

                return $discount;
            });
        } catch (UniqueConstraintViolationException) {
            return back()->withErrors(__('កន្លែងនេះត្រូវបានកក់រួចហើយ។ សូមជ្រើសរើសកន្លែងផ្សេង។'))->withInput();
        }

        $arrival = $trip->arrivalOn($day);

        return redirect('/?'.http_build_query(['from' => $trip->origin, 'to' => $trip->destination, 'day' => $day]))->with('ticket', [
            'code' => $trip->code,
            'from' => Place::name($trip->origin),
            'to' => Place::name($trip->destination),
            'day' => $day,
            'departs' => $trip->time(),
            'arrives' => $arrival->format('H:i').($trip->daysLaterOn($day) ? ' · '.$arrival->format('d/m/Y') : ''),
            'pickup' => Place::terminal($trip->origin),
            'dropoff' => Place::terminal($trip->destination),
            'vehicle' => $trip->vehicle->label(),
            'seatNoun' => $trip->vehicle->seatNoun(),
            'fare' => $trip->fare,
            'passenger' => $data['passenger'],
            'gender' => Gender::from($data['gender'])->label(),
            'phone' => $data['phone'],
            'payment' => $payment->label(),
            'paid' => $payment->paysNow(),
            'coupon' => $rows[0]['coupon'],
            'discount' => $discount,
            'rows' => array_map(fn (array $row): array => [
                'label' => $trip->vehicle->seatLabel((int) $row['seat']),
                'reference' => $row['reference'],
            ], $rows),
        ]);
    }

    /**
     * Checks a coupon under lock, counts one use, and spreads its discount
     * over the booked places so each ticket records what was paid for it.
     *
     * @param  list<array<string, mixed>>  $rows
     */
    private function redeem(string $code, int $subtotal, array &$rows): int
    {
        $coupon = Coupon::query()->where('code', strtoupper(trim($code)))->lockForUpdate()->first();
        $problem = $coupon ? $coupon->problemWith($subtotal) : __('រកមិនឃើញគូប៉ុងនេះទេ។');
        if ($problem !== null) {
            throw ValidationException::withMessages(['coupon' => $problem]);
        }
        $discount = $coupon->discountFor($subtotal);
        $coupon->increment('used');
        $share = intdiv($discount, count($rows));
        foreach ($rows as $i => $row) {
            $rows[$i]['coupon'] = $coupon->code;
            $rows[$i]['discount'] = $share + ($i === 0 ? $discount - $share * count($rows) : 0);
        }

        return $discount;
    }

    /**
     * The next week of travel dates with the cheapest fare still on sale for
     * each, so travellers can compare days at a glance.
     *
     * @param  Collection<int, Trip>  $routeTrips
     * @return list<array{date: string, weekday: string, label: string, cheapest: ?int}>
     */
    private function dateStrip(Collection $routeTrips): array
    {
        $dates = [];
        for ($offset = 0; $offset < self::DAYS_SHOWN; $offset++) {
            $date = CarbonImmutable::today()->addDays($offset);
            $onSale = $routeTrips->reject(fn (Trip $trip) => $trip->hasDepartedOn($date->toDateString()));
            $dates[] = [
                'date' => $date->toDateString(),
                'weekday' => $offset === 0 ? __('ថ្ងៃនេះ') : ($offset === 1 ? __('ថ្ងៃស្អែក') : $date->translatedFormat('l')),
                'label' => $date->format('d/m'),
                'cheapest' => $onSale->min('fare'),
            ];
        }

        return $dates;
    }
}
