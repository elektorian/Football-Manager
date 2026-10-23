package com.footballmanager.panels.controller

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.panels.controller.dto.ClubInfoView
import org.springframework.stereotype.Service
import java.util.UUID

@Service
class PanelClubsService(
    private val clubRepository: ClubRepository,
) {
    fun getClubInfo(id: UUID): ClubInfoView {
        val club = clubRepository.getClub(id)
        return ClubInfoView(
            id = club.id,
            name = club.name,
        )
    }
}