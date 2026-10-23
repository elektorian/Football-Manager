package com.footballmanager.time.advanceProcessor

import java.time.LocalDateTime

interface AdvanceProcessor {
    fun advance(): LocalDateTime
}