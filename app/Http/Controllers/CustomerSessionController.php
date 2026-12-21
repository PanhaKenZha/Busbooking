<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

/**
 * Travellers sign in on the website, either on the sign-in page or inside
 * the checkout so the places they chose are kept.
 */
class CustomerSessionController extends Controller
{
    public function create(): View
    {
        return view('account.login');
    }

    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'max:255'],
        ]);
        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => __('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។')]);
        }
        $request->session()->regenerate();

        return self::signedIn($request, $request->user());
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('home');
    }

    /**
     * The checkout gets the traveller's details and a fresh form token as
     * JSON; the sign-in page goes back to where the traveller came from.
     */
    public static function signedIn(Request $request, User $user): JsonResponse|RedirectResponse
    {
        if ($request->expectsJson()) {
            return response()->json([
                'user' => ['name' => $user->name, 'email' => $user->email, 'phone' => $user->phone],
                'token' => csrf_token(),
            ]);
        }

        return redirect()->intended(route('home'));
    }
}
