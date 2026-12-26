// AI Native 05. Pure Kotlin/JVM. Independent of Compose and networking.
enum class Stage { REVIEW, READY, UNKNOWN, DONE }
data class Update(val task: String, val seq: Int, val draft: Int, val stage: Stage)

data class Screen(
    val task: String = "T6",
    val after: Int = 0,
    val high: Int = 0,
    val draft: Int = 0,
    val stage: Stage? = null,
    val withdrawn: Boolean = false,
    val cancelPending: Boolean = false,
) {
    val mayReview: Boolean
        get() = stage == Stage.REVIEW && high == 0 && !withdrawn && !cancelPending
}

fun receive(s: Screen, event: Update, snapshot: Boolean = false): Screen {
    if (event.task != s.task || event.seq <= s.after) return s
    check(s.stage != Stage.DONE) { "new event after terminal state" }
    if (snapshot) {
        if (event.seq < s.high) return s
    } else if (s.high != 0 || event.seq != s.after + 1) {
        return s.copy(high = maxOf(s.high, event.seq))
    }
    check(event.draft >= s.draft) { "draft revision went backwards" }
    // The server cannot implicitly clear a local correction or acknowledge a local request.
    return s.copy(after = event.seq, high = 0, draft = event.draft, stage = event.stage)
}

fun main() {
    val review = receive(Screen(), Update("T6", 7, 2, Stage.REVIEW), snapshot = true)
    check(review.mayReview)
    check(receive(review, Update("other", 8, 2, Stage.READY)) == review)
    check(receive(review, Update("T6", 6, 1, Stage.REVIEW)) == review)
    val gap = receive(review, Update("T6", 9, 2, Stage.UNKNOWN))
    check(gap.after == 7 && gap.high == 9 && !gap.mayReview)
    val late = receive(gap, Update("T6", 8, 2, Stage.READY))
    check(late == gap)
    check(receive(late, Update("T6", 8, 2, Stage.READY), snapshot = true) == gap)
    val corrected = gap.copy(withdrawn = true, cancelPending = true)
    val synced = receive(corrected, Update("T6", 9, 2, Stage.UNKNOWN), snapshot = true)
    check(synced.high == 0 && synced.after == 9)
    check(synced.withdrawn && synced.cancelPending && !synced.mayReview)
    val end = receive(synced, Update("T6", 11, 2, Stage.DONE), snapshot = true)
    check(end.stage == Stage.DONE && end.cancelPending)
    check(runCatching { receive(end, Update("T6", 13, 2, Stage.UNKNOWN)) }.isFailure)
    println("T6: after=7, high=9 -> after=9, high=0 -> DONE 11")
}
