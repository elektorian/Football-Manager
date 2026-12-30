package com.footballmanager.model.player.entity

import java.time.LocalDate
import java.util.UUID

data class Player(
    val id: UUID,
    val firstName: String,
    val lastName: String,
    val contract: UUID?,
    val birthday: LocalDate,
) {
    val name = "$lastName $firstName"
}
