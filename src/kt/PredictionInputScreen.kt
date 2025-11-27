package com.horseracepredictorapp.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.horseracepredictorapp.data.models.PredictionRequest
import com.horseracepredictorapp.ui.components.LoadingIndicator
import com.horseracepredictorapp.ui.components.PredictionCard
import com.horseracepredictorapp.utils.Constants
import com.horseracepredictorapp.viewmodel.PredictionUiState
import com.horseracepredictorapp.viewmodel.PredictionViewModel
import java.text.SimpleDateFormat
import java.util.*

/**
 * Prediction Input Screen - allows users to input race data and get predictions
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PredictionInputScreen(
    onBackClick: () -> Unit,
    predictionViewModel: PredictionViewModel = hiltViewModel()
) {
    var horseName by remember { mutableStateOf("") }
    var selectedTrack by remember { mutableStateOf("") }
    var selectedRaceType by remember { mutableStateOf("") }
    var distance by remember { mutableStateOf("") }
    var selectedDate by remember { mutableStateOf("") }
    var daysSinceLastRace by remember { mutableStateOf("") }
    var winningStreak by remember { mutableStateOf("") }
    var losingStreak by remember { mutableStateOf("") }

    var showTrackDropdown by remember { mutableStateOf(false) }
    var showRaceTypeDropdown by remember { mutableStateOf(false) }
    var showDatePicker by remember { mutableStateOf(false) }

    val uiState by predictionViewModel.uiState.collectAsState()
    val currentPrediction by predictionViewModel.currentPrediction.collectAsState()
    val errorMessage by predictionViewModel.errorMessage.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("New Prediction") },
                navigationIcon = {
                    IconButton(onClick = onBackClick) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        }
    ) { paddingValues ->
        when {
            uiState is PredictionUiState.Loading -> {
                LoadingIndicator(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    message = "Generating prediction..."
                )
            }
            currentPrediction != null -> {
                // Show prediction result
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                    contentPadding = PaddingValues(16.dp)
                ) {
                    item {
                        Text(
                            text = "Prediction Result",
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                    }

                    item {
                        PredictionCard(
                            prediction = currentPrediction!!,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    item {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 16.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = {
                                    predictionViewModel.clearCurrentPrediction()
                                    // Reset form
                                    horseName = ""
                                    selectedTrack = ""
                                    selectedRaceType = ""
                                    distance = ""
                                    selectedDate = ""
                                    daysSinceLastRace = ""
                                    winningStreak = ""
                                    losingStreak = ""
                                },
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                            ) {
                                Text("New Prediction")
                            }
                            Button(
                                onClick = { /* Share prediction */ },
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = MaterialTheme.colorScheme.primary
                                )
                            ) {
                                Text("Share")
                            }
                        }
                    }
                }
            }
            else -> {
                // Show input form
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(16.dp)
                ) {
                    item {
                        OutlinedTextField(
                            value = horseName,
                            onValueChange = { horseName = it },
                            label = { Text("Horse Name") },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true
                        )
                    }

                    item {
                        ExposedDropdownMenuBox(
                            expanded = showTrackDropdown,
                            onExpandedChange = { showTrackDropdown = it }
                        ) {
                            OutlinedTextField(
                                value = selectedTrack,
                                onValueChange = {},
                                label = { Text("Track") },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .menuAnchor(),
                                readOnly = true,
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = showTrackDropdown) }
                            )
                            ExposedDropdownMenu(
                                expanded = showTrackDropdown,
                                onDismissRequest = { showTrackDropdown = false }
                            ) {
                                Constants.NZ_TRACKS.forEach { track ->
                                    DropdownMenuItem(
                                        text = { Text(track) },
                                        onClick = {
                                            selectedTrack = track
                                            showTrackDropdown = false
                                        }
                                    )
                                }
                            }
                        }
                    }

                    item {
                        ExposedDropdownMenuBox(
                            expanded = showRaceTypeDropdown,
                            onExpandedChange = { showRaceTypeDropdown = it }
                        ) {
                            OutlinedTextField(
                                value = selectedRaceType,
                                onValueChange = {},
                                label = { Text("Race Type") },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .menuAnchor(),
                                readOnly = true,
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = showRaceTypeDropdown) }
                            )
                            ExposedDropdownMenu(
                                expanded = showRaceTypeDropdown,
                                onDismissRequest = { showRaceTypeDropdown = false }
                            ) {
                                Constants.RACE_TYPES.forEach { raceType ->
                                    DropdownMenuItem(
                                        text = { Text(raceType) },
                                        onClick = {
                                            selectedRaceType = raceType
                                            showRaceTypeDropdown = false
                                        }
                                    )
                                }
                            }
                        }
                    }

                    item {
                        OutlinedTextField(
                            value = distance,
                            onValueChange = { distance = it },
                            label = { Text("Distance (meters)") },
                            modifier = Modifier.fillMaxWidth(),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true
                        )
                    }

                    item {
                        OutlinedTextField(
                            value = selectedDate,
                            onValueChange = { selectedDate = it },
                            label = { Text("Date (YYYY-MM-DD)") },
                            modifier = Modifier.fillMaxWidth(),
                            trailingIcon = {
                                IconButton(onClick = { showDatePicker = true }) {
                                    Icon(Icons.Default.DateRange, contentDescription = "Pick date")
                                }
                            },
                            singleLine = true
                        )
                    }

                    item {
                        OutlinedTextField(
                            value = daysSinceLastRace,
                            onValueChange = { daysSinceLastRace = it },
                            label = { Text("Days Since Last Race") },
                            modifier = Modifier.fillMaxWidth(),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true
                        )
                    }

                    item {
                        OutlinedTextField(
                            value = winningStreak,
                            onValueChange = { winningStreak = it },
                            label = { Text("Winning Streak") },
                            modifier = Modifier.fillMaxWidth(),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true
                        )
                    }

                    item {
                        OutlinedTextField(
                            value = losingStreak,
                            onValueChange = { losingStreak = it },
                            label = { Text("Losing Streak") },
                            modifier = Modifier.fillMaxWidth(),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true
                        )
                    }

                    if (errorMessage != null) {
                        item {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(
                                    containerColor = MaterialTheme.colorScheme.errorContainer
                                )
                            ) {
                                Text(
                                    text = errorMessage!!,
                                    modifier = Modifier.padding(12.dp),
                                    color = MaterialTheme.colorScheme.error,
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                        }
                    }

                    item {
                        Button(
                            onClick = {
                                if (validateInput(
                                        horseName, selectedTrack, selectedRaceType,
                                        distance, selectedDate, daysSinceLastRace,
                                        winningStreak, losingStreak
                                    )
                                ) {
                                    val request = PredictionRequest(
                                        horseName = horseName,
                                        track = selectedTrack,
                                        raceType = selectedRaceType,
                                        distance = distance.toIntOrNull() ?: 0,
                                        date = selectedDate,
                                        daysSinceLastRace = daysSinceLastRace.toIntOrNull() ?: 0,
                                        winningStreak = winningStreak.toIntOrNull() ?: 0,
                                        losingStreak = losingStreak.toIntOrNull() ?: 0
                                    )
                                    predictionViewModel.predict(request)
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp),
                            enabled = uiState !is PredictionUiState.Loading,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary
                            )
                        ) {
                            Text("Get Prediction")
                        }
                    }
                }
            }
        }
    }
}

private fun validateInput(
    horseName: String,
    track: String,
    raceType: String,
    distance: String,
    date: String,
    daysSinceLastRace: String,
    winningStreak: String,
    losingStreak: String
): Boolean {
    return horseName.isNotBlank() &&
            track.isNotBlank() &&
            raceType.isNotBlank() &&
            distance.isNotBlank() &&
            date.isNotBlank() &&
            daysSinceLastRace.isNotBlank() &&
            winningStreak.isNotBlank() &&
            losingStreak.isNotBlank() &&
            distance.toIntOrNull() != null &&
            daysSinceLastRace.toIntOrNull() != null &&
            winningStreak.toIntOrNull() != null &&
            losingStreak.toIntOrNull() != null
}

