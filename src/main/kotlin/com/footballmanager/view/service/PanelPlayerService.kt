package com.footballmanager.view.service

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.model.match.repository.MatchRepository
import com.footballmanager.model.player.repository.ContractRepository
import com.footballmanager.model.player.repository.PlayerRepository
import com.footballmanager.model.schedule.repository.RoundRepository
import com.footballmanager.model.schedule.repository.ScheduleRepository
import com.footballmanager.model.season.repository.SeasonRepository
import com.footballmanager.model.tournament.repository.TournamentRepository
import com.footballmanager.time.TimeContext
import com.footballmanager.view.dto.player.PlayerContractView
import com.footballmanager.view.dto.player.PlayerHistoryPeriodView
import com.footballmanager.view.dto.player.PlayerHistoryView
import com.footballmanager.view.dto.player.PlayerProfileView
import com.footballmanager.view.dto.player.enums.TacticalRoleKnowledge
import org.springframework.stereotype.Service
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

@Service
class PanelPlayerService(
    private val playerRepository: PlayerRepository,
    private val timeContext: TimeContext,
    private val contractRepository: ContractRepository,
    private val clubRepository: ClubRepository,
    private val seasonRepository: SeasonRepository,
    private val roundRepository: RoundRepository,
    private val matchRepository: MatchRepository,
    private val scheduleRepository: ScheduleRepository,
    private val tournamentRepository: TournamentRepository,
) {
    fun formProfile(playerId: UUID): PlayerProfileView {
        val player = playerRepository.get(playerId)
        val contract = player.contracts
            .lastOrNull()
            ?.let { contractRepository.get(it) }
            ?.let {
                val club = clubRepository.getClub(it.club)
                PlayerContractView(
                    clubId = it.club,
                    endYear = it.endYear,
                    clubName = club.name,
                )
            }
        val tacticalRoles = player.tacticalRoles
            .mapValues { TacticalRoleKnowledge.fromLevel(it.value) }
            .let { ConcurrentHashMap(it) }
        return PlayerProfileView(
            id = playerId,
            name = player.name,
            birthday = player.birthday,
            age = player.age(timeContext.getDate()),
            contract = contract,
            tacticalRoles = tacticalRoles,
        )
    }

    fun formHistory(playerId: UUID): PlayerHistoryView {
        val player = playerRepository.get(playerId)
        val contracts = contractRepository.get(player.contracts)
        val periods = contracts.flatMap { contract ->
            val seasons = seasonRepository.findByClubAndYearRange(
                clubId = contract.club,
                startYear = contract.startYear,
                endYear = contract.endYear,
            )
            seasons.map { season ->
                val schedule = scheduleRepository.get(season.schedule)
                val rounds = roundRepository.get(schedule.rounds)
                var matches = matchRepository.get(rounds.flatMap { it.matches })
                matches = matches.asSequence()
                    .filter { it.isParticipant(contract.club) }
                    .filter { it.isPlayerInResult(playerId) }
                    .toList()
                val club = clubRepository.getClub(contract.club)
                val tournament = tournamentRepository.get(season.tournament)
                val goals = matches.sumOf { it.getTeamInfo(club.id).result!!.goals[playerId] ?: 0 }
                val assists = matches.sumOf { it.getTeamInfo(club.id).result!!.assists[playerId] ?: 0 }
                val matchesFromStart = matches.filter { it.getTeamInfo(club.id).squad!!.start.contains(playerId) }.size
                val matchesFromBench = matches.filter { it.getTeamInfo(club.id).squad!!.bench.contains(playerId) }.size
                PlayerHistoryPeriodView(
                    clubId = club.id,
                    clubName = club.name,
                    tournamentId = tournament.id,
                    tournamentName = tournament.name,
                    season = season.year,
                    matchesFromStart = matchesFromStart,
                    matchesFromBench = matchesFromBench,
                    goals = goals,
                    assists = assists,
                )
            }
        }.sortedByDescending { it.season }
        return PlayerHistoryView(
            periods = periods,
            matchesSum = periods.sumOf { it.matchesFromStart },
            goalsSum = periods.sumOf { it.goals },
            assistsSum = periods.sumOf { it.assists },
        )
    }
}