package com.footballmanager.model.tactic.role

class TacticalRoleKnowledge {
    val value: Int
    constructor(value: Int) {
        require(value in 0..20)
        this.value = value
    }
}
