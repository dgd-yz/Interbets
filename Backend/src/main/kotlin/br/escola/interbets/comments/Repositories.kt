package br.escola.interbets.comments

import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import java.time.Instant

interface CommentRepository : JpaRepository<Comment, Long> {
    fun findByGameIdOrderByCreatedAtAsc(gameId: Long, page: Pageable): List<Comment>
    fun countByUserIdAndCreatedAtAfter(userId: Long, after: Instant): Long
}

interface ReportRepository : JpaRepository<Report, Long> {
    fun existsByCommentIdAndReporterId(commentId: Long, reporterId: Long): Boolean
    fun findByReporterIdAndCommentIdIn(reporterId: Long, commentIds: Collection<Long>): List<Report>
    fun findByStatusOrderByCreatedAtDesc(status: ReportStatus): List<Report>
    fun findByCommentIdAndStatus(commentId: Long, status: ReportStatus): List<Report>
    fun countByCommentIdAndStatus(commentId: Long, status: ReportStatus): Long
    fun countByStatus(status: ReportStatus): Long
}
