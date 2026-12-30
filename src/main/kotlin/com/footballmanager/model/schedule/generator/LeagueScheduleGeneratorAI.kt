package com.footballmanager.model.schedule.generator

import com.footballmanager.model.match.MatchService
import com.footballmanager.model.schedule.RoundService
import com.footballmanager.model.schedule.ScheduleService
import com.footballmanager.model.schedule.entity.Round
import com.footballmanager.model.schedule.entity.Schedule
import org.springframework.context.annotation.Primary
import org.springframework.stereotype.Component
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.temporal.TemporalAdjusters
import java.util.UUID
import kotlin.random.Random

@Component
@Primary
class LeagueScheduleGeneratorAI(
    private val scheduleService: ScheduleService,
    private val roundService: RoundService,
    private val matchService: MatchService,
) : LeagueScheduleGenerator {

    override fun generateLeagueSchedule(
        clubs: List<UUID>,
        seasonId: UUID,
        year: Int,
    ): Schedule {
        require(clubs.size >= 4 && clubs.size % 2 == 0) {
            "Number of clubs must be even and at least 4, got: ${clubs.size}"
        }

        val totalRounds = 2 * (clubs.size - 1)
        val roundWeekends = selectWeekends(
            available = generateWeekends(
                startDate = LocalDate.of(year, 7, 10),
                endDate = LocalDate.of(year + 1, 5, 21),
            ),
            roundsNeeded = totalRounds,
        )

        // Shuffle team order and home/away orientation so every generated season has a unique
        // calendar while preserving the home/away alternation guarantees of the circle method.
        val shuffledClubs = clubs.shuffled()
        val flipHomeAdvantage = Random.nextBoolean()
        val firstHalf = generateFirstHalfPairings(shuffledClubs, flipHomeAdvantage)
        val secondHalf = generateSecondHalfPairings(firstHalf)
        val allPairings = firstHalf + secondHalf

        val scheduleId = UUID.randomUUID()
        val rounds = mutableListOf<Round>()

        allPairings.forEachIndexed { index, pairing ->
            val weekend = roundWeekends[index]
            val roundId = UUID.randomUUID()
            val shuffledPairing = pairing.shuffled()
            val saturdayMatchCount = shuffledPairing.size / 2
            val saturdayPairs = shuffledPairing.take(saturdayMatchCount)
            val sundayPairs = shuffledPairing.drop(saturdayMatchCount)

            val matches = saturdayPairs.map { (home, away) ->
                matchService.create(
                    id = UUID.randomUUID(),
                    date = weekend.saturday,
                    homeTeam = home,
                    awayTeam = away,
                    round = roundId,
                )
            } + sundayPairs.map { (home, away) ->
                matchService.create(
                    id = UUID.randomUUID(),
                    date = weekend.sunday,
                    homeTeam = home,
                    awayTeam = away,
                    round = roundId,
                )
            }

            val round = roundService.createRound(
                id = roundId,
                stage = index + 1,
                matches = matches.map { it.id },
                schedule = scheduleId,
            )
            rounds.add(round)
        }

        return scheduleService.createSchedule(
            id = scheduleId,
            rounds = rounds.map { it.id },
            season = seasonId,
        )
    }

    private fun generateWeekends(startDate: LocalDate, endDate: LocalDate): List<WeekendDates> {
        var saturday = startDate.with(TemporalAdjusters.nextOrSame(DayOfWeek.SATURDAY))
        val weekends = mutableListOf<WeekendDates>()

        while (!saturday.plusDays(1).isAfter(endDate)) {
            weekends.add(WeekendDates(saturday = saturday, sunday = saturday.plusDays(1)))
            saturday = saturday.plusWeeks(1)
        }

        return weekends
    }

    private fun selectWeekends(available: List<WeekendDates>, roundsNeeded: Int): List<WeekendDates> {
        require(available.size >= roundsNeeded) {
            "Not enough weekends between ${available.firstOrNull()?.saturday ?: "N/A"} and " +
                "${available.lastOrNull()?.sunday ?: "N/A"} for $roundsNeeded rounds " +
                "(found ${available.size})"
        }

        if (roundsNeeded == 1) return listOf(available.first())

        return (0 until roundsNeeded).map { index ->
            val availableIndex = (index.toLong() * (available.size - 1) / (roundsNeeded - 1)).toInt()
            available[availableIndex]
        }
    }

    private fun generateFirstHalfPairings(
        clubs: List<UUID>,
        flipHomeAdvantage: Boolean,
    ): List<List<Pair<UUID, UUID>>> {
        val n = clubs.size
        val fixedTeam = clubs[0]
        val rotating = clubs.subList(1, n).toMutableList()
        val rounds = mutableListOf<List<Pair<UUID, UUID>>>()

        for (roundIndex in 0 until n - 1) {
            val pairing = mutableListOf<Pair<UUID, UUID>>()
            pairing.add(
                orientPair(
                    first = fixedTeam,
                    second = rotating[0],
                    roundIndex = roundIndex,
                    pairIndex = 0,
                    flipHomeAdvantage = flipHomeAdvantage,
                ),
            )

            for (pairIndex in 1 until n / 2) {
                pairing.add(
                    orientPair(
                        first = rotating[pairIndex],
                        second = rotating[n - 1 - pairIndex],
                        roundIndex = roundIndex,
                        pairIndex = pairIndex,
                        flipHomeAdvantage = flipHomeAdvantage,
                    ),
                )
            }

            rounds.add(pairing.toList())

            val firstRotating = rotating.removeAt(0)
            rotating.add(firstRotating)
        }

        return rounds
    }

    private fun orientPair(
        first: UUID,
        second: UUID,
        roundIndex: Int,
        pairIndex: Int,
        flipHomeAdvantage: Boolean,
    ): Pair<UUID, UUID> {
        val swapSides = if (pairIndex == 0) {
            roundIndex % 2 == 0
        } else {
            pairIndex % 2 == 0
        }
        val finalSwap = swapSides != flipHomeAdvantage
        return if (finalSwap) second to first else first to second
    }

    private fun generateSecondHalfPairings(
        firstHalf: List<List<Pair<UUID, UUID>>>,
    ): List<List<Pair<UUID, UUID>>> {
        // Reverse order keeps home/away form alternating. Shifting the reversed order by two
        // rounds avoids mirror symmetry: return legs never land in symmetric rounds, and there
        // is no immediate rematch between the last first-half round and first second-half round.
        val reversedRounds = firstHalf.asReversed()
        val shift = SECOND_HALF_ROTATION % reversedRounds.size
        val shiftedRounds = reversedRounds.takeLast(shift) + reversedRounds.dropLast(shift)

        return shiftedRounds.map { round ->
            round.map { (home, away) -> away to home }
        }
    }

    private companion object {
        const val SECOND_HALF_ROTATION = 2
    }

    private data class WeekendDates(
        val saturday: LocalDate,
        val sunday: LocalDate,
    )
}
