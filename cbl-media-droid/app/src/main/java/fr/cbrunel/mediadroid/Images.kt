package fr.cbrunel.mediadroid

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.util.LruCache
import java.io.File
import java.io.IOException
import java.util.concurrent.ExecutorService
import java.util.concurrent.LinkedBlockingDeque
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min

/** Decodes photos and video frames in the background, at the size they are shown. */
object Images {
    private const val TAG = "Images"
    private val main = Handler(Looper.getMainLooper())

    private val cache = object : LruCache<String, Bitmap>((Runtime.getRuntime().maxMemory() / 3).toInt()) {
        override fun sizeOf(key: String, value: Bitmap) = value.byteCount
    }

    /** Newest request first: what is on screen now matters more than what was scrolled past. */
    private val executor: ExecutorService = ThreadPoolExecutor(
        2, 2, 0, TimeUnit.SECONDS,
        object : LinkedBlockingDeque<Runnable>() {
            override fun offer(e: Runnable) = offerFirst(e)
        },
    )

    fun cached(entry: Entry, width: Int, height: Int): Bitmap? = cache.get(key(entry, width, height))

    /** To call when a drive comes or goes: it may come back with other files under the same names. */
    fun clearCache() = cache.evictAll()

    /**
     * Calls [onReady] on the main thread, with null when the file cannot be decoded.
     * [isWanted] is read from the background just before decoding, to skip requests that became useless.
     */
    fun load(entry: Entry, width: Int, height: Int, isWanted: () -> Boolean, onReady: (Bitmap?) -> Unit) {
        executor.execute {
            if (!isWanted()) return@execute
            val key = key(entry, width, height)
            val bitmap = cache.get(key) ?: decode(entry, width, height)?.also { cache.put(key, it) }
            main.post { onReady(bitmap) }
        }
    }

    private fun key(entry: Entry, width: Int, height: Int) = "${entry.file.path}@${width}x$height"

    private fun decode(entry: Entry, width: Int, height: Int): Bitmap? {
        try {
            val bitmap = if (entry.kind == Kind.VIDEO) videoFrame(entry.file)?.let { transform(it, UPRIGHT, width, height) }
            else photo(entry.file.path, width, height)
            if (bitmap != null) return bitmap
            Log.w(TAG, "No picture in ${entry.file}")
        } catch (e: Exception) {
            Log.w(TAG, "Cannot decode ${entry.file}", e)
        } catch (e: OutOfMemoryError) {
            Log.w(TAG, "Not enough memory for ${entry.file}")
            cache.evictAll()
        }
        return null
    }

    private fun photo(path: String, width: Int, height: Int): Bitmap? {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(path, options)
        if (options.outWidth <= 0 || options.outHeight <= 0) return null

        val orientation = orientationOf(path)
        options.inJustDecodeBounds = false
        options.inSampleSize =
            if (orientation.isSideways) sampleSize(options.outHeight, options.outWidth, width, height)
            else sampleSize(options.outWidth, options.outHeight, width, height)
        val bitmap = BitmapFactory.decodeFile(path, options) ?: return null
        return transform(bitmap, orientation, width, height)
    }

    /** On some versions (seen on Android 9), the system may not open files on a USB drive: see VideoPlayer.kt. */
    private fun videoFrame(file: File): Bitmap? {
        try {
            frameOf { it.setDataSource(file.path) }?.let { return it }
        } catch (e: IOException) {
            Log.i(TAG, "The system cannot open $file: $e")
        } catch (e: RuntimeException) {
            Log.i(TAG, "The system cannot open $file: $e")
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return null
        return FileSource(file).use { source -> frameOf { it.setDataSource(source) } }
    }

    private fun frameOf(open: (MediaMetadataRetriever) -> Unit): Bitmap? {
        val retriever = MediaMetadataRetriever()
        try {
            open(retriever)
            return retriever.frameAtTime
        } finally {
            retriever.release()
        }
    }

    private fun transform(bitmap: Bitmap, orientation: Orientation, width: Int, height: Int): Bitmap {
        val shownWidth = if (orientation.isSideways) bitmap.height else bitmap.width
        val shownHeight = if (orientation.isSideways) bitmap.width else bitmap.height
        val scale = min(1f, min(width.toFloat() / shownWidth, height.toFloat() / shownHeight))
        if (scale == 1f && orientation == UPRIGHT) return bitmap
        val matrix = Matrix().apply {
            postScale(scale, scale)
            postRotate(orientation.rotation.toFloat())
            if (orientation.isMirrored) postScale(-1f, 1f)
        }
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    }

    private fun orientationOf(path: String): Orientation {
        // Android already turns HEIC photos upright when it decodes them.
        if (path.endsWith(".heic", true) || path.endsWith(".heif", true)) return UPRIGHT
        return runCatching {
            orientationOf(ExifInterface(path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL))
        }.getOrDefault(UPRIGHT)
    }
}

/** How to show a photo upright: turn it clockwise by [rotation] degrees, then swap left and right if [isMirrored]. */
data class Orientation(val rotation: Int, val isMirrored: Boolean = false) {
    val isSideways get() = rotation == 90 || rotation == 270
}

private val UPRIGHT = Orientation(0)

fun orientationOf(exif: Int) = when (exif) {
    ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> Orientation(0, isMirrored = true)
    ExifInterface.ORIENTATION_ROTATE_180 -> Orientation(180)
    ExifInterface.ORIENTATION_FLIP_VERTICAL -> Orientation(180, isMirrored = true)
    ExifInterface.ORIENTATION_TRANSPOSE -> Orientation(90, isMirrored = true)
    ExifInterface.ORIENTATION_ROTATE_90 -> Orientation(90)
    ExifInterface.ORIENTATION_TRANSVERSE -> Orientation(270, isMirrored = true)
    ExifInterface.ORIENTATION_ROTATE_270 -> Orientation(270)
    else -> UPRIGHT
}

/** Largest power of two that keeps the photo at least as large as it is shown. */
fun sampleSize(photoWidth: Int, photoHeight: Int, width: Int, height: Int): Int {
    val ratio = max(photoWidth.toFloat() / width, photoHeight.toFloat() / height)
    var sample = 1
    while (sample * 2 <= ratio) sample *= 2
    return sample
}
