package com.footballmanager.view.dto

import java.util.UUID

data class ClubInfoView(
    val id: UUID,
    val name: String,
    val recentMatches: List<MatchOpponentView>,
)
