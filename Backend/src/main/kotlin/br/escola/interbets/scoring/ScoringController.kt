package br.escola.interbets.scoring

import br.escola.interbets.catalog.CatalogService
import br.escola.interbets.catalog.toDto
import jakarta.validation.Valid
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/admin")
class ScoringController(
    private val scoring: ScoringService,
    private val catalog: CatalogService,
) {
    @PutMapping("/games/{id}/result")
    fun setResult(@PathVariable id: Long, @RequestBody r: ResultRequest) =
        catalog.gameDtos(listOf(scoring.setResult(id, r))).first()

    @DeleteMapping("/games/{id}/result")
    fun clearResult(@PathVariable id: Long) = catalog.gameDtos(listOf(scoring.clearResult(id))).first()

    @GetMapping("/tournaments/{id}/scoring-rules")
    fun rules(@PathVariable id: Long) = scoring.rules(id).toDto()

    @PutMapping("/tournaments/{id}/scoring-rules")
    fun updateRules(@PathVariable id: Long, @Valid @RequestBody r: RulesDto) = scoring.updateRules(id, r)

    @PutMapping("/tournaments/{id}/awards")
    fun awards(@PathVariable id: Long, @RequestBody r: AwardsRequest) = scoring.setAwards(id, r).toDto()
}
