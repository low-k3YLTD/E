package com.horseracepredictorapp.data.repository

import com.horseracepredictorapp.data.api.PredictionApiService
import com.horseracepredictorapp.data.local.PreferencesManager
import com.horseracepredictorapp.data.models.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import timber.log.Timber
import javax.inject.Inject

/**
 * Repository for handling prediction data operations
 */
class PredictionRepository @Inject constructor(
    private val apiService: PredictionApiService,
    private val preferencesManager: PreferencesManager
) {

    /**
     * Make a single prediction
     */
    fun predict(request: PredictionRequest): Flow<Result<PredictionResponse>> = flow {
        try {
            val response = apiService.predict(request)
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error making prediction")
            emit(Result.failure(e))
        }
    }

    /**
     * Make batch predictions
     */
    fun batchPredict(races: List<PredictionRequest>): Flow<Result<BatchPredictionResponse>> = flow {
        try {
            val request = BatchPredictionRequest(races)
            val response = apiService.batchPredict(request)
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error making batch prediction")
            emit(Result.failure(e))
        }
    }

    /**
     * Get model information
     */
    fun getModelInfo(): Flow<Result<ModelInfo>> = flow {
        try {
            val response = apiService.getModelInfo()
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error getting model info")
            emit(Result.failure(e))
        }
    }

    /**
     * Get upcoming races
     */
    fun getUpcomingRaces(): Flow<Result<List<RaceInfo>>> = flow {
        try {
            val response = apiService.getUpcomingRaces()
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error getting upcoming races")
            emit(Result.failure(e))
        }
    }

    /**
     * Get prediction history
     */
    fun getPredictionHistory(limit: Int = 50): Flow<Result<List<PredictionDisplay>>> = flow {
        try {
            val response = apiService.getPredictionHistory(limit)
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error getting prediction history")
            emit(Result.failure(e))
        }
    }

    /**
     * Get saved predictions
     */
    fun getSavedPredictions(): Flow<Result<List<PredictionDisplay>>> = flow {
        try {
            val response = apiService.getSavedPredictions()
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error getting saved predictions")
            emit(Result.failure(e))
        }
    }

    /**
     * Save a prediction
     */
    fun savePrediction(prediction: PredictionDisplay): Flow<Result<PredictionDisplay>> = flow {
        try {
            val response = apiService.savePrediction(prediction)
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error saving prediction")
            emit(Result.failure(e))
        }
    }

    /**
     * Delete a saved prediction
     */
    fun deletePrediction(predictionId: String): Flow<Result<Unit>> = flow {
        try {
            val response = apiService.deletePrediction(predictionId)
            if (response.isSuccessful) {
                emit(Result.success(Unit))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error deleting prediction")
            emit(Result.failure(e))
        }
    }

    /**
     * Get subscription information
     */
    fun getSubscriptionInfo(): Flow<Result<SubscriptionInfo>> = flow {
        try {
            val response = apiService.getSubscriptionInfo()
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error getting subscription info")
            emit(Result.failure(e))
        }
    }

    /**
     * Get user statistics
     */
    fun getStatistics(): Flow<Result<Map<String, Any>>> = flow {
        try {
            val response = apiService.getStatistics()
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Error getting statistics")
            emit(Result.failure(e))
        }
    }

    /**
     * Health check
     */
    fun healthCheck(): Flow<Result<HealthCheckResponse>> = flow {
        try {
            val response = apiService.healthCheck()
            if (response.isSuccessful && response.body() != null) {
                emit(Result.success(response.body()!!))
            } else {
                emit(Result.failure(Exception("API Error: ${response.code()}")))
            }
        } catch (e: Exception) {
            Timber.e(e, "Health check failed")
            emit(Result.failure(e))
        }
    }

    /**
     * Save API key locally
     */
    suspend fun saveApiKey(apiKey: String) {
        preferencesManager.saveApiKey(apiKey)
    }

    /**
     * Get API key
     */
    fun getApiKey(): Flow<String?> {
        return preferencesManager.getApiKey()
    }

    /**
     * Save user information
     */
    suspend fun saveUserInfo(userId: String, email: String, subscriptionTier: String) {
        preferencesManager.saveUserId(userId)
        preferencesManager.saveUserEmail(email)
        preferencesManager.saveSubscriptionTier(subscriptionTier)
    }

    /**
     * Clear user data (logout)
     */
    suspend fun clearUserData() {
        preferencesManager.clearAll()
    }
}

