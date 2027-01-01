package com.footballmanager.model.player.entity

import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.*
import java.util.concurrent.CopyOnWriteArraySet

data class Player(
    val id: UUID,
    val firstName: String,
    val lastName: String,
    val contracts: CopyOnWriteArraySet<UUID>,
    val birthday: LocalDate,
) {
    val name = "$lastName $firstName"

    fun age(currentDate: LocalDate): Int {
        return ChronoUnit.YEARS.between(birthday, currentDate).toInt()
    }
}
