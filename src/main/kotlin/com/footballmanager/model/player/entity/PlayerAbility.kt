package com.footballmanager.model.player.entity

class PlayerAbility {
    val value: Int
    constructor(value: Int) {
        require(value in 0..200)
        this.value = value
    }
}