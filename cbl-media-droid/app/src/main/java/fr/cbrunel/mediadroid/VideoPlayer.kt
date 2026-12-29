package fr.cbrunel.mediadroid

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.util.AttributeSet
import android.util.Log
import android.view.SurfaceHolder
import android.view.SurfaceView
import java.io.File
import java.io.IOException
import kotlin.concurrent.thread

/**
 * Plays a video with the TV's own player, as large as fits in the available space.
 *
 * The system's VideoView is not enough: on some versions (seen on Android 9), the system player is not allowed to open
 * files on a USB drive. When it cannot open a file by itself, this view reads the file and hands it the content.
 */
class VideoPlayer(context: Context, attributes: AttributeSet) : SurfaceView(context, attributes), SurfaceHolder.Callback {
    var onFinished: () -> Unit = {}
    var onFailed: (Failure) -> Unit = {}

    /** The picture goes on, without the sound. */
    var onNoSound: () -> Unit = {}

    /** False until the player has opened the video. */
    var isPrepared = false
        private set
    val isPlaying get() = isPrepared && player?.isPlaying == true
    val position get() = if (isPrepared) player?.currentPosition ?: 0 else 0
    val duration get() = if (isPrepared) player?.duration?.coerceAtLeast(0) ?: 0 else 0

    private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var player: MediaPlayer? = null
    private var file: File? = null
    private var hasSurface = false
    private var hasPicture = false
    private var readsByApp = false
    private val checkAnswer = Runnable { file?.let { onError(it, readsByApp, Failure(Failure.Cause.NO_ANSWER)) } }
    private val checkPicture = Runnable { checkPicture() }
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
        if (!isPrepared) return
        // The plain seekTo goes to the key frame before. Films often have one every 10 seconds only: skipping
        // forward would then stay at the same place, or even go back.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) player?.seekTo(ms.toLong(), MediaPlayer.SEEK_CLOSEST)
        else player?.seekTo(ms)
    }

    fun stop() {
        file = null
        release()
    }

    @Suppress("DEPRECATION")
    private fun open(source: File, readByApp: Boolean) {
        release()
        readsByApp = readByApp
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
            removeCallbacks(checkAnswer)
            it.start()
            postDelayed(checkPicture, PICTURE_MS)
        }
        newPlayer.setOnInfoListener { informed, what, _ ->
            if (informed === player) onInfo(what)
            false
        }
        newPlayer.setOnCompletionListener { if (it === player) onFinished() }
        newPlayer.setOnErrorListener { failed, what, extra ->
            Log.w(TAG, "Cannot play $source (read by the app: $readByApp): $what, $extra")
            if (failed === player) onError(source, readByApp, Failure(Failure.Cause.ERROR, "$what, $extra"))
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
            postDelayed(checkAnswer, ANSWER_MS)
        } catch (e: IOException) {
            onOpenFailed(source, readByApp, e)
        } catch (e: RuntimeException) {
            // SecurityException, IllegalArgumentException or IllegalStateException, depending on the TV's player.
            onOpenFailed(source, readByApp, e)
        }
    }

    private fun onOpenFailed(source: File, readByApp: Boolean, cause: Exception) {
        Log.w(TAG, "Cannot open $source (read by the app: $readByApp)", cause)
        onError(source, readByApp, Failure(Failure.Cause.ERROR, cause.javaClass.simpleName))
    }

    private fun onInfo(what: Int) {
        when (what) {
            MediaPlayer.MEDIA_INFO_VIDEO_RENDERING_START -> hasPicture = true
            VIDEO_NOT_PLAYING -> fail(Failure(Failure.Cause.NO_PICTURE))
            AUDIO_NOT_PLAYING -> onNoSound()
        }
    }

    /**
     * When a TV cannot decode the picture, its player may go on with the sound alone and report no error at all.
     * Some players do not tell when the picture starts either: only stop when something else confirms the problem.
     */
    private fun checkPicture() {
        val source = file ?: return
        val checked = player
        if (hasPicture) return
        if (videoWidth == 0) {
            fail(Failure(Failure.Cause.NO_PICTURE))
            return
        }
        thread {
            val report = VideoReport.of(source)
            post {
                if (checked === player && !hasPicture && report.hasOnlyUnsupportedPictures) {
                    fail(Failure(Failure.Cause.NO_PICTURE))
                }
            }
        }
    }

    private fun fail(failure: Failure) {
        stop()
        onFailed(failure)
    }

    private fun onError(source: File, readByApp: Boolean, failure: Failure) {
        val canRetry = !isPrepared && !readByApp && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
        if (canRetry) {
            open(source, readByApp = true)
        } else {
            fail(failure)
        }
    }

    @Suppress("DEPRECATION")
    private fun release() {
        removeCallbacks(checkAnswer)
        removeCallbacks(checkPicture)
        isPrepared = false
        hasPicture = false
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

    private companion object {
        const val TAG = "VideoPlayer"
        const val ANSWER_MS = 20_000L
        const val PICTURE_MS = 3_000L

        // MediaPlayer.MEDIA_INFO_AUDIO_NOT_PLAYING and MEDIA_INFO_VIDEO_NOT_PLAYING, named since Android 8 only.
        const val AUDIO_NOT_PLAYING = 804
        const val VIDEO_NOT_PLAYING = 805
    }
}
