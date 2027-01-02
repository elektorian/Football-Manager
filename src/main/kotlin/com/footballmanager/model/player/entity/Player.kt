package com.footballmanager.model.player.entity

import com.footballmanager.model.tactic.role.TacticalRole
import com.footballmanager.view.dto.player.enums.TacticalRoleKnowledge
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.*
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet

data class Player(
    val id: UUID,
    val firstName: String,
    val lastName: String,
    val contracts: CopyOnWriteArraySet<UUID>,
    val birthday: LocalDate,
    val tacticalRoles: ConcurrentHashMap<TacticalRole, Int>,
    val ca: Int,
    val pa: Int,
) {
    val name = "$lastName $firstName"

    fun age(currentDate: LocalDate): Int {
        return ChronoUnit.YEARS.between(birthday, currentDate).toInt()
    }

    fun roleAbility(role: TacticalRole): Int {
        return tacticalRoles[role]?.toDouble()?.let { ((20 - it) / 2 + it) / 20 * ca  }?.toInt() ?: 0
    }
}
