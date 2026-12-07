<?php

declare(strict_types=1);

use App\Http\ApiErrorRenderer;
use App\Scheduling\SlotUnavailable;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {})
    ->withExceptions(function (Exceptions $exceptions): void {
        // Under /api every error is the contract's Error JSON, whatever the Accept header.
        $exceptions->render(new ApiErrorRenderer);
        // A taken slot is an expected answer (409), not a failure worth a log entry.
        $exceptions->dontReport(SlotUnavailable::class);
    })->create();
