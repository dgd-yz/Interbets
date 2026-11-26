package br.escola.interbets.auth

import br.escola.interbets.user.UserRepository
import jakarta.validation.Valid
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile

@RestController
@RequestMapping("/api/me")
class MeController(
    private val currentUser: CurrentUser,
    private val images: ImageStorage,
) {

    @GetMapping
    fun me(@AuthenticationPrincipal jwt: Jwt): UserResponse = currentUser.require(jwt).toResponse()

    @PatchMapping
    @Transactional
    fun update(@AuthenticationPrincipal jwt: Jwt, @Valid @RequestBody req: UpdateProfileRequest): UserResponse {
        val user = currentUser.require(jwt)
        user.name = req.name.trim()
        user.schoolClass = req.schoolClass!!.trim().uppercase()
        return user.toResponse()
    }

    @PostMapping("/avatar")
    @Transactional
    fun avatar(@AuthenticationPrincipal jwt: Jwt, @RequestPart("file") file: MultipartFile): UserResponse {
        val user = currentUser.require(jwt)
        val newPath = images.save("avatars", file)
        images.delete(user.avatarPath)
        user.avatarPath = newPath
        return user.toResponse()
    }
}
