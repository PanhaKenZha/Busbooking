<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\View;

class AdminSessionController extends Controller
{
    public function create(Request $request): View|RedirectResponse
    {
        if ($request->user()?->can('manage-tickets')) {
            return to_route($request->is('admin/*') ? 'legacy.admin.tickets' : 'admin.tickets');
        }

        return view('admin.login');
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'max:255'],
        ]);
        if (! Auth::attempt($credentials + ['is_admin' => true])) {
            return back()->withErrors(['email' => __('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។')])->onlyInput('email');
        }
        $request->session()->regenerate();

        return to_route($request->is('admin/*') ? 'legacy.admin.tickets' : 'admin.tickets');
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route($request->is('admin/*') ? 'legacy.login' : 'login');
    }
}
