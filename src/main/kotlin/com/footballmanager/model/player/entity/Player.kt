package com.footballmanager.model.player.entity

import com.footballmanager.model.tactic.role.TacticalRole
import com.footballmanager.model.tactic.role.TacticalRoleKnowledge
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
    val tacticalRoles: ConcurrentHashMap<TacticalRole, TacticalRoleKnowledge>,
    val ca: PlayerAbility,
    val pa: PlayerAbility,
) {
    val name = "$lastName $firstName"

    fun age(currentDate: LocalDate): Int {
        return ChronoUnit.YEARS.between(birthday, currentDate).toInt()
    }

    fun roleAbility(role: TacticalRole): PlayerAbility {
        val value = tacticalRoles[role]?.value
            ?.toDouble()
            ?.let { ((20 - it) / 2 + it) / 20 * ca.value  }?.toInt()
            ?: 0
        return PlayerAbility(value)
    }
}
