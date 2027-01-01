package com.footballmanager.view

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.model.match.repository.MatchRepository
import com.footballmanager.model.schedule.repository.RoundRepository
import com.footballmanager.model.schedule.repository.ScheduleRepository
import com.footballmanager.model.season.repository.SeasonRepository
import com.footballmanager.model.tournament.repository.TournamentRepository
import com.footballmanager.view.dto.MatchView
import com.footballmanager.view.dto.ScheduleView
import org.springframework.stereotype.Service
import java.util.UUID

@Service
class PanelTournamentsService(
    private val tournamentRepository: TournamentRepository,
    private val seasonRepository: SeasonRepository,
    private val scheduleRepository: ScheduleRepository,
    private val roundRepository: RoundRepository,
    private val matchRepository: MatchRepository,
    private val clubRepository: ClubRepository,
) {
    fun getScheduleView(
        tournament: UUID,
        year: Int? = null,
        stage: Int? = null,
    ): ScheduleView {
        val tournament = tournamentRepository.get(tournament)
        val seasons = tournament.seasons.map { seasonRepository.get(it) }
        val season = if (year != null) seasons.single { it.year == year } else seasons.maxBy { it.year }
        val schedule = scheduleRepository.get(season.schedule)
        val rounds = schedule.rounds.map { roundRepository.get(it) }
        val round = if (stage != null) {
            rounds.single { it.stage == stage }
        } else {
            val roundsSorted = rounds.sortedByDescending { it.stage }
            roundsSorted.find { r -> r.matches.any { matchRepository.get(it).result != null } } ?: roundsSorted.last()
        }
        val matches = round.matches.map { matchRepository.get(it) }
        return ScheduleView(
            selectedYear = season.year,
            allYears = seasons.map { it.year }.sorted(),
            selectedRound = round.stage,
            allRounds = rounds.map { it.stage }.sorted(),
            matches = matches.map {
                val homeClub = clubRepository.getClub(it.homeTeam)
                val awayClub = clubRepository.getClub(it.awayTeam)
                MatchView(
                    matchId = it.id,
                    homeTeamId = homeClub.id,
                    homeTeamName = homeClub.name,
                    awayTeamId = awayClub.id,
                    awayTeamName = awayClub.name,
                    date = it.date,
                    homeTeamScore = it.result?.homeTeamResult?.scored,
                    awayTeamScore = it.result?.awayTeamResult?.scored,
                    tournamentId = tournament.id,
                    tournamentName = tournament.name,
                )
            }
        )
    }
}