package com.footballmanager.view.dto.player

import com.footballmanager.model.tactic.role.TacticalRole
import com.footballmanager.view.dto.player.enums.TacticalRoleKnowledge
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

data class PlayerProfileView(
    val id: UUID,
    val name: String,
    val birthday: LocalDate,
    val age: Int,
    val contract: PlayerContractView?,
    val tacticalRoles: ConcurrentHashMap<TacticalRole, TacticalRoleKnowledge>,
)
