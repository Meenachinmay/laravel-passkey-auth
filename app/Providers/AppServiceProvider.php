<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Every passkey ceremony is two requests (fetch options, then submit),
        // so this allows ~15 sign-in / sign-up / removal attempts per minute per IP.
        RateLimiter::for('passkeys', fn (Request $request) => Limit::perMinute(30)->by($request->ip()));
    }
}
