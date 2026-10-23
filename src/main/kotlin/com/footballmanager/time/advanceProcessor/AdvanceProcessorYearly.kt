package com.footballmanager.time.advanceProcessor

import com.footballmanager.time.TimeContext
import com.footballmanager.time.TimeShiftProcessor
import com.footballmanager.time.enumeration.TimePosition
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.stereotype.Component
import java.time.LocalDateTime
import java.time.Month

@Component
@ConditionalOnProperty(
    name = ["app.advance-mod"],
    havingValue = "yearly",
    matchIfMissing = true,
)
class AdvanceProcessorYearly(
    private val timeContext: TimeContext,
    private val timeShiftProcessor: TimeShiftProcessor,
): AdvanceProcessor {
    override fun advance(): LocalDateTime {
        while (true) {
            timeShiftProcessor.processTimeShift()
            val time = timeContext.getTimestamp()
            if (time.month == Month.JUNE && time.dayOfMonth == 29 && time.hour == TimePosition.MORNING.hour) {
                break
            }
        }
        return timeContext.getTimestamp()
    }
}
