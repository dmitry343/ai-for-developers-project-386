<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\MeetingType;
use App\Scheduling\FreeSlots;
use App\Scheduling\ScheduleRules;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;

/**
 * GET /api/meeting-types/{meetingTypeId}/slots: operation `listSlots` of api/main.tsp.
 */
final class FreeSlotsController extends Controller
{
    public function __invoke(MeetingType $meetingType, ScheduleRules $rules): JsonResponse
    {
        $now = CarbonImmutable::now();
        // No cache: "now" is the moment of the request. Meetings do not exist yet, so nothing is busy.
        $slots = FreeSlots::compute($rules, $meetingType->duration_minutes, $now, busy: []);
        $window = $rules->bookingWindowAt($now);

        return response()->json([
            'slots' => array_map(static fn (CarbonImmutable $slot): string => $slot->toIso8601String(), $slots),
            'bookingWindow' => [
                'start' => $window->start->toIso8601String(),
                'end' => $window->end->toIso8601String(),
            ],
            'ownerTimeZone' => $rules->timeZone,
        ]);
    }
}
