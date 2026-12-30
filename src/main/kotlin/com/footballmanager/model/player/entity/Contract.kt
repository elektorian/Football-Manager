package com.footballmanager.model.player.entity

import java.time.LocalDate
import java.util.UUID

data class Contract(
    val id: UUID,
    val player: UUID,
    val club: UUID,
    val expirationDate: LocalDate,
)
