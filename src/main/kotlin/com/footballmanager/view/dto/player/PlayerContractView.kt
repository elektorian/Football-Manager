package com.footballmanager.view.dto.player

import java.time.LocalDate
import java.util.UUID

data class PlayerContractView(
    val clubId: UUID,
    val clubName: String,
    val expirationDate: LocalDate,
)
