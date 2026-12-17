package pk.eon.updater

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.pm.PackageInfoCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class EonUpdaterModule : Module() {
  private val ctx: Context get() = appContext.reactContext ?: throw IllegalStateException("no context")

  override fun definition() = ModuleDefinition {
    Name("EonUpdater")

    /** The installed versionCode (= release build number). */
    Function("installedBuild") {
      PackageInfoCompat.getLongVersionCode(ctx.packageManager.getPackageInfo(ctx.packageName, 0)).toDouble()
    }

    /** Starts the background download (system notification shows the progress bar). */
    Function("start") { url: String, build: Int, texts: Map<String, String> ->
      Updater.start(ctx, url, build, texts).toDouble()
    }

    /** The download in progress or finished, if any: { id, build, status, done, total }. */
    Function("current") {
      val p = Updater.prefs(ctx)
      val id = p.getLong("id", -1L)
      Updater.status(ctx, id) + mapOf("id" to id.toDouble(), "build" to p.getInt("build", 0).toDouble())
    }

    Function("cancel") {
      val id = Updater.prefs(ctx).getLong("id", -1L)
      if (id >= 0) try { Updater.dm(ctx).remove(id) } catch (_: Throwable) {}
      Updater.clear(ctx)
    }

    Function("canInstall") {
      Build.VERSION.SDK_INT < 26 || ctx.packageManager.canRequestPackageInstalls()
    }

    /** "Install unknown apps" switch for this app. */
    Function("openInstallSettings") {
      val i = if (Build.VERSION.SDK_INT >= 26)
        Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${ctx.packageName}"))
      else Intent(Settings.ACTION_SECURITY_SETTINGS)
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      (appContext.currentActivity ?: ctx).startActivity(i)
      true
    }

    /** Opens Android's installer for the downloaded update. */
    Function("install") {
      val i = Updater.installIntent(ctx) ?: return@Function false
      Updater.cancelReady(ctx)
      (appContext.currentActivity ?: ctx).startActivity(i)
      true
    }
  }
}
