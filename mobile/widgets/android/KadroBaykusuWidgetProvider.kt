package com.kadrobaykusu.app.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.kadrobaykusu.app.MainActivity
import com.kadrobaykusu.app.R
import org.json.JSONObject

/**
 * Kadro Baykuşu Android Ana Ekran & Kilit Ekranı (Keyguard) AppWidget Sağlayıcısı.
 * Uygulamanın AsyncStorage / SharedPreferences köprüsünden canlı KPSS özetini okuyarak gösterir.
 */
class KadroBaykusuWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId)
        }
    }

    companion object {
        fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val prefs = context.getSharedPreferences("KadroBaykusuWidgetPrefs", Context.MODE_PRIVATE)
            val rawJson = prefs.getString("snapshot", null)

            var matchingCount = 17
            var microCount = 5
            var urgentText = "Sağlık Bak. VHKİ • Son 2 gün!"
            var trackedText = "Yedek & Süreç Avcısı Aktif"

            if (!rawJson.isNullOrEmpty()) {
                try {
                    val obj = JSONObject(rawJson)
                    matchingCount = obj.optInt("matchingCount", 17)
                    microCount = obj.optInt("microQuotaCount", 5)
                    val urgent = obj.optJSONObject("urgentJob")
                    if (urgent != null) {
                        urgentText = "${urgent.optString("institutionShort")} • Son ${urgent.optInt("daysLeft")} gün!"
                    }
                    val tracked = obj.optJSONObject("trackedSummary")
                    if (tracked != null) {
                        trackedText = tracked.optString("headline", trackedText)
                    }
                } catch (_: Exception) {}
            }

            val views = RemoteViews(context.packageName, R.layout.widget_kadro_baykusu)
            views.setTextViewText(R.id.widget_matching_count, "$matchingCount Uygun İlan")
            views.setTextViewText(R.id.widget_micro_badge, "💎 $microCount Mikro Kontenjan")
            views.setTextViewText(R.id.widget_urgent_line, urgentText)
            views.setTextViewText(R.id.widget_tracked_line, trackedText)

            val launchIntent = Intent(context, MainActivity::class.java)
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
