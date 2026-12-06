package com.daoshi.watchfacestudio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class LiveNotificationContentTest {
    @Test fun meituanIslandWorksWithRedactedStandardFields() {
        val content = LiveNotificationContent.parse("com.sankuai.meituan", "VIVO_SUPERX_TAG", "", "") { group, key ->
            if (group == "shortInfos" && key == "coreInfoShort") "骑手已取餐" else ""
        } ?: error("An active island should be forwarded")
        assertTrue(content.meituanIsland)
        assertEquals("骑手已取餐", content.title)
        assertEquals("外卖", content.badge)
    }

    @Test fun emptyIslandUsesRegularNotificationFilter() {
        val result = LiveNotificationContent.parse("com.sankuai.meituan", "VIVO_SUPERX_TAG", "", "预计 5 分钟送达") { _, _ -> "" }
        assertEquals("分钟", result?.badge)
        assertEquals(false, result?.meituanIsland)
        assertNull(LiveNotificationContent.parse("com.sankuai.meituan", "promo", "折扣", "优惠券") { _, _ -> "骑手已取餐" })
    }
}
