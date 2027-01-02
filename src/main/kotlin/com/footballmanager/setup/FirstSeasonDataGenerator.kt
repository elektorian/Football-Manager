package com.footballmanager.setup

import com.footballmanager.model.club.ClubService
import com.footballmanager.model.club.entity.Club
import com.footballmanager.model.player.PlayerService
import com.footballmanager.model.player.entity.Contract
import com.footballmanager.model.player.entity.Player
import com.footballmanager.model.player.entity.PlayerAbility
import com.footballmanager.model.season.SeasonService
import com.footballmanager.model.season.entity.Season
import com.footballmanager.model.tactic.role.TacticalRole
import com.footballmanager.model.tactic.role.TacticalRoleKnowledge
import com.footballmanager.model.tournament.TournamentService
import com.footballmanager.model.tournament.entity.Tournament
import com.footballmanager.time.TimeContext
import com.footballmanager.utils.nextNumber
import jakarta.annotation.PostConstruct
import org.springframework.stereotype.Component
import java.time.LocalDate
import java.util.*
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet
import kotlin.random.Random

@Component
class FirstSeasonDataGenerator(
    private val tournamentService: TournamentService,
    private val seasonService: SeasonService,
    private val clubService: ClubService,
    private val playerService: PlayerService,
    private val timeContext: TimeContext,
) {
    @PostConstruct
    fun setup() {
        val rpl = createLeague()
        val rplClubs = createClubs()
        createSeason(
            tournament = rpl,
            clubs = rplClubs,
        )
    }

    private fun createLeague(): Tournament {
        val tournament = tournamentService.createTournament(
            id = UUID.fromString("de124c17-15e1-4e72-80a9-c4fb22d8b5f9"),
            name = "Russian Premier League",
            size = 16,
        )
        return tournament
    }

    private fun createClubs(): Collection<Club> {
        val zenit = createClub("Zenit")
        val spartak = createClub("Spartak Mosckow")
        val krasnodar = createClub("Krasnodar")
        val dinamo = createClub("Dinamo Moscow")
        val rostov = createClub("Rostov")
        val rubin = createClub("Rubin")
        val arsenal = createClub("Arsenal Tula")
        val sochi = createClub("Sochi")
        val terek = createClub("Terek")
        val ufa = createClub("Ufa")
        val ural = createClub("Ural")
        val tambov = createClub("Tambov")
        val lokomotive = createClub("Lokomotiv Moscow")
        val kryljaSovetov = createClub("Krylja Sovetov")
        val cska = createClub("CSKA")
        val khimki = createClub("Orenburg")
        return listOf(
            zenit,
            spartak,
            krasnodar,
            dinamo,
            rostov,
            sochi,
            terek,
            rubin,
            kryljaSovetov,
            khimki,
            cska,
            arsenal,
            ufa,
            ural,
            tambov,
            lokomotive,
        )
    }

    private fun createClub(name: String): Club {
        val clubId = UUID.randomUUID()
        val contracts = TacticalRole.entries.let { it + it }.sorted().mapTo(CopyOnWriteArraySet()) { role ->
            generatePlayer(
                club = clubId,
                lastName = "$role-${Random.nextInt(10)}",
                role = role,
            ).contracts.last()
        }
        val club = clubService.createClub(
            id = clubId,
            name = name,
            contracts = contracts,
        )
        return club
    }

    private fun createSeason(
        tournament: Tournament,
        clubs: Collection<Club>,
    ): Season {
        val season = seasonService.createSeason(
            year = 2019,
            clubs = clubs.map { it.id },
            tournament = tournament.id,
        )
        return season
    }

    private fun generatePlayer(
        club: UUID,
        lastName: String,
        role: TacticalRole,
    ): Player {
        val playerId = UUID.randomUUID()
        val contract = Contract(
            id = UUID.randomUUID(),
            player = playerId,
            club = club,
            startYear = timeContext.getYear(),
            endYear = timeContext.getYear().plus(10),
        )
        val roles = mapOf(
            role to TacticalRoleKnowledge(20),
            (TacticalRole.entries - role).random() to TacticalRoleKnowledge(Random.nextNumber(20)),
        ).let { ConcurrentHashMap(it) }
        val pa = Random.nextNumber(50, 200)
        val player = playerService.createPlayer(
            id = playerId,
            contract = contract,
            firstName = "Ivan",
            lastName = lastName,
            birthDate = LocalDate.now().minusYears(20),
            tacticalRoles = roles,
            ca = PlayerAbility(Random.nextNumber(pa)),
            pa = PlayerAbility(pa),
        )
        return player
    }
}