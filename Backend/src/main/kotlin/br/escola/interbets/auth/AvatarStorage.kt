package br.escola.interbets.auth

import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Component
import org.springframework.web.multipart.MultipartFile
import org.springframework.web.server.ResponseStatusException
import java.nio.file.Files
import java.nio.file.Path
import java.util.UUID

/** Salva imagens enviadas no volume de uploads e devolve o caminho relativo. */
@Component
class ImageStorage(@Value("\${app.uploads-dir}") uploadsDir: String) {
    private val root: Path = Path.of(uploadsDir).toAbsolutePath().normalize()

    fun save(folder: String, file: MultipartFile): String {
        if (file.isEmpty || file.size > MAX_BYTES) bad("Imagem de até 2 MB")
        val bytes = file.bytes
        val ext = detectExtension(bytes) ?: bad("Use PNG, JPG ou WEBP")
        val dir = root.resolve(folder).normalize()
        Files.createDirectories(dir)
        val name = "${UUID.randomUUID()}.$ext"
        Files.write(dir.resolve(name), bytes)
        return "$folder/$name"
    }

    fun delete(relativePath: String?) {
        if (relativePath == null) return
        val target = root.resolve(relativePath).normalize()
        if (target.startsWith(root)) Files.deleteIfExists(target)
    }

    private fun detectExtension(b: ByteArray): String? = when {
        b.size > 8 && b[0] == 0x89.toByte() && b[1] == 'P'.code.toByte() && b[2] == 'N'.code.toByte() && b[3] == 'G'.code.toByte() -> "png"
        b.size > 3 && b[0] == 0xFF.toByte() && b[1] == 0xD8.toByte() && b[2] == 0xFF.toByte() -> "jpg"
        b.size > 12 && String(b, 0, 4, Charsets.US_ASCII) == "RIFF" && String(b, 8, 4, Charsets.US_ASCII) == "WEBP" -> "webp"
        else -> null
    }

    private fun bad(msg: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, msg)

    companion object {
        const val MAX_BYTES = 2L * 1024 * 1024
    }
}
