<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Laravel\Passkeys\Actions\GenerateRegistrationOptions;
use Laravel\Passkeys\Actions\StorePasskey;
use Laravel\Passkeys\Http\Requests\PasskeyRegistrationRequest;
use Laravel\Passkeys\Support\WebAuthn;

/**
 * First-time flow: create the account and its passkey, then sign the user in.
 *
 * 1. POST /signup                  name + email, remembers the pending user in the session
 * 2. GET  /signup/passkey/options  WebAuthn creation options for that user
 * 3. POST /signup/passkey          verifies + stores the passkey, then logs in
 *
 * Steps 2 and 3 use the same request/response shapes as laravel/passkeys'
 * own registration routes, so the @laravel/passkeys JS client drives them.
 */
class PasskeySignupController extends Controller
{
    private const SESSION_KEY = 'signup.user_id';

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255'],
        ]);

        $user = User::firstWhere('email', $data['email']);

        if ($user?->hasPasskeysEnabled()) {
            throw ValidationException::withMessages([
                'email' => __('This email already has a passkey. Use "Sign in with passkey" instead.'),
            ]);
        }

        // New user, or one whose earlier sign-up stopped before a passkey was saved.
        $user ??= new User;
        $user->fill($data)->save();

        $request->session()->put(self::SESSION_KEY, $user->getKey());

        return response()->json(['status' => 'pending-passkey']);
    }

    public function options(Request $request, GenerateRegistrationOptions $generate): JsonResponse
    {
        $options = $generate($this->pendingUser($request));

        $request->session()->put('passkey.registration_options', WebAuthn::toJson($options));

        return response()->json([
            'options' => WebAuthn::toBrowserArray($options),
        ]);
    }

    public function storePasskey(PasskeyRegistrationRequest $request, StorePasskey $storePasskey): JsonResponse
    {
        $user = $this->pendingUser($request);

        $storePasskey(
            $user,
            $request->string('name')->toString(),
            $request->credential(),
            $request->registrationOptions(),
        );

        $request->session()->forget(self::SESSION_KEY);

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json(['redirect' => route('home')]);
    }

    /**
     * The user started in step 1 who doesn't have a passkey yet.
     */
    private function pendingUser(Request $request): User
    {
        $user = User::find($request->session()->get(self::SESSION_KEY));

        if (! $user || $user->hasPasskeysEnabled()) {
            $request->session()->forget(self::SESSION_KEY);

            throw ValidationException::withMessages([
                'credential' => __('Your sign-up session expired. Please try again.'),
            ]);
        }

        return $user;
    }
}
