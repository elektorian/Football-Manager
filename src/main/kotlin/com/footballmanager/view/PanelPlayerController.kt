package com.footballmanager.view

import com.footballmanager.view.dto.player.PlayerHistoryView
import com.footballmanager.view.dto.player.PlayerProfileView
import com.footballmanager.view.service.PanelPlayerService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/panel/player")
class PanelPlayerController(
    private val panelPlayerService: PanelPlayerService,
) {
    @GetMapping("/{id}/profile")
    fun profile(@PathVariable("id") playerId: UUID): PlayerProfileView {
        return panelPlayerService.formProfile(playerId)
    }

    @GetMapping("/{id}/history")
    fun history(@PathVariable("id") playerId: UUID): PlayerHistoryView {
        return panelPlayerService.formHistory(playerId)
    }
}