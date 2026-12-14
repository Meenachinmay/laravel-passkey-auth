<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasskeyRemovalController;
use App\Http\Controllers\Auth\PasskeySignupController;
use App\Http\Controllers\HomeController;
use Illuminate\Support\Facades\Route;

/*
| Passkey sign-in (GET /passkeys/login/options, POST /passkeys/login) is
| registered by the laravel/passkeys package. See config/passkeys.php.
*/

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');

    Route::middleware('throttle:passkeys')->group(function () {
        // First visit: create an account + passkey
        Route::post('/signup', [PasskeySignupController::class, 'store'])->name('signup');
        Route::get('/signup/passkey/options', [PasskeySignupController::class, 'options'])->name('signup.passkey-options');
        Route::post('/signup/passkey', [PasskeySignupController::class, 'storePasskey'])->name('signup.passkey');

        // Remove a passkey (verify it first)
        Route::get('/passkeys/remove/options', [PasskeyRemovalController::class, 'options'])->name('passkey.remove-options');
        Route::post('/passkeys/remove', [PasskeyRemovalController::class, 'destroy'])->name('passkey.remove');
    });
});

Route::middleware('auth')->group(function () {
    Route::get('/', HomeController::class)->name('home');
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');
});
