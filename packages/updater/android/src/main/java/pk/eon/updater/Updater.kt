package pk.eon.updater

import android.app.DownloadManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import androidx.core.app.NotificationCompat
import androidx.core.content.FileProvider
import java.io.File

/** Shared helpers. Every entry point catches everything: the updater must never crash the app. */
internal object Updater {
  const val APK_MIME = "application/vnd.android.package-archive"
  const val FILE_NAME = "eon-update.apk"
  private const val CHANNEL = "eon_app_updates"
  private const val NOTIFY_READY = 71001
  private const val NOTIFY_DONE = 71002

  fun prefs(ctx: Context) = ctx.getSharedPreferences("eon_updater", Context.MODE_PRIVATE)
  fun dm(ctx: Context) = ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
  fun file(ctx: Context): File? = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)?.let { File(it, FILE_NAME) }

  fun installIntent(ctx: Context): Intent? {
    val f = file(ctx) ?: return null
    if (!f.exists() || f.length() == 0L) return null
    val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.eonupdater", f)
    return Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, APK_MIME)
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
  }

  private fun channel(ctx: Context) {
    if (Build.VERSION.SDK_INT >= 26) {
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (nm.getNotificationChannel(CHANNEL) == null)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "App updates", NotificationManager.IMPORTANCE_DEFAULT))
    }
  }

  private fun post(ctx: Context, id: Int, title: String, body: String, tap: Intent?) {
    try {
      channel(ctx)
      val b = NotificationCompat.Builder(ctx, CHANNEL)
        .setSmallIcon(android.R.drawable.stat_sys_download_done)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setAutoCancel(true)
      if (tap != null) {
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
        b.setContentIntent(PendingIntent.getActivity(ctx, id, tap, flags))
      }
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.notify(id, b.build())
    } catch (_: Throwable) {}
  }

  fun cancelReady(ctx: Context) {
    try { (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(NOTIFY_READY) } catch (_: Throwable) {}
  }

  fun postReady(ctx: Context) {
    val p = prefs(ctx)
    post(ctx, NOTIFY_READY, p.getString("readyTitle", null) ?: "Update ready", p.getString("readyBody", null) ?: "Tap to install the new version.", installIntent(ctx))
  }

  fun postUpdated(ctx: Context) {
    val p = prefs(ctx)
    val title = p.getString("doneTitle", null) ?: return // only after an update started from inside the app
    val body = p.getString("doneBody", null) ?: ""
    post(ctx, NOTIFY_DONE, title, body, ctx.packageManager.getLaunchIntentForPackage(ctx.packageName))
  }

  /** Forget the finished update and free the space. */
  fun clear(ctx: Context) {
    try { cancelReady(ctx) } catch (_: Throwable) {}
    try { file(ctx)?.delete() } catch (_: Throwable) {}
    prefs(ctx).edit().clear().apply()
  }

  /** "pending" | "running" | "paused" | "done" | "failed" | "missing" for the saved download. */
  fun status(ctx: Context, id: Long): Map<String, Any?> {
    if (id < 0) return mapOf("status" to "missing", "done" to 0.0, "total" to 0.0)
    dm(ctx).query(DownloadManager.Query().setFilterById(id))?.use { c ->
      if (c.moveToFirst()) {
        val st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
        val done = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)).toDouble()
        val total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)).toDouble()
        val s = when (st) {
          DownloadManager.STATUS_PENDING -> "pending"
          DownloadManager.STATUS_RUNNING -> "running"
          DownloadManager.STATUS_PAUSED -> "paused"
          DownloadManager.STATUS_SUCCESSFUL -> if (file(ctx)?.exists() == true) "done" else "missing"
          else -> "failed"
        }
        return mapOf("status" to s, "done" to done, "total" to total)
      }
    }
    return mapOf("status" to "missing", "done" to 0.0, "total" to 0.0)
  }

  fun start(ctx: Context, url: String, build: Int, texts: Map<String, String>): Long {
    val p = prefs(ctx)
    val old = p.getLong("id", -1L)
    if (old >= 0) try { dm(ctx).remove(old) } catch (_: Throwable) {}
    try { file(ctx)?.delete() } catch (_: Throwable) {}
    cancelReady(ctx)
    val req = DownloadManager.Request(Uri.parse(url))
      .setTitle(texts["downloadTitle"] ?: "Downloading update")
      .setDescription(texts["downloadBody"] ?: "")
      .setMimeType(APK_MIME)
      .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
      .setDestinationInExternalFilesDir(ctx, Environment.DIRECTORY_DOWNLOADS, FILE_NAME)
      .setAllowedOverMetered(true)
      .setAllowedOverRoaming(true)
    val id = dm(ctx).enqueue(req)
    val e = p.edit().clear().putLong("id", id).putInt("build", build)
    for ((k, v) in texts) e.putString(k, v)
    e.apply()
    return id
  }
}
