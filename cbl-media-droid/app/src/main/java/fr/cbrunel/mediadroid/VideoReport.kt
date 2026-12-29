package fr.cbrunel.mediadroid

import android.annotation.TargetApi
import android.content.res.Resources
import android.media.MediaCodecList
import android.media.MediaDataSource
import android.media.MediaExtractor
import android.media.MediaFormat
import android.os.Build
import java.io.File
import java.io.RandomAccessFile

/** Why a video stopped. [detail] is the player's own error, to look it up. */
class Failure(val cause: Cause, val detail: String = "") {
    enum class Cause { ERROR, NO_PICTURE, NO_ANSWER }
}

class Track(val mime: String, val description: String, val isSupported: Boolean) {
    val isPicture get() = mime.startsWith("video/")
}

/** What the TV understands of a video file, to tell why it does not play. Slow: read it in the background. */
class VideoReport(private val extension: String, val isReadable: Boolean, val tracks: List<Track>) {
    /** False when in doubt: some TVs play formats that they do not declare. */
    val hasOnlyUnsupportedPictures get() = tracks.any { it.isPicture } && tracks.none { it.isPicture && it.isSupported }

    /** The text to show: the reason, then the facts that a photo of the screen is enough to pass on. */
    fun explain(failure: Failure, resources: Resources): String {
        val pictures = tracks.filter { it.isPicture }
        val lines = mutableListOf<String>()
        lines += resources.getString(
            when {
                !isReadable -> R.string.cannot_read_file
                pictures.none { it.isSupported } || failure.cause == Failure.Cause.NO_PICTURE -> R.string.cannot_play
                failure.cause == Failure.Cause.NO_ANSWER -> R.string.player_no_answer
                else -> R.string.playback_failed
            },
        )
        if (isReadable && tracks.isEmpty()) lines += resources.getString(R.string.unknown_file_type, extension)
        if (tracks.isNotEmpty() && pictures.isEmpty()) lines += resources.getString(R.string.unknown_picture)
        for (track in tracks) {
            val description =
                if (track.isSupported) track.description else resources.getString(R.string.unsupported, track.description)
            lines += resources.getString(if (track.isPicture) R.string.picture_format else R.string.sound_format, description)
        }
        if (failure.detail.isNotEmpty()) lines += resources.getString(R.string.player_error, failure.detail)
        lines += resources.getString(R.string.device, Build.MANUFACTURER, Build.MODEL, Build.VERSION.RELEASE)
        return lines.joinToString("\n")
    }

    companion object {
        fun of(file: File): VideoReport {
            val isReadable = runCatching { RandomAccessFile(file, "r").use { it.read() >= 0 } }.getOrDefault(false)
            return VideoReport(file.extension.uppercase(), isReadable, if (isReadable) tracksOf(file) else emptyList())
        }

        private fun tracksOf(file: File): List<Track> = try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                // Closed without delay: Android stops the apps that still use a drive when it is removed.
                FileSource(file).use { source -> tracksOf { it.setDataSource(source) } }
            } else {
                tracksOf { it.setDataSource(file.path) }
            }
        } catch (e: Exception) {
            // The TV does not know this type of file.
            emptyList()
        }

        private fun tracksOf(open: (MediaExtractor) -> Unit): List<Track> {
            val extractor = MediaExtractor()
            try {
                open(extractor)
                return (0 until extractor.trackCount).mapNotNull { trackOf(extractor.getTrackFormat(it)) }
            } finally {
                extractor.release()
            }
        }

        /** Null for what is neither picture nor sound: subtitles, camera data. */
        private fun trackOf(format: MediaFormat): Track? {
            val mime = format.getString(MediaFormat.KEY_MIME) ?: return null
            if (!mime.startsWith("video/") && !mime.startsWith("audio/")) return null
            fun number(key: String) = if (format.containsKey(key)) runCatching { format.getInteger(key) }.getOrNull() else null
            val description = describe(
                mime, number(MediaFormat.KEY_PROFILE), number(MediaFormat.KEY_WIDTH), number(MediaFormat.KEY_HEIGHT),
            )
            // Android 5.0 refuses to search for a decoder when the frame rate is given.
            if (Build.VERSION.SDK_INT == Build.VERSION_CODES.LOLLIPOP) format.setString(MediaFormat.KEY_FRAME_RATE, null)
            val decoder = runCatching { MediaCodecList(MediaCodecList.REGULAR_CODECS).findDecoderForFormat(format) }
            return Track(mime, description, isSupported = decoder.getOrNull() != null)
        }
    }
}

private val codecNames = mapOf(
    "video/avc" to "H.264",
    "video/hevc" to "HEVC",
    "video/mp4v-es" to "MPEG-4",
    "video/mpeg2" to "MPEG-2",
    "video/3gpp" to "H.263",
    "video/x-vnd.on2.vp8" to "VP8",
    "video/x-vnd.on2.vp9" to "VP9",
    "video/av01" to "AV1",
    "video/dolby-vision" to "Dolby Vision",
    "audio/mp4a-latm" to "AAC",
    "audio/mpeg" to "MP3",
    "audio/ac3" to "AC-3",
    "audio/eac3" to "E-AC-3",
    "audio/eac3-joc" to "E-AC-3",
    "audio/vnd.dts" to "DTS",
    "audio/vnd.dts.hd" to "DTS-HD",
    "audio/true-hd" to "TrueHD",
    "audio/raw" to "PCM",
)

/** For instance "HEVC 10 bits, 3840 × 2160". */
fun describe(mime: String, profile: Int?, width: Int?, height: Int?): String {
    val name = codecNames[mime] ?: mime.substringAfter('/').uppercase()
    val depth = if (profile != null && isTenBit(mime, profile)) " 10 bits" else ""
    val size = if (mime.startsWith("video/") && width != null && height != null) ", $width × $height" else ""
    return name + depth + size
}

/** The profiles are those of MediaCodecInfo.CodecProfileLevel. */
private fun isTenBit(mime: String, profile: Int) = when (mime) {
    "video/avc" -> profile == 0x10 // High 10
    "video/hevc" -> profile == 0x2 || profile >= 0x1000 // Main 10, then its HDR variants
    "video/x-vnd.on2.vp9" -> profile >= 0x4 // Profiles 2 and 3
    "video/av01" -> profile >= 0x2 // Main 10
    else -> false
}

/** A file read by the app itself, for the system components that may not open files on a USB drive. */
@TargetApi(Build.VERSION_CODES.M)
class FileSource(file: File) : MediaDataSource() {
    private val content = RandomAccessFile(file, "r")

    override fun getSize() = content.length()

    @Synchronized
    override fun readAt(position: Long, buffer: ByteArray, offset: Int, size: Int): Int {
        if (size == 0) return 0
        content.seek(position)
        return content.read(buffer, offset, size)
    }

    override fun close() = content.close()
}
