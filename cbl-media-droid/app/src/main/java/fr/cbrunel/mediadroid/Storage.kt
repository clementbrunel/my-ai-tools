package fr.cbrunel.mediadroid

import android.annotation.TargetApi
import android.content.Context
import android.os.Build
import android.os.Environment
import android.os.storage.StorageManager
import android.os.storage.StorageVolume
import java.io.File

data class Drive(val root: File, val label: String, val isExternal: Boolean)

/** Finds the plugged-in drives, across the different ways Android versions expose them. */
class Storage(private val context: Context) {

    /** External drives first, then the TV's own storage. */
    fun drives(): List<Drive> {
        val internal = Environment.getExternalStorageDirectory()
        val external = LinkedHashMap<String, Drive>()

        fun add(root: File, label: String?) {
            if (samePath(root, internal) || root.name in external || root.list() == null) return
            external[root.name] = Drive(root, label ?: context.getString(R.string.usb_drive), true)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            for (volume in volumes()) {
                if (!volume.isPrimary) rootOf(volume)?.let { add(it, volume.getDescription(context)) }
            }
        }
        // Older versions, and vendor builds whose volume list is incomplete.
        for (parent in listOf("/storage", "/mnt/media_rw", "/mnt/usb")) {
            File(parent).listFiles().orEmpty()
                .filter { it.isDirectory && it.name !in setOf("emulated", "self") }
                .forEach { add(it, null) }
        }
        return external.values + Drive(internal, context.getString(R.string.internal_storage), false)
    }

    /** True when a drive is plugged in but its file system is unknown to the TV. */
    fun hasUnreadableDrive(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false
        return volumes().any { it.state == Environment.MEDIA_UNMOUNTABLE || it.state == Environment.MEDIA_NOFS }
    }

    @TargetApi(Build.VERSION_CODES.N)
    private fun volumes(): List<StorageVolume> =
        (context.getSystemService(Context.STORAGE_SERVICE) as StorageManager).storageVolumes

    @TargetApi(Build.VERSION_CODES.N)
    private fun rootOf(volume: StorageVolume): File? {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) return volume.directory
        // Hidden before Android 11, but present and allowed on every version from 7 to 10.
        return runCatching { File(StorageVolume::class.java.getMethod("getPath").invoke(volume) as String) }
            .getOrNull()
    }

    private fun samePath(a: File, b: File) =
        runCatching { a.canonicalPath == b.canonicalPath }.getOrDefault(a == b)
}
