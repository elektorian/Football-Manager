package com.footballmanager.time.advanceProcessor

import com.footballmanager.messages.MessageService
import com.footballmanager.time.TimeContext
import com.footballmanager.time.TimeShiftProcessor
import com.footballmanager.time.enumeration.TimePosition
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.stereotype.Component
import java.time.LocalDateTime

@Component
@ConditionalOnProperty(
    name = ["app.advance-mod"],
    havingValue = "default",
    matchIfMissing = true,
)
class AdvanceProcessorDefault(
    private val timeContext: TimeContext,
    private val timeShiftProcessor: TimeShiftProcessor,
    private val messageService: MessageService,
): AdvanceProcessor {
    override fun advance(): LocalDateTime {
        while (!messageService.hasUnread()) {
            timeShiftProcessor.processTimeShift()
            if (timeContext.isHour(TimePosition.MORNING)) {
                break
            }
        }
        return timeContext.getTimestamp()
    }
}
