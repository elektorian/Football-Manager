package com.footballmanager.model.match.entity

import java.time.LocalDate
import java.util.UUID

data class Match(
    val id: UUID,
    val date: LocalDate,
    val homeTeam: UUID,
    val awayTeam: UUID,
    val round: UUID,
    @Volatile
    var result: MatchResult? = null,
    @Volatile
    var homeTeamSquad: MatchTeamSquad? = null,
    @Volatile
    var awayTeamSquad: MatchTeamSquad? = null,
) {
    fun isParticipant(teamId: UUID) = homeTeam == teamId || awayTeam == teamId

    fun isPlayerInResult(playerId: UUID): Boolean {
        if (this.result == null) return false
        if (homeTeamSquad!!.start.contains(playerId)) return true
        if (homeTeamSquad!!.bench.contains(playerId)) return true
        if (awayTeamSquad!!.start.contains(playerId)) return true
        if (awayTeamSquad!!.bench.contains(playerId)) return true
        return false
    }

    fun getOpponent(teamId: UUID): UUID {
        if (homeTeam == teamId) return awayTeam
        if (awayTeam == teamId) return homeTeam
        throw IllegalArgumentException("Team $teamId does not belong to match")
    }

    data class MatchTeamInfo(
        val teamId: UUID,
        val result: MatchTeamResult?,
        val squad: MatchTeamSquad?,
    )

    fun getTeamInfo(teamId: UUID): MatchTeamInfo {
        if (teamId == homeTeam) {
            return MatchTeamInfo(
                teamId = teamId,
                result = result?.homeTeamResult,
                squad = homeTeamSquad,
            )
        }
        if (awayTeam == teamId) {
            return MatchTeamInfo(
                teamId = teamId,
                result = result?.awayTeamResult,
                squad = awayTeamSquad,
            )
        }
        throw IllegalArgumentException("Team $teamId does not belong to match")
    }
}