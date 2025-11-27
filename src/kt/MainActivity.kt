package com.horseracepredictorapp

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.horseracepredictorapp.data.models.RaceInfo
import com.horseracepredictorapp.ui.screens.HomeScreen
import com.horseracepredictorapp.ui.screens.LoginScreen
import com.horseracepredictorapp.ui.screens.PredictionDetailScreen
import com.horseracepredictorapp.ui.screens.SettingsScreen
import com.horseracepredictorapp.ui.theme.HorseRacePredictorTheme
import com.horseracepredictorapp.utils.NavRoutes
import com.horseracepredictorapp.viewmodel.UserViewModel
import dagger.hilt.android.AndroidEntryPoint
import timber.log.Timber

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        // Initialize Timber for logging
        if (BuildConfig.DEBUG) {
            Timber.plant(Timber.DebugTree())
        }

        setContent {
            HorseRacePredictorTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    val navController = rememberNavController()
                    val userViewModel: UserViewModel = hiltViewModel()
                    val isLoggedIn by userViewModel.apiKey.collectAsState()

                    NavHost(
                        navController = navController,
                        startDestination = if (isLoggedIn != null) NavRoutes.HOME else NavRoutes.LOGIN
                    ) {
                        composable(NavRoutes.LOGIN) {
                            LoginScreen(
                                onLoginSuccess = {
                                    navController.navigate(NavRoutes.HOME) {
                                        popUpTo(NavRoutes.LOGIN) { inclusive = true }
                                    }
                                }
                            )
                        }

                        composable(NavRoutes.HOME) {
                            HomeScreen(
                                onRaceClick = { race ->
                                    // Pass race data through navigation
                                    navController.currentBackStackEntry?.savedStateHandle?.set(
                                        "race_data",
                                        race
                                    )
                                    navController.navigate(NavRoutes.PREDICTION_DETAIL)
                                },
                                onSettingsClick = {
                                    navController.navigate(NavRoutes.SETTINGS)
                                },
                                onPredictionHistoryClick = {
                                    navController.navigate(NavRoutes.PREDICTION_HISTORY)
                                }
                            )
                        }

                        composable(NavRoutes.PREDICTION_DETAIL) {
                            val raceData = navController.previousBackStackEntry?.savedStateHandle?.get<RaceInfo>("race_data")
                            if (raceData != null) {
                                PredictionDetailScreen(
                                    race = raceData,
                                    onBackClick = {
                                        navController.popBackStack()
                                    }
                                )
                            }
                        }

                        composable(NavRoutes.SETTINGS) {
                            SettingsScreen(
                                onBackClick = {
                                    navController.popBackStack()
                                },
                                onLogoutSuccess = {
                                    navController.navigate(NavRoutes.LOGIN) {
                                        popUpTo(NavRoutes.HOME) { inclusive = true }
                                    }
                                }
                            )
                        }

                        composable(NavRoutes.PREDICTION_HISTORY) {
                            // Placeholder for prediction history screen
                            HomeScreen(
                                onRaceClick = { race ->
                                    navController.currentBackStackEntry?.savedStateHandle?.set(
                                        "race_data",
                                        race
                                    )
                                    navController.navigate(NavRoutes.PREDICTION_DETAIL)
                                },
                                onSettingsClick = {
                                    navController.navigate(NavRoutes.SETTINGS)
                                },
                                onPredictionHistoryClick = {
                                    navController.popBackStack()
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

object BuildConfig {
    const val DEBUG = true
}

