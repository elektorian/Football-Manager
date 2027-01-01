package com.footballmanager.model.player.entity

import java.util.UUID

data class Contract(
    val id: UUID,
    val player: UUID,
    val club: UUID,
    val startYear: Int,
    val endYear: Int,
)
