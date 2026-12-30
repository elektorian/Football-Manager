package com.footballmanager.panels.controller

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.model.match.entity.Match
import com.footballmanager.model.match.repository.MatchRepository
import com.footballmanager.model.schedule.repository.RoundRepository
import com.footballmanager.model.schedule.repository.ScheduleRepository
import com.footballmanager.model.season.repository.SeasonRepository
import com.footballmanager.panels.controller.dto.ClubInfoView
import com.footballmanager.panels.controller.dto.MatchOpponentView
import com.footballmanager.time.TimeContext
import org.springframework.stereotype.Service
import java.util.UUID

@Service
class PanelClubsService(
    private val clubRepository: ClubRepository,
    private val seasonRepository: SeasonRepository,
    private val timeContext: TimeContext,
    private val scheduleRepository: ScheduleRepository,
    private val roundRepository: RoundRepository,
    private val matchRepository: MatchRepository,
) {
    fun getClubInfo(clubId: UUID): ClubInfoView {
        val club = clubRepository.getClub(clubId)
        val date = timeContext.getDate()
        val seasonYear = if (date.monthValue >= 7) date.year else date.year - 1
        val activeClubSeasons = seasonRepository.getAllSeasonsByYear(seasonYear)
            .filter { it.clubs.contains(clubId) }
        val activeClubSchedules = activeClubSeasons.map { scheduleRepository.get(it.schedule) }
        val matches = activeClubSchedules.flatMap { it.rounds }
            .flatMap { roundRepository.get(it).matches }
            .map { matchRepository.get(it) }
            .filter { it.isParticipant(clubId) }
            .sortedBy { it.date }
        val (passed, nonPassed) = matches.partition { it.result != null }

        val recentMatches = mutableListOf<Match>()
        val recentPassedMatches = passed.takeLast(5)
        recentMatches.addAll(recentPassedMatches)
        if (recentPassedMatches.size < 5) {
            recentMatches.addAll(nonPassed.take(5 - recentPassedMatches.size))
        }
        return ClubInfoView(
            id = clubId,
            name = club.name,
            recentMatches = recentMatches.map {
                val opponent = clubRepository.getClub(it.getOpponent(clubId))
                MatchOpponentView(
                    opponentName = opponent.name,
                    ourGoals = it.getResultByTeam(clubId)?.scored,
                    opponentGoals = it.getResultByTeam(opponent.id)?.scored,
                    date = it.date,
                )
            }
        )
    }
}