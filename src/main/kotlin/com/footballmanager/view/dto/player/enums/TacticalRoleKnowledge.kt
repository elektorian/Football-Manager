package com.footballmanager.view.dto.player.enums

enum class TacticalRoleKnowledge(
    val startsWith: Int,
) {
    AWFUL(0),
    BAD(5),
    MEDIUM(10),
    GOOD(15),
    GREAT(19),
    ;

    companion object {
        fun fromLevel(level: Int): TacticalRoleKnowledge {
            if (level > 20) throw IllegalArgumentException("Level can't be greater than 20")
            if (level < 0) throw IllegalArgumentException("Level can't be smaller than 0")
            return entries.last { it.startsWith <= level }
        }
    }
}