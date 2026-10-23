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
) {
    fun isParticipant(teamId: UUID) = homeTeam == teamId || awayTeam == teamId

    fun getOpponent(teamId: UUID): UUID {
        if (homeTeam == teamId) return awayTeam
        if (awayTeam == teamId) return homeTeam
        throw IllegalArgumentException("Team $teamId does not belong to match")
    }

    fun getResultByTeam(teamId: UUID): MatchTeamResult? {
        if (homeTeam == teamId) return result?.homeTeamResult
        if (awayTeam == teamId) return result?.awayTeamResult
        throw IllegalArgumentException("Team $teamId does not belong to match")
    }
}