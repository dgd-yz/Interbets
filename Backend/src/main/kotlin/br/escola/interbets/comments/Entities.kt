package br.escola.interbets.comments

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

enum class CommentStatus { VISIBLE, HIDDEN, DELETED }
enum class ReportReason { OFFENSIVE, BULLYING, SPAM, OTHER }
enum class ReportStatus { PENDING, RESOLVED, DISMISSED }

@Entity
@Table(name = "comments")
class Comment(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "game_id") var gameId: Long,
    @Column(name = "user_id") var userId: Long,
    @Column(name = "parent_id") var parentId: Long? = null,
    var body: String,
    @Enumerated(EnumType.STRING) var status: CommentStatus = CommentStatus.VISIBLE,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
)

@Entity
@Table(name = "reports")
class Report(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "comment_id") var commentId: Long,
    @Column(name = "reporter_id") var reporterId: Long,
    @Enumerated(EnumType.STRING) var reason: ReportReason,
    var details: String? = null,
    @Enumerated(EnumType.STRING) var status: ReportStatus = ReportStatus.PENDING,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
)
