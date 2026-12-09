package com.boombox.audio

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

data class AudioItem(val name: String, val assetId: String, val category: String = "Roblox Audio")

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { BoomboxApp() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BoomboxApp() {
    val context = LocalContext.current
    var query by remember { mutableStateOf("") }
    // Placeholder only. Replace with Retrofit API data; do not treat sample IDs as real assets.
    val samples = listOf(
        AudioItem("Contoh Audio Alpha", "1234567890", "Music"),
        AudioItem("Contoh Audio Beta", "9876543210", "DJ Remix")
    )
    val filtered = samples.filter { it.name.contains(query, true) || it.assetId.contains(query) }

    MaterialTheme(colorScheme = darkColorScheme()) {
        Scaffold(containerColor = MaterialTheme.colorScheme.background) { padding ->
            Column(Modifier.fillMaxSize().padding(padding).padding(20.dp)) {
                Text("BOOMBOX AUDIO", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                Text("Temukan Roblox Audio", style = MaterialTheme.typography.headlineMedium)
                Spacer(Modifier.height(6.dp))
                Text("Cari nama audio atau Asset ID", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(20.dp))
                OutlinedTextField(
                    value = query, onValueChange = { query = it },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    singleLine = true,
                    placeholder = { Text("Contoh: DJ, phonk, atau ID...") }
                )
                Spacer(Modifier.height(18.dp))
                Text("Katalog Audio", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(filtered) { audio ->
                        Card(shape = RoundedCornerShape(16.dp)) {
                            Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text(audio.name, style = MaterialTheme.typography.titleSmall)
                                    Text("ID: ${audio.assetId}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(audio.category, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                }
                                TextButton(onClick = {
                                    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                    clipboard.setPrimaryClip(ClipData.newPlainText("Roblox Audio ID", audio.assetId))
                                    Toast.makeText(context, "ID disalin", Toast.LENGTH_SHORT).show()
                                }) { Text("SALIN ID") }
                            }
                        }
                    }
                }
                if (filtered.isEmpty()) Text("Audio tidak ditemukan.", Modifier.padding(top = 20.dp))
            }
        }
    }
}
