package pk.eon.updater

import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider

class UpdaterFileProvider : FileProvider()

/** The update finished downloading: offer "tap to install" in the notification shade. */
class DownloadDoneReceiver : BroadcastReceiver() {
  override fun onReceive(ctx: Context, intent: Intent) {
    try {
      val id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
      val p = Updater.prefs(ctx)
      if (id < 0 || id != p.getLong("id", -2L)) return // not our download
      if (Updater.status(ctx, id)["status"] == "done") Updater.postReady(ctx)
    } catch (_: Throwable) {}
  }
}

/** The new version replaced this one: say so, then clean up the downloaded file. */
class UpdatedReceiver : BroadcastReceiver() {
  override fun onReceive(ctx: Context, intent: Intent) {
    try {
      if (intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
      Updater.postUpdated(ctx)
      Updater.clear(ctx)
    } catch (_: Throwable) {}
  }
}
