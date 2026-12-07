<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\MeetingTypeResource;
use App\Models\MeetingType;
use Illuminate\Http\JsonResponse;

/**
 * Meeting type operations of api/main.tsp.
 */
final class MeetingTypeController extends Controller
{
    /**
     * GET /api/meeting-types: operation `listMeetingTypes`, the catalog in creation order.
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'items' => MeetingTypeResource::collection(MeetingType::inCatalogOrder()->get()),
        ], options: JSON_UNESCAPED_UNICODE);
    }

    /**
     * GET /api/meeting-types/{meetingTypeId}: operation `getMeetingType`. An unknown id of any format is 404.
     */
    public function show(MeetingType $meetingType): JsonResponse
    {
        // resolve(): the contract's MeetingType is the body itself, without the resource's `data` wrapper.
        return response()->json((new MeetingTypeResource($meetingType))->resolve(), options: JSON_UNESCAPED_UNICODE);
    }
}
