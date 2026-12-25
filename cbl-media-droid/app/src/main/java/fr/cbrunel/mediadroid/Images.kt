package fr.cbrunel.mediadroid

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.os.Handler
import android.os.Looper
import android.util.LruCache
import java.util.concurrent.ExecutorService
import java.util.concurrent.LinkedBlockingDeque
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min

/** Decodes photos and video frames in the background, at the size they are shown. */
object Images {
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

    private fun decode(entry: Entry, width: Int, height: Int): Bitmap? = try {
        if (entry.kind == Kind.VIDEO) videoFrame(entry.file.path, width, height)
        else photo(entry.file.path, width, height)
    } catch (e: Exception) {
        null
    } catch (e: OutOfMemoryError) {
        cache.evictAll()
        null
    }

    private fun photo(path: String, width: Int, height: Int): Bitmap? {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(path, options)
        if (options.outWidth <= 0 || options.outHeight <= 0) return null

        val rotation = rotationOf(path)
        val sideways = rotation == 90 || rotation == 270
        options.inJustDecodeBounds = false
        options.inSampleSize = sampleSize(
            if (sideways) options.outHeight else options.outWidth,
            if (sideways) options.outWidth else options.outHeight,
            width, height,
        )
        val bitmap = BitmapFactory.decodeFile(path, options) ?: return null
        return transform(bitmap, rotation, width, height)
    }

    private fun videoFrame(path: String, width: Int, height: Int): Bitmap? {
        val retriever = MediaMetadataRetriever()
        try {
            retriever.setDataSource(path)
            return retriever.frameAtTime?.let { transform(it, 0, width, height) }
        } finally {
            retriever.release()
        }
    }

    private fun transform(bitmap: Bitmap, rotation: Int, width: Int, height: Int): Bitmap {
        val sideways = rotation == 90 || rotation == 270
        val shownWidth = if (sideways) bitmap.height else bitmap.width
        val shownHeight = if (sideways) bitmap.width else bitmap.height
        val scale = min(1f, min(width.toFloat() / shownWidth, height.toFloat() / shownHeight))
        if (scale == 1f && rotation == 0) return bitmap
        val matrix = Matrix().apply {
            postScale(scale, scale)
            postRotate(rotation.toFloat())
        }
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    }

    private fun rotationOf(path: String): Int {
        // Android already turns HEIC photos upright when it decodes them.
        if (path.endsWith(".heic", true) || path.endsWith(".heif", true)) return 0
        val orientation = runCatching {
            ExifInterface(path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        }.getOrDefault(ExifInterface.ORIENTATION_NORMAL)
        return when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90
            ExifInterface.ORIENTATION_ROTATE_180 -> 180
            ExifInterface.ORIENTATION_ROTATE_270 -> 270
            else -> 0
        }
    }
}

/** Largest power of two that keeps the photo at least as large as it is shown. */
fun sampleSize(photoWidth: Int, photoHeight: Int, width: Int, height: Int): Int {
    val ratio = max(photoWidth.toFloat() / width, photoHeight.toFloat() / height)
    var sample = 1
    while (sample * 2 <= ratio) sample *= 2
    return sample
}
