package com.horseracepredictorapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.horseracepredictorapp.data.api.ApiClient
import com.horseracepredictorapp.data.models.SubscriptionInfo
import com.horseracepredictorapp.data.repository.PredictionRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import timber.log.Timber
import javax.inject.Inject

/**
 * ViewModel for managing user-related state and operations
 */
@HiltViewModel
class UserViewModel @Inject constructor(
    private val repository: PredictionRepository
) : ViewModel() {

    // User state
    private val _userId = MutableStateFlow<String?>(null)
    val userId: StateFlow<String?> = _userId.asStateFlow()

    private val _userEmail = MutableStateFlow<String?>(null)
    val userEmail: StateFlow<String?> = _userEmail.asStateFlow()

    private val _apiKey = MutableStateFlow<String?>(null)
    val apiKey: StateFlow<String?> = _apiKey.asStateFlow()

    private val _subscriptionTier = MutableStateFlow<String>("free")
    val subscriptionTier: StateFlow<String> = _subscriptionTier.asStateFlow()

    private val _subscriptionInfo = MutableStateFlow<SubscriptionInfo?>(null)
    val subscriptionInfo: StateFlow<SubscriptionInfo?> = _subscriptionInfo.asStateFlow()

    // UI State
    private val _uiState = MutableStateFlow<UserUiState>(UserUiState.Idle)
    val uiState: StateFlow<UserUiState> = _uiState.asStateFlow()

    // Error handling
    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    // Statistics
    private val _statistics = MutableStateFlow<Map<String, Any>>(emptyMap())
    val statistics: StateFlow<Map<String, Any>> = _statistics.asStateFlow()

    init {
        loadUserData()
    }

    /**
     * Load user data from local storage
     */
    private fun loadUserData() {
        viewModelScope.launch {
            repository.getApiKey().collect { key ->
                _apiKey.value = key
                if (key != null) {
                    ApiClient.setApiKey(key)
                }
            }
        }
    }

    /**
     * Login with API key
     */
    fun login(email: String, apiKey: String) {
        viewModelScope.launch {
            _uiState.value = UserUiState.Loading
            try {
                // Validate API key with health check
                repository.healthCheck().collect { result ->
                    result.onSuccess {
                        // Save user data
                        repository.saveApiKey(apiKey)
                        _apiKey.value = apiKey
                        _userEmail.value = email
                        ApiClient.setApiKey(apiKey)
                        
                        // Load subscription info
                        loadSubscriptionInfo()
                        
                        _uiState.value = UserUiState.Success
                        _errorMessage.value = null
                    }.onFailure { error ->
                        _errorMessage.value = "Invalid API key or network error"
                        _uiState.value = UserUiState.Error("Invalid API key")
                        Timber.e(error, "Login failed")
                    }
                }
            } catch (e: Exception) {
                _errorMessage.value = e.message ?: "Login failed"
                _uiState.value = UserUiState.Error(e.message ?: "Unknown error")
                Timber.e(e, "Login error")
            }
        }
    }

    /**
     * Logout
     */
    fun logout() {
        viewModelScope.launch {
            try {
                repository.clearUserData()
                _userId.value = null
                _userEmail.value = null
                _apiKey.value = null
                _subscriptionTier.value = "free"
                _subscriptionInfo.value = null
                _uiState.value = UserUiState.Idle
                _errorMessage.value = null
            } catch (e: Exception) {
                _errorMessage.value = e.message ?: "Logout failed"
                Timber.e(e, "Logout error")
            }
        }
    }

    /**
     * Load subscription information
     */
    fun loadSubscriptionInfo() {
        viewModelScope.launch {
            repository.getSubscriptionInfo().collect { result ->
                result.onSuccess { info ->
                    _subscriptionInfo.value = info
                    _subscriptionTier.value = info.tier
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Failed to load subscription info"
                    Timber.e(error, "Failed to load subscription info")
                }
            }
        }
    }

    /**
     * Load user statistics
     */
    fun loadStatistics() {
        viewModelScope.launch {
            repository.getStatistics().collect { result ->
                result.onSuccess { stats ->
                    _statistics.value = stats
                    _errorMessage.value = null
                }.onFailure { error ->
                    _errorMessage.value = error.message ?: "Failed to load statistics"
                    Timber.e(error, "Failed to load statistics")
                }
            }
        }
    }

    /**
     * Check if user is logged in
     */
    fun isLoggedIn(): Boolean {
        return _apiKey.value != null && _userEmail.value != null
    }

    /**
     * Update API key
     */
    fun updateApiKey(newApiKey: String) {
        viewModelScope.launch {
            try {
                repository.saveApiKey(newApiKey)
                _apiKey.value = newApiKey
                ApiClient.setApiKey(newApiKey)
                _errorMessage.value = null
            } catch (e: Exception) {
                _errorMessage.value = e.message ?: "Failed to update API key"
                Timber.e(e, "Failed to update API key")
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
     * Reset UI state
     */
    fun resetUiState() {
        _uiState.value = UserUiState.Idle
    }
}

/**
 * UI State for user operations
 */
sealed class UserUiState {
    data object Idle : UserUiState()
    data object Loading : UserUiState()
    data object Success : UserUiState()
    data class Error(val message: String) : UserUiState()
}

