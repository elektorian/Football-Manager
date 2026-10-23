package com.footballmanager.setup

import com.footballmanager.model.season.SeasonService
import com.footballmanager.model.season.repository.SeasonRepository
import com.footballmanager.model.tournament.repository.TournamentRepository
import com.footballmanager.time.TimeContext
import org.springframework.stereotype.Component

@Component
class NextSeasonPreparator(
    private val tournamentRepository: TournamentRepository,
    private val seasonService: SeasonService,
    private val timeContext: TimeContext,
    private val seasonRepository: SeasonRepository,
) {
    fun prepare() {
        val tournaments = tournamentRepository.getAll()
        val nextYear = timeContext.getTimestamp().year
        tournaments.forEach { tournament ->
            val lastSeason = seasonRepository.get(tournament.seasons.last())
            seasonService.createSeason(
                year = nextYear,
                tournament = tournament.id,
                clubs = lastSeason.clubs,
            )
        }
    }
}