package com.footballmanager.utils

import kotlin.random.Random

fun Random.nextNumber(until: Int): Int {
    return nextInt(until + 1)
}

fun Random.nextNumber(start: Int, until: Int): Int {
    return nextInt(start, until + 1)
}
