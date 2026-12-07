<?php

declare(strict_types=1);

use App\Http\Controllers\HealthController;
use App\Http\Controllers\MeetingTypeController;
use Illuminate\Support\Facades\Route;

// Every route here follows the contract in api/main.tsp. Errors are rendered by App\Http\ApiErrorRenderer.
Route::get('/health', HealthController::class)->name('api.health');

Route::get('/meeting-types', [MeetingTypeController::class, 'index'])->name('api.meeting-types.index');
