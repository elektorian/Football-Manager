package com.footballmanager.model.match.entity

import java.util.UUID

data class MatchTeamSquad(
    val start: Collection<UUID>,
    val bench: Collection<UUID>,
)
