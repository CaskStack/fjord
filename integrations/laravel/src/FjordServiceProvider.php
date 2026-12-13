<?php

namespace CaskStack\Fjord;

use Illuminate\Support\ServiceProvider;

final class FjordServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        $this->loadViewsFrom(__DIR__.'/../resources/views', 'fjord');
    }
}
