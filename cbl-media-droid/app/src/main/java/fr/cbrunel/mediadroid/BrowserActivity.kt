package fr.cbrunel.mediadroid

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.Button
import android.widget.GridView
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import java.io.File
import java.util.concurrent.Executors

/** Lists the drives, then the content of the opened folder, as a grid driven by the remote. */
class BrowserActivity : Activity() {

    /** A folder on the way from the drive to the current one. [selected] is restored when coming back to it. */
    private class Level(val folder: File, val label: String, var selected: Int = 0)

    private class Tile(val label: String, val entry: Entry?, val open: () -> Unit)

    private lateinit var title: TextView
    private lateinit var grid: GridView
    private lateinit var message: TextView
    private lateinit var progress: View
    private lateinit var action: Button

    private val storage by lazy { Storage(this) }
    private val background = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private val path = ArrayList<Level>()
    private var tiles = emptyList<Tile>()

    /** Identifies the latest load: the result of an older one is dropped. */
    private var loadId = 0
    private var waitingForPermission = false

    private val driveListener = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) = onDrivesChanged()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_browser)
        title = findViewById(R.id.title)
        grid = findViewById(R.id.grid)
        message = findViewById(R.id.message)
        progress = findViewById(R.id.progress)
        action = findViewById(R.id.action)
        grid.adapter = adapter
        grid.setOnItemClickListener { _, _, position, _ ->
            // Not selectedItemPosition: on a touch screen, nothing is ever selected.
            path.lastOrNull()?.selected = position
            tiles.getOrNull(position)?.open?.invoke()
        }

        registerReceiver(driveListener, IntentFilter().apply {
            addAction(Intent.ACTION_MEDIA_MOUNTED)
            addAction(Intent.ACTION_MEDIA_UNMOUNTED)
            addAction(Intent.ACTION_MEDIA_REMOVED)
            addAction(Intent.ACTION_MEDIA_BAD_REMOVAL)
            addAction(Intent.ACTION_MEDIA_UNMOUNTABLE)
            addAction(Intent.ACTION_MEDIA_NOFS)
            addDataScheme("file")
        })

        if (canRead()) showDrives(openSingleDrive = true) else askPermission()
    }

    override fun onResume() {
        super.onResume()
        // Back from the system settings.
        if (waitingForPermission && canRead()) {
            waitingForPermission = false
            showDrives(openSingleDrive = true)
        }
    }

    override fun onDestroy() {
        unregisterReceiver(driveListener)
        background.shutdown()
        super.onDestroy()
    }

    @Deprecated("Still the way to handle the Back key without a support library")
    override fun onBackPressed() {
        if (path.isEmpty()) {
            @Suppress("DEPRECATION")
            super.onBackPressed()
            return
        }
        path.removeAt(path.lastIndex)
        if (path.isEmpty()) showDrives(openSingleDrive = false) else showFolder()
    }

    // Drives

    private fun onDrivesChanged() {
        Images.clearCache()
        if (!canRead()) return
        when {
            path.isEmpty() -> showDrives(openSingleDrive = true)
            !path.first().folder.canRead() -> {
                path.clear()
                showDrives(openSingleDrive = false)
            }
        }
    }

    private fun showDrives(openSingleDrive: Boolean) {
        title.setText(R.string.choose_drive)
        load({ storage.drives() to storage.hasUnreadableDrive() }) { (drives, unreadable) ->
            val external = drives.filter { it.isExternal }
            if (openSingleDrive && external.size == 1) {
                openFolder(external[0].root, external[0].label)
                return@load
            }
            if (external.isEmpty()) {
                val needsAllFiles = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    !Environment.isExternalStorageManager()
                showMessage(
                    if (unreadable) R.string.unreadable_drive else R.string.no_drive,
                    if (needsAllFiles && !unreadable) R.string.drive_missing else null,
                    ::openAllFilesSettings,
                )
                return@load
            }
            showTiles(drives.map { Tile(it.label, null) { openFolder(it.root, it.label) } }, 0)
        }
    }

    // Folders

    private fun openFolder(folder: File, label: String) {
        path.add(Level(folder, label))
        showFolder()
    }

    private fun showFolder() {
        val level = path.last()
        val isDriveRoot = path.size == 1
        title.text = path.joinToString("  ›  ") { it.label }
        load({ MediaFiles.list(level.folder, isDriveRoot) }) { entries ->
            if (entries.isEmpty()) {
                showMessage(R.string.empty_folder)
                return@load
            }
            val media = entries.filter { it.kind != Kind.FOLDER }
            showTiles(entries.map { entry ->
                Tile(entry.file.name, entry) {
                    if (entry.kind == Kind.FOLDER) openFolder(entry.file, entry.file.name)
                    else openViewer(media, media.indexOf(entry))
                }
            }, level.selected)
        }
    }

    private fun openViewer(media: List<Entry>, index: Int) {
        ViewerActivity.playlist = media
        startActivityForResult(
            Intent(this, ViewerActivity::class.java).putExtra(ViewerActivity.EXTRA_INDEX, index), REQUEST_VIEWER,
        )
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != REQUEST_VIEWER || resultCode != RESULT_OK || data == null) return
        // Folders come first, media last, in the same order as in the viewer.
        val folders = tiles.count { it.entry?.kind == Kind.FOLDER }
        val position = folders + data.getIntExtra(ViewerActivity.EXTRA_INDEX, 0)
        // The drive may have been unplugged meanwhile, and the folder replaced by the list of drives.
        if (tiles.getOrNull(position)?.entry != null) grid.setSelection(position)
    }

    // Permissions

    /** True in the build for recent devices: the ordinary file permission no longer gives access to the drives. */
    private fun needsAllFilesAccess() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
        applicationInfo.targetSdkVersion >= Build.VERSION_CODES.R

    private fun canRead() = when {
        Build.VERSION.SDK_INT < Build.VERSION_CODES.M -> true
        needsAllFilesAccess() -> Environment.isExternalStorageManager()
        else -> checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
    }

    private fun askPermission() {
        if (needsAllFilesAccess()) {
            // There is no dialog for this access, only a system settings screen.
            title.setText(R.string.app_name)
            showMessage(R.string.permission_needed, R.string.allow, ::openAllFilesSettings)
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            requestPermissions(arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE), REQUEST_PERMISSION)
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, results: IntArray) {
        if (canRead()) {
            showDrives(openSingleDrive = true)
            return
        }
        title.setText(R.string.app_name)
        showMessage(R.string.permission_needed, R.string.allow) {
            val canAskAgain = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                shouldShowRequestPermissionRationale(Manifest.permission.READ_EXTERNAL_STORAGE)
            if (canAskAgain) askPermission()
            else openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
        }
    }

    /** Some TVs hide USB drives from apps that do not have this wider access. */
    private fun openAllFilesSettings() {
        openSettings(
            Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
            Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION,
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
        )
    }

    /** Opens the first of these screens that exists on this TV. */
    private fun openSettings(vararg actions: String) {
        for (name in actions) {
            val intent = Intent(name)
            if (name != Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION) {
                intent.data = Uri.fromParts("package", packageName, null)
            }
            try {
                startActivity(intent)
                waitingForPermission = true
                return
            } catch (e: ActivityNotFoundException) {
                continue
            } catch (e: SecurityException) {
                continue
            }
        }
        Toast.makeText(this, R.string.settings_missing, Toast.LENGTH_LONG).show()
    }

    // Display

    private fun <T> load(work: () -> T, onDone: (T) -> Unit) {
        val id = ++loadId
        tiles = emptyList()
        adapter.notifyDataSetChanged()
        message.visibility = View.GONE
        action.visibility = View.GONE
        progress.visibility = View.VISIBLE
        background.execute {
            val result = work()
            main.post {
                if (id != loadId || isDestroyed) return@post
                progress.visibility = View.GONE
                onDone(result)
            }
        }
    }

    private fun showTiles(newTiles: List<Tile>, selected: Int) {
        tiles = newTiles
        adapter.notifyDataSetChanged()
        grid.requestFocus()
        grid.setSelection(selected.coerceIn(0, newTiles.lastIndex))
    }

    private fun showMessage(text: Int, button: Int? = null, onClick: () -> Unit = {}) {
        message.setText(text)
        message.visibility = View.VISIBLE
        if (button != null) {
            action.setText(button)
            action.setOnClickListener { onClick() }
            action.visibility = View.VISIBLE
            action.requestFocus()
        }
    }

    private val adapter = object : BaseAdapter() {
        override fun getCount() = tiles.size
        override fun getItem(position: Int) = tiles[position]
        override fun getItemId(position: Int) = position.toLong()

        override fun getView(position: Int, convertView: View?, parent: ViewGroup): View {
            val view = convertView ?: layoutInflater.inflate(R.layout.tile, parent, false)
            val tile = tiles[position]
            val image = view.findViewById<ImageView>(R.id.image)
            view.findViewById<TextView>(R.id.name).text = tile.label
            view.findViewById<View>(R.id.badge).visibility =
                if (tile.entry?.kind == Kind.VIDEO) View.VISIBLE else View.GONE

            // The grid asks for the same tile several times: its image is already there, or on its way.
            if (image.tag === tile) return view
            // The view may already show another file when the image arrives.
            image.tag = tile
            val entry = tile.entry
            if (entry == null || entry.kind == Kind.FOLDER) {
                image.scaleType = ImageView.ScaleType.CENTER
                image.setImageResource(if (entry == null) R.drawable.ic_drive else R.drawable.ic_folder)
                return view
            }
            image.scaleType = ImageView.ScaleType.CENTER_CROP
            val cached = Images.cached(entry, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT)
            image.setImageBitmap(cached)
            if (cached == null) {
                Images.load(entry, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT, { image.tag === tile }) {
                    if (image.tag === tile) image.setImageBitmap(it)
                }
            }
            return view
        }
    }

    private companion object {
        const val REQUEST_PERMISSION = 1
        const val REQUEST_VIEWER = 2
        const val THUMBNAIL_WIDTH = 480
        const val THUMBNAIL_HEIGHT = 480
    }
}
