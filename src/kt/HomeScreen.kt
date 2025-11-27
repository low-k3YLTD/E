package com.horseracepredictorapp.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.horseracepredictorapp.data.models.RaceInfo
import com.horseracepredictorapp.ui.components.EmptyState
import com.horseracepredictorapp.ui.components.ErrorState
import com.horseracepredictorapp.ui.components.LoadingIndicator
import com.horseracepredictorapp.ui.components.RaceCard
import com.horseracepredictorapp.ui.components.SubscriptionBanner
import com.horseracepredictorapp.viewmodel.PredictionUiState
import com.horseracepredictorapp.viewmodel.PredictionViewModel
import com.horseracepredictorapp.viewmodel.UserViewModel

/**
 * Home Screen - displays upcoming races and predictions
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onRaceClick: (RaceInfo) -> Unit,
    onSettingsClick: () -> Unit,
    onPredictionHistoryClick: () -> Unit,
    predictionViewModel: PredictionViewModel = hiltViewModel(),
    userViewModel: UserViewModel = hiltViewModel()
) {
    val uiState by predictionViewModel.uiState.collectAsState()
    val upcomingRaces by predictionViewModel.upcomingRaces.collectAsState()
    val errorMessage by predictionViewModel.errorMessage.collectAsState()
    val subscriptionTier by userViewModel.subscriptionTier.collectAsState()

    LaunchedEffect(Unit) {
        predictionViewModel.loadUpcomingRaces()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Equine Oracle") },
                actions = {
                    IconButton(onClick = onSettingsClick) {
                        Icon(Icons.Default.Settings, contentDescription = "Settings")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = onPredictionHistoryClick,
                containerColor = MaterialTheme.colorScheme.primary
            ) {
                Icon(Icons.Default.Add, contentDescription = "View History")
            }
        }
    ) { paddingValues ->
        when (uiState) {
            PredictionUiState.Loading -> {
                LoadingIndicator(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    message = "Loading races..."
                )
            }
            is PredictionUiState.Error -> {
                ErrorState(
                    message = errorMessage ?: "Failed to load races",
                    onRetry = { predictionViewModel.loadUpcomingRaces() },
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues)
                )
            }
            else -> {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    contentPadding = PaddingValues(8.dp)
                ) {
                    item {
                        SubscriptionBanner(
                            tier = subscriptionTier,
                            isActive = true,
                            onUpgradeClick = { /* Handle upgrade */ }
                        )
                    }

                    if (upcomingRaces.isEmpty()) {
                        item {
                            EmptyState(
                                message = "No upcoming races available",
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                    } else {
                        items(upcomingRaces) { race ->
                            RaceCard(
                                race = race,
                                onClick = { onRaceClick(race) }
                            )
                        }
                    }
                }
            }
        }
    }
}

