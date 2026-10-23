package com.footballmanager.panels.controller

import com.footballmanager.panels.controller.dto.ClubInfoView
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/panels/clubs")
class PanelClubsController(
    private val panelClubsService: PanelClubsService
) {
    @GetMapping("/{id}")
    fun getClub(@PathVariable("id") clubId: UUID): ClubInfoView {
        return panelClubsService.getClubInfo(clubId)
    }
}