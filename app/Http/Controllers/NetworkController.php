<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class NetworkController extends Controller
{
    public function index(Request $request): View
    {
        $countries = DB::table('countries')->orderBy('id')->get();
        $locations = DB::table('locations')->orderBy('country_id')->orderBy('name')->get();
        $isCountry = $request->routeIs('panel.countries');
        $records = $isCountry ? $countries : $locations;
        $editing = $request->filled('edit') ? $records->firstWhere('id', $request->integer('edit')) : null;

        return view('admin.network', compact('countries', 'locations', 'isCountry', 'records', 'editing'));
    }

    public function country(Request $request, ?int $id = null): RedirectResponse
    {
        $current = $id ? DB::table('countries')->find($id) : null;
        abort_if($id && ! $current, 404);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('countries')->ignore($id)],
            'english' => ['required', 'string', 'max:80', Rule::unique('countries')->ignore($id)],
        ]);
        if ($current?->name === 'កម្ពុជា') {
            $data['name'] = $current->name;
        }
        if ($current) {
            DB::table('countries')->where('id', $id)->update($data);
        } else {
            DB::table('countries')->insert($data);
        }

        return to_route('panel.countries')->with('notice', __('បានរក្សាទុកប្រទេស។'));
    }

    public function location(Request $request, ?int $id = null): RedirectResponse
    {
        $current = $id ? DB::table('locations')->find($id) : null;
        abort_if($id && ! $current, 404);
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper($request->input('code'))]);
        }
        $data = $request->validate([
            'country_id' => ['required', 'integer', 'exists:countries,id'],
            'name' => ['required', 'string', 'max:80', 'regex:/^[\pL\pM][\pL\pM\pN \x{200B}\x{200C}\x{200D}-]*$/u', Rule::unique('locations')->ignore($id)],
            'english' => ['required', 'string', 'max:100'],
            'code' => ['required', 'regex:/^[A-Z]{3}$/', Rule::unique('locations')->ignore($id)],
            'terminal' => ['required', 'string', 'max:180'],
            'terminal_en' => ['required', 'string', 'max:180'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);
        if ($current) {
            // The existing timetable and saved links use the Khmer city name as the key.
            $data['name'] = $current->name;
            $data['code'] = $current->code;
            DB::transaction(function () use ($id, $data): void {
                DB::table('locations')->where('id', $id)->update($data);
                DB::table('trips')->where('origin', $data['name'])->update(['pickup' => $data['terminal']]);
                DB::table('trips')->where('destination', $data['name'])->update(['dropoff' => $data['terminal']]);
            });
        } else {
            DB::table('locations')->insert($data);
        }

        return to_route('panel.locations')->with('notice', __('បានរក្សាទុកទីតាំង។'));
    }

    public function destroy(string $section, int $id): RedirectResponse
    {
        abort_unless(in_array($section, ['countries', 'locations'], true), 404);
        $row = DB::table($section)->find($id);
        abort_unless($row, 404);
        $inUse = $section === 'countries'
            ? $row->name === 'កម្ពុជា' || DB::table('locations')->where('country_id', $id)->exists()
            : DB::table('trips')->where('origin', $row->name)->orWhere('destination', $row->name)->exists();
        if ($inUse) {
            return back()->withErrors(__('មិនអាចលុបទិន្នន័យដែលកំពុងប្រើប្រាស់បានទេ។'));
        }
        DB::table($section)->where('id', $id)->delete();

        return back()->with('notice', __('បានលុបរួចរាល់។'));
    }
}
