package com.footballmanager.view.dto.player

import java.time.LocalDate
import java.util.UUID

data class PlayerProfileView(
    val id: UUID,
    val name: String,
    val birthday: LocalDate,
    val age: Int,
    val contract: PlayerContractView?,
)
