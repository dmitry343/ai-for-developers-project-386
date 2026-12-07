<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\CreateMeetingRequest;
use App\Http\Resources\MeetingResource;
use App\Models\Meeting;
use App\Models\MeetingType;
use App\Scheduling\MeetingBooking;
use App\Scheduling\ScheduleRules;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Meeting operations of api/main.tsp.
 */
final class MeetingController extends Controller
{
    /**
     * GET /api/meetings: operation `listMeetings`, the owner's Предстоящие встречи. Neither the booking window
     * nor the meeting type limit the list; a meeting in progress stays until its end.
     */
    public function index(Request $request, ScheduleRules $rules): JsonResponse
    {
        $meetings = Meeting::upcomingAt(CarbonImmutable::now())->get();

        return response()->json([
            'items' => $meetings->map(static fn (Meeting $meeting): array => (new MeetingResource($meeting))->resolve($request))->all(),
            'ownerTimeZone' => $rules->timeZone,
        ], options: JSON_UNESCAPED_UNICODE);
    }

    /**
     * POST /api/meeting-types/{meetingTypeId}/meetings: operation `createMeeting`, the Бронирование.
     * A start that is not a free slot right now is a 409 `slot_unavailable` (App\Http\ApiErrorRenderer).
     */
    public function store(CreateMeetingRequest $request, MeetingType $meetingType, MeetingBooking $booking): JsonResponse
    {
        $meeting = $booking->book(
            $meetingType,
            $request->start(),
            $request->guestName(),
            $request->guestEmail(),
            $request->guestComment(),
        );

        return response()->json(
            (new MeetingResource($meeting))->resolve($request),
            status: 201,
            options: JSON_UNESCAPED_UNICODE,
        );
    }
}
