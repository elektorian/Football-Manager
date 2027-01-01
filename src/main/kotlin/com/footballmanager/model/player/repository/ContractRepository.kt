package com.footballmanager.model.player.repository

import com.footballmanager.model.player.entity.Contract
import org.springframework.stereotype.Repository
import java.util.*
import java.util.concurrent.ConcurrentHashMap

@Repository
class ContractRepository {
    private val contracts = ConcurrentHashMap<UUID, Contract>()

    fun addContract(contract: Contract) {
        contracts[contract.id] = contract
    }

    fun get(id: UUID): Contract {
        return contracts[id]!!
    }

    fun get(ids: Collection<UUID>): Collection<Contract> {
        return ids.map { contracts[it]!! }
    }
}