package com.footballmanager.view.dto

import java.time.LocalDate
import java.util.UUID

data class MatchView(
    val matchId: UUID,
    val homeTeamId: UUID,
    val homeTeamName: String,
    val awayTeamId: UUID,
    val awayTeamName: String,
    val homeTeamScore : Int?,
    val awayTeamScore : Int?,
    val date: LocalDate,
    val tournamentId: UUID,
    val tournamentName: String,
)
