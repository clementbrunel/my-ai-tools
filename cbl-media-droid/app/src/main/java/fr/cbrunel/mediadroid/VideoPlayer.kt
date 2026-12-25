package fr.cbrunel.mediadroid

import android.annotation.TargetApi
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaDataSource
import android.media.MediaPlayer
import android.os.Build
import android.util.AttributeSet
import android.util.Log
import android.view.SurfaceHolder
import android.view.SurfaceView
import java.io.File
import java.io.IOException
import java.io.RandomAccessFile

/**
 * Plays a video with the TV's own player, as large as fits in the available space.
 *
 * The system's VideoView is not enough: on some versions (seen on Android 9), the system player is not allowed to open
 * files on a USB drive. When it cannot open a file by itself, this view reads the file and hands it the content.
 */
class VideoPlayer(context: Context, attributes: AttributeSet) : SurfaceView(context, attributes), SurfaceHolder.Callback {
    var onFinished: () -> Unit = {}
    var onFailed: () -> Unit = {}

    val isPlaying get() = isPrepared && player?.isPlaying == true
    val position get() = if (isPrepared) player?.currentPosition ?: 0 else 0
    val duration get() = if (isPrepared) player?.duration?.coerceAtLeast(0) ?: 0 else 0

    private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var player: MediaPlayer? = null
    private var file: File? = null
    private var isPrepared = false
    private var hasSurface = false
    private var videoWidth = 0
    private var videoHeight = 0

    init {
        holder.addCallback(this)
    }

    /** The view must be visible: playback starts once its surface exists. */
    fun play(newFile: File) {
        stop()
        file = newFile
        if (hasSurface) open(newFile, readByApp = false)
    }

    fun pause() {
        if (isPrepared) player?.pause()
    }

    fun resume() {
        if (isPrepared) player?.start()
    }

    fun seekTo(ms: Int) {
        if (isPrepared) player?.seekTo(ms)
    }

    fun stop() {
        file = null
        release()
    }

    @Suppress("DEPRECATION")
    private fun open(source: File, readByApp: Boolean) {
        release()
        val newPlayer = MediaPlayer()
        player = newPlayer
        newPlayer.setOnVideoSizeChangedListener { _, width, height ->
            videoWidth = width
            videoHeight = height
            requestLayout()
        }
        newPlayer.setOnPreparedListener {
            if (it !== player) return@setOnPreparedListener
            isPrepared = true
            it.start()
        }
        newPlayer.setOnCompletionListener { if (it === player) onFinished() }
        newPlayer.setOnErrorListener { failed, what, extra ->
            Log.w(TAG, "Cannot play $source (read by the app: $readByApp): $what, $extra")
            if (failed === player) onError(source, readByApp)
            true
        }
        try {
            newPlayer.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MOVIE)
                    .build(),
            )
            newPlayer.setDisplay(holder)
            newPlayer.setScreenOnWhilePlaying(true)
            if (readByApp && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                newPlayer.setDataSource(FileSource(source))
            } else {
                newPlayer.setDataSource(source.path)
            }
            audio.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN)
            newPlayer.prepareAsync()
        } catch (e: IOException) {
            onOpenFailed(source, readByApp, e)
        } catch (e: RuntimeException) {
            // SecurityException, IllegalArgumentException or IllegalStateException, depending on the TV's player.
            onOpenFailed(source, readByApp, e)
        }
    }

    private fun onOpenFailed(source: File, readByApp: Boolean, cause: Exception) {
        Log.w(TAG, "Cannot open $source (read by the app: $readByApp)", cause)
        onError(source, readByApp)
    }

    private fun onError(source: File, readByApp: Boolean) {
        val canRetry = !isPrepared && !readByApp && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
        if (canRetry) {
            open(source, readByApp = true)
        } else {
            stop()
            onFailed()
        }
    }

    @Suppress("DEPRECATION")
    private fun release() {
        isPrepared = false
        videoWidth = 0
        videoHeight = 0
        player?.release() ?: return
        player = null
        audio.abandonAudioFocus(null)
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val width = MeasureSpec.getSize(widthMeasureSpec)
        val height = MeasureSpec.getSize(heightMeasureSpec)
        when {
            videoWidth == 0 || videoHeight == 0 -> setMeasuredDimension(width, height)
            videoWidth.toLong() * height > width.toLong() * videoHeight ->
                setMeasuredDimension(width, (width.toLong() * videoHeight / videoWidth).toInt())
            else -> setMeasuredDimension((height.toLong() * videoWidth / videoHeight).toInt(), height)
        }
    }

    override fun surfaceCreated(holder: SurfaceHolder) {
        hasSurface = true
        file?.let { open(it, readByApp = false) }
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) = Unit

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        hasSurface = false
        release()
    }

    @TargetApi(Build.VERSION_CODES.M)
    private class FileSource(file: File) : MediaDataSource() {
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

    private companion object {
        const val TAG = "VideoPlayer"
    }
}
