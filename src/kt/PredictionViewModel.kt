package com.horseracepredictorapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.horseracepredictorapp.data.models.*
import com.horseracepredictorapp.data.repository.PredictionRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import timber.log.Timber
import javax.inject.Inject

/**
 * ViewModel for managing prediction-related state and operations
 */
@HiltViewModel
class PredictionViewModel @Inject constructor(
    private val repository: PredictionRepository
) : ViewModel() {

    // UI State
    private val _uiState = MutableStateFlow<PredictionUiState>(PredictionUiState.Idle)
    val uiState: StateFlow<PredictionUiState> = _uiState.asStateFlow()

    // Upcoming Races
    private val _upcomingRaces = MutableStateFlow<List<RaceInfo>>(emptyList())
    val upcomingRaces: StateFlow<List<RaceInfo>> = _upcomingRaces.asStateFlow()

    // Current Prediction
    private val _currentPrediction = MutableStateFlow<PredictionResponse?>(null)
    val currentPrediction: StateFlow<PredictionResponse?> = _currentPrediction.asStateFlow()

    // Saved Predictions
    private val _savedPredictions = MutableStateFlow<List<PredictionDisplay>>(emptyList())
    val savedPredictions: StateFlow<List<PredictionDisplay>> = _savedPredictions.asStateFlow()

    // Prediction History
    private val _predictionHistory = MutableStateFlow<List<PredictionDisplay>>(emptyList())
    val predictionHistory: StateFlow<List<PredictionDisplay>> = _predictionHistory.asStateFlow()

    // Model Info
    private val _modelInfo = MutableStateFlow<ModelInfo?>(null)
    val modelInfo: StateFlow<ModelInfo?> = _modelInfo.asStateFlow()

    // Error handling
    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    /**
     * Make a prediction
     */
    fun predict(request: PredictionRequest) {
        viewModelScope.launch {
            _uiState.value = PredictionUiState.Loading
            repository.predict(request).collect { result ->
                result.onSuccess { prediction ->
                    _currentPrediction.value = prediction
                    _uiState.value = PredictionUiState.Success
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Unknown error"
                    _uiState.value = PredictionUiState.Error(error.message ?: "Unknown error")
                    Timber.e(error, "Prediction failed")
                }
            }
        }
    }

    /**
     * Make batch predictions
     */
    fun batchPredict(races: List<PredictionRequest>) {
        viewModelScope.launch {
            _uiState.value = PredictionUiState.Loading
            repository.batchPredict(races).collect { result ->
                result.onSuccess { batchResponse ->
                    _uiState.value = PredictionUiState.Success
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Unknown error"
                    _uiState.value = PredictionUiState.Error(error.message ?: "Unknown error")
                    Timber.e(error, "Batch prediction failed")
                }
            }
        }
    }

    /**
     * Load upcoming races
     */
    fun loadUpcomingRaces() {
        viewModelScope.launch {
            _uiState.value = PredictionUiState.Loading
            repository.getUpcomingRaces().collect { result ->
                result.onSuccess { races ->
                    _upcomingRaces.value = races
                    _uiState.value = PredictionUiState.Success
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Unknown error"
                    _uiState.value = PredictionUiState.Error(error.message ?: "Unknown error")
                    Timber.e(error, "Failed to load upcoming races")
                }
            }
        }
    }

    /**
     * Load saved predictions
     */
    fun loadSavedPredictions() {
        viewModelScope.launch {
            _uiState.value = PredictionUiState.Loading
            repository.getSavedPredictions().collect { result ->
                result.onSuccess { predictions ->
                    _savedPredictions.value = predictions
                    _uiState.value = PredictionUiState.Success
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Unknown error"
                    _uiState.value = PredictionUiState.Error(error.message ?: "Unknown error")
                    Timber.e(error, "Failed to load saved predictions")
                }
            }
        }
    }

    /**
     * Load prediction history
     */
    fun loadPredictionHistory(limit: Int = 50) {
        viewModelScope.launch {
            _uiState.value = PredictionUiState.Loading
            repository.getPredictionHistory(limit).collect { result ->
                result.onSuccess { predictions ->
                    _predictionHistory.value = predictions
                    _uiState.value = PredictionUiState.Success
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Unknown error"
                    _uiState.value = PredictionUiState.Error(error.message ?: "Unknown error")
                    Timber.e(error, "Failed to load prediction history")
                }
            }
        }
    }

    /**
     * Save a prediction
     */
    fun savePrediction(prediction: PredictionDisplay) {
        viewModelScope.launch {
            repository.savePrediction(prediction).collect { result ->
                result.onSuccess {
                    _errorMessage.value = null
                    // Refresh saved predictions
                    loadSavedPredictions()
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Failed to save prediction"
                    Timber.e(error, "Failed to save prediction")
                }
            }
        }
    }

    /**
     * Delete a saved prediction
     */
    fun deletePrediction(predictionId: String) {
        viewModelScope.launch {
            repository.deletePrediction(predictionId).collect { result ->
                result.onSuccess {
                    _errorMessage.value = null
                    // Refresh saved predictions
                    loadSavedPredictions()
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Failed to delete prediction"
                    Timber.e(error, "Failed to delete prediction")
                }
            }
        }
    }

    /**
     * Load model information
     */
    fun loadModelInfo() {
        viewModelScope.launch {
            repository.getModelInfo().collect { result ->
                result.onSuccess { info ->
                    _modelInfo.value = info
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Unknown error"
                    Timber.e(error, "Failed to load model info")
                }
            }
        }
    }

    /**
     * Clear error message
     */
    fun clearError() {
        _errorMessage.value = null
    }

    /**
     * Clear current prediction
     */
    fun clearCurrentPrediction() {
        _currentPrediction.value = null
    }

    /**
     * Reset UI state
     */
    fun resetUiState() {
        _uiState.value = PredictionUiState.Idle
    }
}

/**
 * UI State for prediction operations
 */
sealed class PredictionUiState {
    data object Idle : PredictionUiState()
    data object Loading : PredictionUiState()
    data object Success : PredictionUiState()
    data class Error(val message: String) : PredictionUiState()
}

