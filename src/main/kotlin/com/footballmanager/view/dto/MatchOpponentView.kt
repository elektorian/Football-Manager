package com.footballmanager.view.dto

import java.time.LocalDate
import java.util.UUID

data class MatchOpponentView(
    val opponentId: UUID,
    val opponentName: String,
    val ourGoals: Int?,
    val opponentGoals: Int?,
    val date: LocalDate,
    val tournamentId: UUID,
    val tournamentName: String,
)
