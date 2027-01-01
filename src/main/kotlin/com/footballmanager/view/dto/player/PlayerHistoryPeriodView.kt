package com.footballmanager.view.dto.player

import java.util.UUID

data class PlayerHistoryPeriodView(
    val clubId: UUID,
    val clubName: String,
    val season: Int,
    val tournamentName: String,
    val tournamentId: UUID,
    val matchesFromStart: Int,
    val matchesFromBench: Int,
    val goals: Int,
    val assists: Int,
)