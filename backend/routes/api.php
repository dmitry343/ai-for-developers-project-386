<?php

declare(strict_types=1);

use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

// Every route here follows the contract in api/main.tsp.
Route::get('/health', HealthController::class)->name('api.health');
