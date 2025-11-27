package com.horseracepredictorapp.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.horseracepredictorapp.data.models.PredictionDisplay
import com.horseracepredictorapp.ui.components.EmptyState
import com.horseracepredictorapp.ui.components.ErrorState
import com.horseracepredictorapp.ui.components.LoadingIndicator
import com.horseracepredictorapp.ui.components.PredictionCard
import com.horseracepredictorapp.viewmodel.PredictionUiState
import com.horseracepredictorapp.viewmodel.PredictionViewModel

/**
 * Saved Predictions Screen - displays user's saved predictions
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SavedPredictionsScreen(
    onBackClick: () -> Unit,
    onPredictionClick: (PredictionDisplay) -> Unit,
    predictionViewModel: PredictionViewModel = hiltViewModel()
) {
    var selectedPredictionForDelete by remember { mutableStateOf<PredictionDisplay?>(null) }
    var showDeleteDialog by remember { mutableStateOf(false) }

    val uiState by predictionViewModel.uiState.collectAsState()
    val savedPredictions by predictionViewModel.savedPredictions.collectAsState()
    val errorMessage by predictionViewModel.errorMessage.collectAsState()

    LaunchedEffect(Unit) {
        predictionViewModel.loadSavedPredictions()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Saved Predictions") },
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
        when (uiState) {
            PredictionUiState.Loading -> {
                LoadingIndicator(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    message = "Loading predictions..."
                )
            }
            is PredictionUiState.Error -> {
                ErrorState(
                    message = errorMessage ?: "Failed to load predictions",
                    onRetry = { predictionViewModel.loadSavedPredictions() },
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues)
                )
            }
            else -> {
                if (savedPredictions.isEmpty()) {
                    EmptyState(
                        message = "No saved predictions yet. Create your first prediction!",
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(paddingValues)
                    )
                } else {
                    LazyColumn(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(paddingValues),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                        contentPadding = PaddingValues(8.dp)
                    ) {
                        items(savedPredictions) { prediction ->
                            PredictionItemCard(
                                prediction = prediction,
                                onCardClick = { onPredictionClick(prediction) },
                                onDeleteClick = {
                                    selectedPredictionForDelete = prediction
                                    showDeleteDialog = true
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    // Delete Confirmation Dialog
    if (showDeleteDialog && selectedPredictionForDelete != null) {
        AlertDialog(
            onDismissRequest = { showDeleteDialog = false },
            title = { Text("Delete Prediction") },
            text = { Text("Are you sure you want to delete this prediction?") },
            confirmButton = {
                TextButton(
                    onClick = {
                        predictionViewModel.deletePrediction(selectedPredictionForDelete!!.raceInfo.id)
                        showDeleteDialog = false
                        selectedPredictionForDelete = null
                    }
                ) {
                    Text("Delete")
                }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteDialog = false }) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
private fun PredictionItemCard(
    prediction: PredictionDisplay,
    onCardClick: () -> Unit,
    onDeleteClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier
            .fillMaxWidth()
            .padding(8.dp),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
        onClick = onCardClick
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Header with delete button
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = prediction.raceInfo.horseName,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        text = "${prediction.raceInfo.track} - ${prediction.raceInfo.raceType}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                IconButton(onClick = onDeleteClick) {
                    Icon(
                        Icons.Default.Delete,
                        contentDescription = "Delete",
                        tint = MaterialTheme.colorScheme.error
                    )
                }
            }

            Divider(color = MaterialTheme.colorScheme.outlineVariant)

            // Prediction info
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Prediction",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = if (prediction.prediction.ensemble.prediction == 1) "Will Win" else "Will Not Win",
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "Confidence",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = String.format("%.1f%%", prediction.prediction.ensemble.probability * 100),
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
            }

            // Date saved
            Text(
                text = "Saved: ${java.text.SimpleDateFormat("MMM dd, yyyy HH:mm", java.util.Locale.getDefault()).format(java.util.Date(prediction.savedAt))}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

