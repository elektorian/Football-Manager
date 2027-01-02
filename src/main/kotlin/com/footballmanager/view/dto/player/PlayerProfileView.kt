package com.footballmanager.view.dto.player

import com.footballmanager.model.player.entity.PlayerAbility
import com.footballmanager.model.tactic.role.TacticalRole
import com.footballmanager.model.tactic.role.TacticalRoleKnowledge
import java.time.LocalDate
import java.util.*
import java.util.concurrent.ConcurrentHashMap

data class PlayerProfileView(
    val id: UUID,
    val name: String,
    val birthday: LocalDate,
    val age: Int,
    val contract: PlayerContractView?,
    val tacticalRolesAbility: Map<TacticalRole, PlayerAbility>,
    val tacticalRolesKnowledge: Map<TacticalRole, TacticalRoleKnowledge>,
)
