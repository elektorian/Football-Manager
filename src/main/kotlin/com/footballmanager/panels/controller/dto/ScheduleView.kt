package com.footballmanager.panels.controller.dto

data class ScheduleView(
    val matches: List<MatchView>,
    val selectedYear: Int,
    val allYears: List<Int>,
    val selectedRound: Int,
    val allRounds: List<Int>,
)