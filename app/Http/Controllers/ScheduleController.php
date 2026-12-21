<?php

namespace App\Http\Controllers;

use App\Models\Trip;
use App\VehicleType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class ScheduleController extends Controller
{
    public function index(Request $request): View
    {
        $filters = $request->validate([
            'from' => ['nullable', 'string', 'max:80'], 'to' => ['nullable', 'string', 'max:80'],
            'vehicle' => ['nullable', Rule::enum(VehicleType::class)], 'code' => ['nullable', 'string', 'max:60'],
        ]);
        $trips = Trip::query()
            ->when($filters['from'] ?? null, fn ($q, $from) => $q->where('origin', $from))
            ->when($filters['to'] ?? null, fn ($q, $to) => $q->where('destination', $to))
            ->when($filters['vehicle'] ?? null, fn ($q, $vehicle) => $q->where('vehicle', $vehicle))
            ->when($filters['code'] ?? null, fn ($q, $code) => $q->where('code', 'like', '%'.$code.'%'))
            ->orderBy('origin')->orderBy('destination')->orderBy('departs_at')->orderBy('id')
            ->paginate(18)->withQueryString();
        $editing = $request->filled('edit') ? Trip::findOrFail($request->integer('edit')) : null;
        $locked = $editing && DB::table('bookings')->where('service', $editing->code)->exists();

        return view('admin.schedules', compact('trips', 'filters', 'editing', 'locked'));
    }

    public function save(Request $request, ?Trip $trip = null): RedirectResponse
    {
        $cities = config('nhatrip.cities');
        $data = $request->validate([
            'origin' => ['required', Rule::in(array_keys($cities))],
            'destination' => ['required', 'different:origin', Rule::in(array_keys($cities))],
            'vehicle' => ['required', Rule::enum(VehicleType::class)],
            'departs_at' => ['required', 'date_format:H:i'],
            'duration_minutes' => ['required', 'integer', 'between:1,1440'],
            'fare' => ['required', 'integer', 'between:1,100000000'],
            'on_sale' => ['required', 'boolean'],
        ]);
        $saved = DB::transaction(function () use ($trip, $data, $cities): Trip {
            $record = $trip ? Trip::query()->lockForUpdate()->findOrFail($trip->id) : new Trip;
            $record->fill(collect($data)->except('on_sale')->all());
            $record->on_sale = $data['on_sale'];
            if ($record->exists && $record->isDirty(['origin', 'destination', 'vehicle', 'departs_at', 'duration_minutes'])
                && DB::table('bookings')->where('service', $record->code)->exists()) {
                throw ValidationException::withMessages(['origin' => __('មានសំបុត្ររួចហើយ។ សូមបង្កើតជើងថ្មីដើម្បីប្តូរកាលវិភាគ។')]);
            }
            $record->pickup = $cities[$data['origin']][2];
            $record->dropoff = $cities[$data['destination']][2];
            if (! $record->exists || $record->isDirty(['origin', 'destination', 'vehicle', 'departs_at'])) {
                $record->code = $cities[$data['origin']][1].'-'.$cities[$data['destination']][1].'-'.str_replace(':', '', $data['departs_at']).strtoupper($data['vehicle'][0]);
            }
            if (Trip::query()->where('code', $record->code)->when($record->exists, fn ($query) => $query->whereKeyNot($record->id))->exists()) {
                throw ValidationException::withMessages(['departs_at' => __('មានជើងរថយន្តនេះរួចហើយ។')]);
            }
            $record->save();

            return $record;
        });

        return to_route('panel.routes', ['code' => $saved->code])->with('notice', __('បានរក្សាទុកជើងរថយន្ត និងតម្លៃ។'));
    }
}
