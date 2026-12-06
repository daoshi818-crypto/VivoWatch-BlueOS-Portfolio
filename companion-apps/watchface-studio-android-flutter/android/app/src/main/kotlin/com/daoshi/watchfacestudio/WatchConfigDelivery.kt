package com.daoshi.watchfacestudio

/** Tracks one manual apply. `now` is monotonic time in milliseconds. */
internal class WatchConfigDelivery {
    enum class State(val message: String?) {
        IDLE(null), SENDING("正在发送配置"), WAITING("等待表盘确认"), APPLIED("表盘已应用"),
        REJECTED("表盘应用失败"), TIMED_OUT("表盘未确认 · 可重试"), NOT_SENT("配置已保存 · 未确认送达")
    }

    companion object {
        const val ACK_TIMEOUT_MS = 15_000L
        const val RESULT_VISIBLE_MS = 30_000L
    }

    private var requestId: String? = null
    private var state = State.IDLE
    private var deadline = 0L

    @Synchronized fun begin(id: String, now: Long) {
        requestId = id
        state = State.SENDING
        deadline = now + ACK_TIMEOUT_MS
    }

    @Synchronized fun transportResult(id: String, accepted: Boolean, now: Long) {
        if (snapshot(now) != State.SENDING || requestId != id) return
        if (accepted) state = State.WAITING
        else finish(State.NOT_SENT, now)
    }

    @Synchronized fun acknowledge(id: String, ok: Boolean, now: Long): Boolean {
        if (pendingId(now) != id) return false
        finish(if (ok) State.APPLIED else State.REJECTED, now)
        return true
    }

    @Synchronized fun pendingId(now: Long): String? {
        val current = snapshot(now)
        return requestId.takeIf { current == State.SENDING || current == State.WAITING }
    }

    @Synchronized fun snapshot(now: Long): State {
        if (state != State.IDLE && now >= deadline) {
            if (state == State.SENDING || state == State.WAITING) finish(State.TIMED_OUT, deadline)
            if (now >= deadline) reset()
        }
        return state
    }

    @Synchronized fun reset() {
        state = State.IDLE
        requestId = null
        deadline = 0
    }

    private fun finish(result: State, now: Long) {
        state = result
        requestId = null
        deadline = now + RESULT_VISIBLE_MS
    }
}
