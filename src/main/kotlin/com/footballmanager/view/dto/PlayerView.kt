package com.footballmanager.view.dto

import java.util.UUID

data class PlayerView(
    val playerId: UUID,
    val name: String,
    val age: String,
    val contractExpirationDate: String,
)
