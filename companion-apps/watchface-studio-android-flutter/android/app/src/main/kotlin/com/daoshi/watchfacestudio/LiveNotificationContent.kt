package com.daoshi.watchfacestudio

internal object LiveNotificationContent {
    const val MEITUAN = "com.sankuai.meituan"
    const val ISLAND_TAG = "VIVO_SUPERX_TAG"
    private val keywords = Regex("距离|分钟|送达|到达|取件码|车牌")

    data class Content(val title: String, val subtitle: String, val badge: String, val meituanIsland: Boolean)

    fun parse(packageName: String, tag: String?, title: String, text: String, read: (String, String) -> String): Content? {
        if (packageName == MEITUAN && tag == ISLAND_TAG) {
            val headline = read("baseInfos", "title").ifBlank { read("shortInfos", "coreInfoShort") }
            val detail = read("baseInfos", "content").ifBlank { read("shortInfos", "describeShort") }
            val capsule = read("capsule", "content")
            if (headline.isNotBlank() || detail.isNotBlank() || capsule.isNotBlank()) {
                val islandTitle = headline.ifBlank { title.ifBlank { "美团外卖" } }
                val islandDetail = detail.ifBlank { capsule.ifBlank { text } }
                val badge = keywords.find("$islandTitle $islandDetail $capsule")?.value ?: "外卖"
                return Content(islandTitle, islandDetail, badge, true)
            }
        }
        val badge = keywords.find("$title $text")?.value ?: return null
        return Content(title, text, badge, false)
    }
}
