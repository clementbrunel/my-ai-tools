package fr.cbrunel.mediadroid

import android.content.ActivityNotFoundException
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import java.io.File
import java.io.FileNotFoundException

/** Opens the videos that the TV cannot play in VLC, which brings its own decoders. */
object Vlc {
    /** False when VLC is not installed. */
    fun open(context: Context, video: File): Boolean {
        // See https://wiki.videolan.org/Android_Player_Intents
        val intent = Intent(Intent.ACTION_VIEW)
            .setPackage("org.videolan.vlc")
            .setDataAndType(VideoProvider.uriOf(context, video), "video/*")
            .putExtra("title", video.name)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            // On recent Android TVs, VLC closes at once when it shares the task of the app that opens it.
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return try {
            context.startActivity(intent)
            true
        } catch (e: ActivityNotFoundException) {
            false
        }
    }
}

/**
 * Lets VLC read one video: Android forbids to give a file path to another app, which may not have access to the drive.
 * Not exported: only the files that [Vlc] hands over can be read, and only by VLC.
 */
class VideoProvider : ContentProvider() {
    override fun onCreate() = true

    override fun getType(uri: Uri): String =
        MimeTypeMap.getSingleton().getMimeTypeFromExtension(fileOf(uri).extension.lowercase()) ?: "video/*"

    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        if (mode != "r") throw FileNotFoundException("Read only")
        return ParcelFileDescriptor.open(fileOf(uri), ParcelFileDescriptor.MODE_READ_ONLY)
    }

    override fun query(
        uri: Uri, projection: Array<String>?, selection: String?, arguments: Array<String>?, order: String?,
    ): Cursor {
        val file = fileOf(uri)
        val facts = mapOf<String, Any>(OpenableColumns.DISPLAY_NAME to file.name, OpenableColumns.SIZE to file.length())
        val columns = (projection ?: facts.keys.toTypedArray()).filter { it in facts }
        return MatrixCursor(columns.toTypedArray()).apply { addRow(columns.map { facts[it] }) }
    }

    override fun insert(uri: Uri, values: ContentValues?): Uri? = null

    override fun update(uri: Uri, values: ContentValues?, selection: String?, arguments: Array<String>?) = 0

    override fun delete(uri: Uri, selection: String?, arguments: Array<String>?) = 0

    private fun fileOf(uri: Uri) = File(uri.path.orEmpty())

    companion object {
        fun uriOf(context: Context, file: File): Uri =
            Uri.Builder().scheme("content").authority("${context.packageName}.videos").path(file.path).build()
    }
}
