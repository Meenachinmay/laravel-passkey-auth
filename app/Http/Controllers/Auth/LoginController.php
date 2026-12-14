<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    /**
     * Show the passkey login screen.
     *
     * Signing in itself is handled by laravel/passkeys
     * (GET /passkeys/login/options + POST /passkeys/login).
     */
    public function create(): Response
    {
        return Inertia::render('auth/login');
    }

    /**
     * Log the user out and send them back to the login screen.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('status', 'signed-out');
    }
}
