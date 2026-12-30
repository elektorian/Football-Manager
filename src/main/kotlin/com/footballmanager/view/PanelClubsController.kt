package com.footballmanager.view

import com.footballmanager.view.dto.ClubInfoView
import com.footballmanager.view.dto.ClubScheduleView
import com.footballmanager.view.dto.ClubSquadView
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/panels/clubs")
class PanelClubsController(
    private val panelClubsService: PanelClubsService,
) {
    @GetMapping("/{id}")
    fun getClub(@PathVariable("id") clubId: UUID): ClubInfoView {
        return panelClubsService.getClubInfo(clubId)
    }

    @GetMapping("/{id}/schedule")
    fun getClubSchedule(
        @PathVariable("id") clubId: UUID,
        @RequestParam year: Int? = null,
    ): ClubScheduleView {
        return panelClubsService.getClubSchedule(clubId, year)
    }

    @GetMapping("/{id}/squad")
    fun getClubSquad(@PathVariable("id") clubId: UUID): ClubSquadView {
        return panelClubsService.getClubSquad(clubId)
    }
}