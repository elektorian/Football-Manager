package com.footballmanager.time

import com.footballmanager.messages.MessageProducer
import com.footballmanager.model.match.MatchResultCalculator
import com.footballmanager.model.match.repository.MatchRepository
import com.footballmanager.setup.NextSeasonPreparator
import com.footballmanager.time.enumeration.TimePosition
import org.springframework.stereotype.Component
import java.time.Month

@Component
class TimeShiftProcessor(
    private val timeContext: TimeContext,
    private val matchRepository: MatchRepository,
    private val matchResultCalculator: MatchResultCalculator,
    private val messageProducer: MessageProducer,
    private val nextSeasonPreparator: NextSeasonPreparator,
) {
    fun processTimeShift() {
        val time = TimePosition.findByHour(timeContext.getTimestamp().hour)
        when (time) {
            TimePosition.MORNING -> processMorning()
            TimePosition.PRE_MATCH -> processPreMatch()
            TimePosition.POST_MATCH -> processPostMatch()
            TimePosition.EVENING -> processEvening()
            else -> throw IllegalStateException("Unknown time position")
        }
    }

    private fun processMorning() {
        val current = timeContext.getTimestamp()
        val next = current.withHour(TimePosition.PRE_MATCH.hour)
        timeContext.setCurrentTime(next)
    }

    private fun processPreMatch() {
        val todayMatches = matchRepository.getMatches(timeContext.getDate())
        messageProducer.registerMessageOverviewMessage(todayMatches)

        val current = timeContext.getTimestamp()
        val next = current.withHour(TimePosition.POST_MATCH.hour)
        timeContext.setCurrentTime(next)
    }

    private fun processPostMatch() {
        val todayMatches = matchRepository.getMatches(timeContext.getDate())
        todayMatches.forEach { matchResultCalculator.calculate(it) }
        messageProducer.registerMessageOverviewMessage(todayMatches)

        val current = timeContext.getTimestamp()
        val next = current.withHour(TimePosition.EVENING.hour)
        timeContext.setCurrentTime(next)
    }

    private fun processEvening() {
        val current = timeContext.getTimestamp()
        val next = current.plusDays(1).withHour(TimePosition.MORNING.hour)
        if (next.month == Month.JULY && next.dayOfMonth == 1) {
            nextSeasonPreparator.prepare()
        }
        timeContext.setCurrentTime(next)
    }
}