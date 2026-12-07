<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Meeting;
use App\Scheduling\ScheduleRules;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Model `Meeting` of api/main.tsp: moments with the offset of the owner time zone.
 *
 * @mixin Meeting
 */
final class MeetingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $timeZone = app(ScheduleRules::class)->timeZone;

        return [
            'id' => $this->id,
            'meetingType' => [
                'id' => $this->meetingType->id,
                'name' => $this->meetingType->name,
            ],
            'start' => $this->starts_at->setTimezone($timeZone)->toIso8601String(),
            'end' => $this->ends_at->setTimezone($timeZone)->toIso8601String(),
            'guestName' => $this->guest_name,
            'guestEmail' => $this->guest_email,
            'guestComment' => $this->guest_comment,
        ];
    }
}
