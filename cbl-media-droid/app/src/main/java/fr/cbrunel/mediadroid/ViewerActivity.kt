package fr.cbrunel.mediadroid

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.widget.ImageView
import android.widget.TextView
import java.io.File
import kotlin.concurrent.thread

/**
 * Shows the photos and videos of a folder full screen.
 * Left/right: previous/next. OK on a video: play, then pause; left/right then skip 10 seconds. Back: stop, leave.
 */
class ViewerActivity : Activity() {
    private lateinit var photo: ImageView
    private lateinit var video: VideoPlayer
    private lateinit var play: View
    private lateinit var error: TextView
    private lateinit var caption: TextView

    private val main = Handler(Looper.getMainLooper())
    private val hideCaption = Runnable { caption.visibility = View.GONE }

    private var media = emptyList<Entry>()

    /** Also read by the decoding threads, to skip the photos already passed. */
    @Volatile
    private var index = 0
    private var isPlaying = false

    /** Changes with each display, to drop an explanation that comes too late. */
    private var shown = 0

    /** Videos that the TV could not play: VLC opens them at once the next time. */
    private val forVlc = mutableSetOf<File>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        media = playlist
        if (media.isEmpty()) {
            // The system killed the app in the background: the list is gone, go back to the folders.
            finish()
            return
        }
        setContentView(R.layout.activity_viewer)
        photo = findViewById(R.id.photo)
        video = findViewById(R.id.video)
        play = findViewById(R.id.play)
        error = findViewById(R.id.error)
        caption = findViewById(R.id.caption)
        video.onFinished = ::stopVideo
        video.onFailed = ::onVideoFailed
        video.onNoSound = ::onNoSound
        val first = savedInstanceState?.getInt(EXTRA_INDEX) ?: intent.getIntExtra(EXTRA_INDEX, 0)
        show(first.coerceIn(0, media.lastIndex))
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt(EXTRA_INDEX, index)
    }

    override fun onStop() {
        super.onStop()
        shown++
        if (isPlaying) stopVideo()
    }

    override fun onDestroy() {
        main.removeCallbacks(hideCaption)
        super.onDestroy()
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (media.isEmpty()) return super.dispatchKeyEvent(event)
        val direction = when (event.keyCode) {
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_PREVIOUS, KeyEvent.KEYCODE_MEDIA_REWIND -> -1
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_NEXT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> 1
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER,
            KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY,
            KeyEvent.KEYCODE_MEDIA_PAUSE -> 0
            else -> return super.dispatchKeyEvent(event)
        }
        if (event.action == KeyEvent.ACTION_DOWN) {
            if (direction != 0) step(direction)
            else if (event.repeatCount == 0 && !isAlreadyDone(event.keyCode)) onOk()
        }
        return true
    }

    /** Some remotes have two keys, play and pause: neither must do the opposite of its name. */
    private fun isAlreadyDone(keyCode: Int) = when (keyCode) {
        KeyEvent.KEYCODE_MEDIA_PLAY -> video.isPlaying
        KeyEvent.KEYCODE_MEDIA_PAUSE -> !video.isPlaying
        else -> false
    }

    @Deprecated("Still the way to handle the Back key without a support library")
    override fun onBackPressed() {
        if (isPlaying) {
            stopVideo()
            return
        }
        setResult(RESULT_OK, Intent().putExtra(EXTRA_INDEX, index))
        finish()
    }

    private fun step(direction: Int) {
        if (isPlaying) {
            if (!video.isPrepared) return
            val end = if (video.duration > 0) video.duration else Int.MAX_VALUE
            val position = (video.position + direction * SKIP_MS).coerceIn(0, end)
            video.seekTo(position)
            showCaption(videoTime(position))
        } else if (index + direction in media.indices) {
            show(index + direction)
        }
    }

    private fun onOk() {
        if (media[index].kind != Kind.VIDEO) {
            showPosition()
        } else if (!isPlaying) {
            startVideo()
        } else if (video.isPlaying) {
            video.pause()
            play.visibility = View.VISIBLE
            showCaption(videoTime(video.position))
        } else {
            video.resume()
            play.visibility = View.GONE
        }
    }

    private fun show(newIndex: Int) {
        index = newIndex
        shown++
        val entry = media[newIndex]
        error.visibility = View.GONE
        play.visibility = if (entry.kind == Kind.VIDEO) View.VISIBLE else View.GONE
        showPosition()

        val width = resources.displayMetrics.widthPixels
        val height = resources.displayMetrics.heightPixels
        val cached = Images.cached(entry, width, height)
        photo.setImageBitmap(cached)
        if (cached != null) {
            loadNeighbours(newIndex, width, height)
            return
        }
        Images.load(entry, width, height, { index == newIndex }) { bitmap ->
            if (index != newIndex || isPlaying) return@load
            photo.setImageBitmap(bitmap)
            if (bitmap == null && entry.kind == Kind.PHOTO) showError(getString(R.string.cannot_show))
            loadNeighbours(newIndex, width, height)
        }
    }

    /** Only once the file on screen is ready, so that it never waits for them. */
    private fun loadNeighbours(center: Int, width: Int, height: Int) {
        for (neighbour in listOf(center - 1, center + 1)) {
            val next = media.getOrNull(neighbour) ?: continue
            if (Images.cached(next, width, height) == null) {
                Images.load(next, width, height, { index == center }) {}
            }
        }
    }

    private fun startVideo() {
        val file = media[index].file
        if (file in forVlc && Vlc.open(this, file)) return
        isPlaying = true
        error.visibility = View.GONE
        play.visibility = View.GONE
        caption.visibility = View.GONE
        photo.visibility = View.GONE
        video.visibility = View.VISIBLE
        video.play(file)
    }

    private fun stopVideo() {
        isPlaying = false
        video.stop()
        video.visibility = View.GONE
        photo.visibility = View.VISIBLE
        show(index)
    }

    private fun onVideoFailed(failure: Failure) {
        stopVideo()
        showError(getString(R.string.playback_failed))
        val file = media[index].file
        val failed = shown
        thread {
            val report = VideoReport.of(file)
            val text = report.explain(failure, resources)
            main.post {
                if (failed != shown || isPlaying) return@post
                // The explanation stays behind VLC, for when the user comes back.
                val needsVlc = report.isReadable && !openInVlc(file)
                showError(if (needsVlc) text + "\n\n" + getString(R.string.install_vlc) else text)
            }
        }
    }

    private fun onNoSound() {
        if (openInVlc(media[index].file)) stopVideo() else showCaption(getString(R.string.no_sound))
    }

    private fun openInVlc(file: File): Boolean {
        val isOpen = Vlc.open(this, file)
        if (isOpen) forVlc += file
        return isOpen
    }

    private fun showError(text: String) {
        play.visibility = View.GONE
        error.text = text
        error.visibility = View.VISIBLE
    }

    private fun showPosition() = showCaption("${index + 1} / ${media.size}   ${media[index].file.name}")

    private fun showCaption(text: String) {
        caption.text = text
        caption.visibility = View.VISIBLE
        main.removeCallbacks(hideCaption)
        main.postDelayed(hideCaption, CAPTION_MS)
    }

    private fun videoTime(position: Int) = "${formatTime(position)} / ${formatTime(video.duration)}"

    companion object {
        const val EXTRA_INDEX = "index"
        private const val SKIP_MS = 10_000
        private const val CAPTION_MS = 3_000L

        /** Handed over in memory: a folder may hold more files than an Intent can carry. */
        var playlist = emptyList<Entry>()
    }
}

/** For instance "4:05", or "1:04:05" from one hour on. */
fun formatTime(ms: Int): String {
    val seconds = ms.coerceAtLeast(0) / 1000
    val hours = seconds / 3600
    val minutes = seconds / 60 % 60
    return if (hours > 0) "%d:%02d:%02d".format(hours, minutes, seconds % 60) else "%d:%02d".format(minutes, seconds % 60)
}
