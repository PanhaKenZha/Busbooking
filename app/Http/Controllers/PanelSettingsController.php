<?php

namespace App\Http\Controllers;

use App\PaymentMethod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class PanelSettingsController extends Controller
{
    public function index(Request $request): View
    {
        $payments = $request->routeIs('panel.payments');
        $totals = $payments ? DB::table('bookings')->whereNull('cancelled_at')
            ->selectRaw('payment, count(*) as tickets, count(paid_at) as paid, sum(case when paid_at is not null then fare - discount else 0 end) as amount')
            ->groupBy('payment')->get()->keyBy('payment') : collect();

        return view('admin.settings', compact('payments', 'totals'));
    }

    public function payments(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'methods' => ['required', 'array', 'min:1'],
            'methods.*' => ['required', 'string', 'distinct', Rule::enum(PaymentMethod::class)],
        ]);
        DB::table('panel_settings')->where('id', 1)->update(['methods' => json_encode(array_values($data['methods']), JSON_THROW_ON_ERROR)]);

        return back()->with('notice', __('បានរក្សាទុកវិធីបង់ប្រាក់។'));
    }

    public function branding(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'brand' => ['required', 'string', 'max:40'],
            'color' => ['required', 'string', 'regex:/^#[a-fA-F0-9]{6}$/'],
            'logo' => ['nullable', 'file', 'max:256', 'image', 'mimes:png,jpg,jpeg,webp', 'dimensions:max_width=1024,max_height=1024'],
            'reset_logo' => ['sometimes', 'boolean'],
        ]);
        $changes = ['brand' => $data['brand'], 'color' => $data['color']];
        if ($file = $request->file('logo')) {
            $changes['logo'] = 'data:'.$file->getMimeType().';base64,'.base64_encode($file->get());
        } elseif ($request->boolean('reset_logo')) {
            $changes['logo'] = null;
        }
        DB::table('panel_settings')->where('id', 1)->update($changes);

        return back()->with('notice', __('បានរក្សាទុករូបសញ្ញា និងពណ៌។'));
    }
}
