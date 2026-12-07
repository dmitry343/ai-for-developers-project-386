<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\CreateMeetingRequest;
use App\Http\Resources\MeetingResource;
use App\Models\MeetingType;
use App\Scheduling\MeetingBooking;
use Illuminate\Http\JsonResponse;

/**
 * Meeting operations of api/main.tsp.
 */
final class MeetingController extends Controller
{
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
