package com.footballmanager.model.season.repository

import com.footballmanager.model.season.entity.Season
import org.springframework.stereotype.Repository
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

@Repository
class SeasonRepository {
    private val seasons = ConcurrentHashMap<UUID, Season>()

    fun addSeason(season: Season) {
        seasons[season.id] = season
    }

    fun get(id: UUID): Season {
        return seasons[id]!!
    }

    fun getAllSeasonsByYear(year: Int): List<Season> {
        return seasons.values.filter { it.year == year }
    }

    fun getAllSeasons(): List<Season> {
        return seasons.values.toList()
    }

    fun findByClubAndYearRange(
        clubId: UUID,
        startYear: Int,
        endYear: Int,
    ): Collection<Season> {
        return seasons.values.filter {
            it.clubs.contains(clubId) && it.year in startYear..endYear
        }
    }
}