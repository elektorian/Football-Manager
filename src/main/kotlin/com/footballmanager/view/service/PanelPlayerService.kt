package com.footballmanager.view.service

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.model.player.repository.ContractRepository
import com.footballmanager.model.player.repository.PlayerRepository
import com.footballmanager.time.TimeContext
import com.footballmanager.view.dto.player.PlayerContractView
import com.footballmanager.view.dto.player.PlayerProfileView
import org.springframework.stereotype.Service
import java.util.UUID

@Service
class PanelPlayerService(
    private val playerRepository: PlayerRepository,
    private val timeContext: TimeContext,
    private val contractRepository: ContractRepository,
    private val clubRepository: ClubRepository,
) {
    fun formProfile(playerId: UUID): PlayerProfileView {
        val player = playerRepository.get(playerId)
        val contract = player.contracts
            .lastOrNull()
            ?.let { contractRepository.get(it) }
            ?.let {
                val club = clubRepository.getClub(it.club)
                PlayerContractView(
                    clubId = it.club,
                    expirationDate = it.expirationDate,
                    clubName = club.name,
                )
            }
        return PlayerProfileView(
            id = playerId,
            name = player.name,
            birthday = player.birthday,
            age = player.age(timeContext.getDate()),
            contract = contract,
        )
    }
}