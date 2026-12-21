<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View;

/**
 * A traveller creates an account to book, keep their tickets together and
 * check out faster next time.
 */
class RegisteredCustomerController extends Controller
{
    public function create(): View
    {
        return view('account.register');
    }

    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:254', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9 ()-]{8,20}$/'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);
        $user = User::query()->create($data);
        Auth::login($user, remember: true);
        $request->session()->regenerate();

        return CustomerSessionController::signedIn($request, $user);
    }
}
