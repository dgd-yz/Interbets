package br.escola.interbets.auth

import br.escola.interbets.user.User
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

data class RegisterRequest(
    @field:NotBlank(message = "Informe o apelido")
    @field:Size(min = 2, max = 60, message = "Apelido: 2 a 60 letras")
    val name: String,

    @field:Pattern(regexp = "^[A-Za-z0-9_.]{3,30}$", message = "Usuário: 3 a 30 letras, números, _ ou .")
    val username: String,

    @field:Size(min = 6, max = 72, message = "Senha: 6 a 72 caracteres")
    val password: String,

    @field:NotBlank(message = "Informe o e-mail")
    @field:Email(message = "E-mail inválido")
    @field:Size(max = 120, message = "E-mail muito longo")
    val email: String? = null,

    @field:NotBlank(message = "Escolha a turma")
    @field:Pattern(regexp = SCHOOL_CLASS_REGEX, message = "Turma inválida")
    val schoolClass: String? = null,
)

/** Turmas aceitas: 1ª a 3ª série e público externo (guardadas pelo código). */
const val SCHOOL_CLASS_REGEX = "^(1A|1B|2C|2D|3A|3B|EXTERNO)$"

data class LoginRequest(
    @field:NotBlank val login: String,
    @field:NotBlank val password: String,
)

data class UpdateProfileRequest(
    @field:NotBlank(message = "Informe o apelido")
    @field:Size(min = 2, max = 60, message = "Apelido: 2 a 60 letras")
    val name: String,

    @field:NotBlank(message = "Escolha a turma")
    @field:Pattern(regexp = SCHOOL_CLASS_REGEX, message = "Turma inválida")
    val schoolClass: String? = null,
)

data class UserResponse(
    val id: Long,
    val name: String,
    val username: String,
    val email: String?,
    val schoolClass: String?,
    val avatarUrl: String?,
    val role: String,
)

fun User.toResponse() = UserResponse(
    id = id!!,
    name = name,
    username = username,
    email = email,
    schoolClass = schoolClass,
    avatarUrl = avatarPath?.let { "/uploads/$it" },
    role = role.name,
)
