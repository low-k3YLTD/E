package com.horseracepredictorapp.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.horseracepredictorapp.data.models.PredictionDisplay
import com.horseracepredictorapp.data.models.PredictionRequest
import com.horseracepredictorapp.data.models.RaceInfo
import com.horseracepredictorapp.ui.components.ErrorState
import com.horseracepredictorapp.ui.components.LoadingIndicator
import com.horseracepredictorapp.ui.components.PredictionCard
import com.horseracepredictorapp.viewmodel.PredictionUiState
import com.horseracepredictorapp.viewmodel.PredictionViewModel

/**
 * Prediction Detail Screen - shows detailed prediction for a race
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PredictionDetailScreen(
    race: RaceInfo,
    onBackClick: () -> Unit,
    predictionViewModel: PredictionViewModel = hiltViewModel()
) {
    var isSaved by remember { mutableStateOf(false) }
    
    val uiState by predictionViewModel.uiState.collectAsState()
    val currentPrediction by predictionViewModel.currentPrediction.collectAsState()
    val errorMessage by predictionViewModel.errorMessage.collectAsState()

    LaunchedEffect(race) {
        // Create prediction request from race info
        val request = PredictionRequest(
            horseName = race.horseName,
            track = race.track,
            raceType = race.raceType,
            distance = race.distance,
            date = race.date,
            daysSinceLastRace = race.daysSinceLastRace,
            winningStreak = race.winningStreak,
            losingStreak = race.losingStreak
        )
        predictionViewModel.predict(request)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(race.horseName) },
                navigationIcon = {
                    IconButton(onClick = onBackClick) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = {
                        isSaved = !isSaved
                        if (isSaved && currentPrediction != null) {
                            val prediction = PredictionDisplay(
                                raceInfo = race,
                                prediction = currentPrediction!!
                            )
                            predictionViewModel.savePrediction(prediction)
                        }
                    }) {
                        Icon(
                            if (isSaved) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                            contentDescription = "Save"
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        }
    ) { paddingValues ->
        when (uiState) {
            PredictionUiState.Loading -> {
                LoadingIndicator(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    message = "Generating prediction..."
                )
            }
            is PredictionUiState.Error -> {
                ErrorState(
                    message = errorMessage ?: "Failed to generate prediction",
                    onRetry = {
                        val request = PredictionRequest(
                            horseName = race.horseName,
                            track = race.track,
                            raceType = race.raceType,
                            distance = race.distance,
                            date = race.date,
                            daysSinceLastRace = race.daysSinceLastRace,
                            winningStreak = race.winningStreak,
                            losingStreak = race.losingStreak
                        )
                        predictionViewModel.predict(request)
                    },
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues)
                )
            }
            else -> {
                if (currentPrediction != null) {
                    LazyColumn(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(paddingValues),
                        verticalArrangement = Arrangement.spacedBy(16.dp),
                        contentPadding = PaddingValues(16.dp)
                    ) {
                        // Race Information
                        item {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(
                                    containerColor = MaterialTheme.colorScheme.surface
                                ),
                                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
                            ) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(16.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = "Race Information",
                                        style = MaterialTheme.typography.titleMedium,
                                        color = MaterialTheme.colorScheme.onSurface
                                    )
                                    
                                    RaceInfoRow("Track", race.track)
                                    RaceInfoRow("Type", race.raceType)
                                    RaceInfoRow("Distance", "${race.distance}m")
                                    RaceInfoRow("Date", race.date)
                                    RaceInfoRow("Days Since Last Race", race.daysSinceLastRace.toString())
                                    RaceInfoRow("Winning Streak", race.winningStreak.toString())
                                    RaceInfoRow("Losing Streak", race.losingStreak.toString())
                                }
                            }
                        }

                        // Prediction Card
                        item {
                            PredictionCard(
                                prediction = currentPrediction!!,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }

                        // Action Buttons
                        item {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 16.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Button(
                                    onClick = { /* Share prediction */ },
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp)
                                ) {
                                    Text("Share")
                                }
                                Button(
                                    onClick = { /* Place bet */ },
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = MaterialTheme.colorScheme.primary
                                    )
                                ) {
                                    Text("Place Bet")
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RaceInfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface
        )
    }
}

