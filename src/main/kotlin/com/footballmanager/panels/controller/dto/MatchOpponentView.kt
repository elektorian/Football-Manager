package com.footballmanager.panels.controller.dto

import java.time.LocalDate

data class MatchOpponentView(
    val opponentName: String,
    val ourGoals: Int?,
    val opponentGoals: Int?,
    val date: LocalDate,
)
