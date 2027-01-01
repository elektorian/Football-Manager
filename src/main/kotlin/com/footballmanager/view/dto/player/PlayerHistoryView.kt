package com.footballmanager.view.dto.player

data class PlayerHistoryView(
    val periods: Collection<PlayerHistoryPeriodView>,
    val matchesSum: Int,
    val goalsSum: Int,
    val assistsSum: Int,
)
