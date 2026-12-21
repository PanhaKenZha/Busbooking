<?php

namespace App\Http\Controllers;

use App\Models\Trip;
use App\PaymentMethod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminTicketController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:254'],
            'day' => ['nullable', 'date_format:Y-m-d'],
            'status' => ['nullable', 'in:paid,pending,cancelled'],
        ]);
        $query = DB::table('bookings');
        if ($request->filled('q')) {
            $query->whereAny(['reference', 'passenger', 'phone', 'email', 'service'], 'like', '%'.$filters['q'].'%');
        }
        if ($request->filled('day')) {
            $query->where('day', $filters['day']);
        }
        $counts = (clone $query)->selectRaw('COUNT(*) AS total,
            COUNT(CASE WHEN cancelled_at IS NULL AND paid_at IS NOT NULL THEN 1 END) AS paid,
            COUNT(CASE WHEN cancelled_at IS NULL AND paid_at IS NULL THEN 1 END) AS pending,
            COUNT(cancelled_at) AS cancelled')->first();
        match ($filters['status'] ?? null) {
            'paid' => $query->whereNull('cancelled_at')->whereNotNull('paid_at'),
            'pending' => $query->whereNull('cancelled_at')->whereNull('paid_at'),
            'cancelled' => $query->whereNotNull('cancelled_at'),
            default => null,
        };
        $tickets = $query->orderByDesc('id')->paginate(15)->withQueryString();
        $trips = Trip::query()->whereIn('code', $tickets->pluck('service'))->get()->keyBy('code');
        $insights = $this->insights();

        return response()->view('admin.tickets', compact('tickets', 'trips', 'counts', 'filters', 'insights'))
            ->header('Cache-Control', 'private, no-store');
    }

    /**
     * Figures for the top of the dashboard: tickets booked on each of the last
     * seven days, money taken today and the next coaches that carry passengers.
     *
     * @return array{week: list<array{day: Carbon, tickets: int}>, takings: int, collected: int, departures: list<array{trip: Trip, day: string, booked: int}>}
     */
    private function insights(): array
    {
        $booked = DB::table('bookings')->where('created_at', '>=', today()->subDays(6))
            ->selectRaw('date(created_at) as made, count(*) as tickets')->groupBy('made')->pluck('tickets', 'made');
        $week = collect(range(6, 0))->map(fn (int $daysAgo): array => [
            'day' => today()->subDays($daysAgo),
            'tickets' => (int) ($booked[today()->subDays($daysAgo)->toDateString()] ?? 0),
        ])->all();
        $paidToday = DB::table('bookings')->whereNull('cancelled_at')->whereDate('paid_at', today());

        $upcoming = DB::table('bookings')->whereNull('cancelled_at')->where('day', '>=', today()->toDateString())
            ->selectRaw('day, service, count(*) as booked')->groupBy('day', 'service')->orderBy('day')->limit(40)->get();
        $trips = Trip::query()->whereIn('code', $upcoming->pluck('service')->unique())->get()->keyBy('code');
        $departures = $upcoming
            ->filter(fn (object $group): bool => $trips->has($group->service) && ! $trips[$group->service]->hasDepartedOn($group->day))
            ->sortBy(fn (object $group): string => $group->day.' '.$trips[$group->service]->time())
            ->take(5)
            ->map(fn (object $group): array => ['trip' => $trips[$group->service], 'day' => $group->day, 'booked' => (int) $group->booked])
            ->values()->all();

        return [
            'week' => $week,
            'takings' => (int) (clone $paidToday)->sum(DB::raw('coalesce(fare, 0) - discount')),
            'collected' => (clone $paidToday)->count(),
            'departures' => $departures,
        ];
    }

    public function update(Request $request, string $reference): RedirectResponse
    {
        $data = $request->validate([
            'action' => ['required', 'in:collect,cancel,edit'],
            'passenger' => ['exclude_unless:action,edit', 'required', 'string', 'max:100'],
            'phone' => ['exclude_unless:action,edit', 'required', 'string', 'regex:/^\+?[0-9 ()-]{8,20}$/'],
            'email' => ['exclude_unless:action,edit', 'required', 'email', 'max:254'],
            'confirm' => ['required_if:action,cancel,collect', 'exclude_if:action,edit', 'accepted'],
        ]);
        DB::transaction(function () use ($reference, $data, $request): void {
            $query = DB::table('bookings')->where('reference', $reference)->whereNull('cancelled_at');
            $ticket = (clone $query)->lockForUpdate()->first();
            abort_unless($ticket, 404);
            $collect = $data['action'] === 'collect';
            if ($collect) {
                $query->whereNull('paid_at')->where('payment', PaymentMethod::Cash->value);
                $changes = ['paid_at' => now(), 'collected_by' => $request->user()->id];
            } else {
                $trip = Trip::query()->where('code', $ticket->service)->firstOrFail();
                if ($trip->hasDepartedOn($ticket->day)) {
                    throw ValidationException::withMessages(['action' => __('រថយន្តបានចេញដំណើរហើយ។')]);
                }
                $changes = $data['action'] === 'cancel'
                    ? ['cancelled_at' => now(), 'cancelled_by' => $request->user()->id]
                    : ['passenger' => $data['passenger'], 'phone' => $data['phone'], 'email' => $data['email']];
            }
            if (! $query->update($changes) && $data['action'] !== 'edit') {
                throw ValidationException::withMessages(['action' => __('សូមពិនិត្យស្ថានភាពសំបុត្រម្តងទៀត។')]);
            }
        });

        return back()->with('notice', match ($data['action']) {
            'cancel' => __('បានលុបចោលសំបុត្រ និងបើកកន្លែងឱ្យកក់វិញ។'),
            'collect' => __('បានកត់ត្រាការទទួលសាច់ប្រាក់។'),
            'edit' => __('បានកែប្រែព័ត៌មានអ្នកដំណើរ។'),
        });
    }
}
