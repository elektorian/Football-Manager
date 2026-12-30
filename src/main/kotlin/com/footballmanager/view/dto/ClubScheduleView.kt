package com.footballmanager.view.dto

data class ClubScheduleView(
    val year: Int,
    val allYears: List<Int>,
    val matches: List<MatchOpponentView>,
)