package com.footballmanager.model.match

import com.footballmanager.model.club.repository.ClubRepository
import com.footballmanager.model.match.entity.Match
import com.footballmanager.model.match.entity.MatchResult
import com.footballmanager.model.match.entity.MatchTeamResult
import com.footballmanager.model.match.entity.MatchTeamSquad
import com.footballmanager.model.player.repository.ContractRepository
import org.springframework.stereotype.Component
import java.util.UUID
import kotlin.collections.ArrayDeque
import kotlin.collections.List
import kotlin.collections.map
import kotlin.collections.plus
import kotlin.collections.random
import kotlin.collections.shuffle
import kotlin.random.Random

@Component
class MatchResultCalculator(
    private val clubRepository: ClubRepository,
    private val contractRepository: ContractRepository,
) {
    fun calculate(match: Match): MatchResult {
        if (match.homeTeamSquad == null) {
            prepareSquad(match.homeTeam, match)
        }
        if (match.awayTeamSquad == null) {
            prepareSquad(match.awayTeam, match)
        }

        val homeScored = Random.nextInt(0, 4)
        val awayScored = Random.nextInt(0, 4)
        val homeTeamResult = formTeamResult(
            scored = homeScored,
            match = match,
            clubId = match.homeTeam,
        )
        val awayTeamResult = formTeamResult(
            scored = awayScored,
            match = match,
            clubId = match.awayTeam,
        )
        val matchResult = MatchResult(
            homeTeamResult = homeTeamResult,
            awayTeamResult = awayTeamResult,
        )
        match.result = matchResult
        return matchResult
    }

    private fun formTeamResult(
        scored: Int,
        match: Match,
        clubId: UUID,
    ): MatchTeamResult {
        val squad = match.getTeamInfo(clubId).squad!!
        val whoPlayed = squad.start + squad.bench
        return MatchTeamResult(
            clubId = clubId,
            scored = scored,
            goals = (0..scored).map { whoPlayed.random() }.groupingBy { it }.eachCount(),
            assists = (0..scored / 2).map { whoPlayed.random() }.groupingBy { it }.eachCount(),
        )
    }

    private fun prepareSquad(
        clubId: UUID,
        match: Match,
    ) {
        val club = clubRepository.getClub(clubId)
        val contracts = contractRepository.get(club.contracts)
        val players = ArrayDeque(contracts.map { it.player })
        val start = List(11) { players.removeFirst() }
        players.shuffle()
        val bench = List(5) { players.removeFirst() }
        val squad = MatchTeamSquad(
            start = start,
            bench = bench,
        )
        if (match.homeTeam == clubId) {
            match.homeTeamSquad = squad
        } else {
            match.awayTeamSquad = squad
        }
    }
}