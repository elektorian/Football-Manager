package com.footballmanager.model.player

import com.footballmanager.model.player.entity.Contract
import com.footballmanager.model.player.entity.Player
import com.footballmanager.model.player.entity.PlayerAbility
import com.footballmanager.model.player.repository.ContractRepository
import com.footballmanager.model.player.repository.PlayerRepository
import com.footballmanager.model.tactic.role.TacticalRole
import com.footballmanager.model.tactic.role.TacticalRoleKnowledge
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet

@Service
class PlayerService(
    private val playerRepository: PlayerRepository,
    private val contractRepository: ContractRepository,
) {
    fun createPlayer(
        id: UUID,
        firstName: String,
        lastName: String,
        birthDate: LocalDate,
        contract: Contract,
        tacticalRoles: ConcurrentHashMap<TacticalRole, TacticalRoleKnowledge>,
        ca: PlayerAbility,
        pa: PlayerAbility,
    ): Player {
        val player = Player(
            id = id,
            firstName = firstName,
            lastName = lastName,
            contracts = CopyOnWriteArraySet<UUID>().apply { add(contract.id) },
            birthday = birthDate,
            tacticalRoles = tacticalRoles,
            ca = ca,
            pa = pa,
        )
        contractRepository.addContract(contract)
        playerRepository.addPlayer(player)
        return player
    }
}