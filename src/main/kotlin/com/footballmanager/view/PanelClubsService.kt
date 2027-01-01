package com.footballmanager.view

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.model.match.entity.Match
import com.footballmanager.model.match.repository.MatchRepository
import com.footballmanager.model.player.repository.ContractRepository
import com.footballmanager.model.player.repository.PlayerRepository
import com.footballmanager.model.schedule.repository.RoundRepository
import com.footballmanager.model.schedule.repository.ScheduleRepository
import com.footballmanager.model.season.repository.SeasonRepository
import com.footballmanager.model.tournament.repository.TournamentRepository
import com.footballmanager.view.dto.ClubInfoView
import com.footballmanager.view.dto.MatchOpponentView
import com.footballmanager.time.TimeContext
import com.footballmanager.view.dto.ClubScheduleView
import com.footballmanager.view.dto.ClubSquadView
import com.footballmanager.view.dto.MatchView
import com.footballmanager.view.dto.PlayerView
import org.springframework.stereotype.Service
import java.time.Duration
import java.time.temporal.ChronoUnit
import java.util.UUID

@Service
class PanelClubsService(
    private val clubRepository: ClubRepository,
    private val seasonRepository: SeasonRepository,
    private val timeContext: TimeContext,
    private val scheduleRepository: ScheduleRepository,
    private val roundRepository: RoundRepository,
    private val matchRepository: MatchRepository,
    private val tournamentRepository: TournamentRepository,
    private val contractRepository: ContractRepository,
    private val playerRepository: PlayerRepository,
) {
    fun getClubInfo(clubId: UUID): ClubInfoView {
        val club = clubRepository.getClub(clubId)
        val seasonYear = timeContext.getYear()
        val activeClubSeasons = seasonRepository.getAllSeasonsByYear(seasonYear)
            .filter { it.clubs.contains(clubId) }
        val activeClubSchedules = activeClubSeasons.map { scheduleRepository.get(it.schedule) }
        val matches = activeClubSchedules.asSequence()
            .flatMap { it.rounds }
            .flatMap { roundRepository.get(it).matches }
            .map { matchRepository.get(it) }
            .filter { it.isParticipant(clubId) }
            .sortedBy { it.date }.toList()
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
                val tournament = activeClubSeasons.first { s ->
                    scheduleRepository.get(s.schedule)
                        .rounds
                        .map { r -> roundRepository.get(r) }
                        .any { r -> r.matches.contains(it.id) }
                }.let { s -> tournamentRepository.get(s.tournament) }
                val opponent = clubRepository.getClub(it.getOpponent(clubId))
                MatchOpponentView(
                    opponentId = opponent.id,
                    opponentName = opponent.name,
                    ourGoals = it.getResultByTeam(clubId)?.scored,
                    opponentGoals = it.getResultByTeam(opponent.id)?.scored,
                    date = it.date,
                    tournamentId = tournament.id,
                    tournamentName = tournament.name,
                )
            }
        )
    }

    fun getClubSchedule(
        clubId: UUID,
        year: Int? = null,
    ): ClubScheduleView {
        val clubSeasons = seasonRepository.getAllSeasons().filter { it.clubs.contains(clubId) }
        val seasonYear = year ?: timeContext.getYear()
        val matches = clubSeasons
            .filter { it.year == seasonYear }
            .flatMap { season ->
                val tournament = tournamentRepository.get(season.tournament)
                val schedule = scheduleRepository.get(season.schedule)
                schedule.rounds
                    .flatMap { roundRepository.get(it).matches }
                    .map { matchRepository.get(it) }
                    .filter { it.isParticipant(clubId) }
                    .map { tournament to it }
            }
            .sortedBy { it.second.date }
        return ClubScheduleView(
            year = seasonYear,
            allYears = clubSeasons.map { it.year }.distinct().sorted(),
            matches = matches.map { (tournament, match) ->
                val opponent = clubRepository.getClub(match.getOpponent(clubId))
                MatchOpponentView(
                    opponentId = opponent.id,
                    opponentName = opponent.name,
                    ourGoals = match.getResultByTeam(clubId)?.scored,
                    opponentGoals = match.getResultByTeam(opponent.id)?.scored,
                    date = match.date,
                    tournamentId = tournament.id,
                    tournamentName = tournament.name,
                )
            }
        )
    }

    fun getClubSquad(clubId: UUID): ClubSquadView {
        val club = clubRepository.getClub(clubId)
        val players = playerRepository.get(club.players)
        val thisYear = timeContext.getDate()
        return ClubSquadView(
            players = players.map { player ->
                val contract = contractRepository.get(player.contract!!)
                PlayerView(
                    playerId = player.id,
                    name = player.name,
                    age = player.age(thisYear).toString(),
                    contractExpirationDate = contract.expirationDate.toString(),
                )
            }
        )
    }
}