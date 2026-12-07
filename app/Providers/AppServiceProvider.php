<?php

namespace App\Providers;

use Illuminate\Support\Facades\Blade;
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
        // @assetv('js/app.js') — asset URL versioned by the file's modified time.
        // Stays the same until the file changes, so browsers can cache it and
        // wire:navigate does not treat it as a new asset on every page.
        Blade::directive('assetv', function ($path) {
            return "<?php echo e(asset({$path}) . '?v=' . @filemtime(public_path({$path}))); ?>";
        });
    }
}
