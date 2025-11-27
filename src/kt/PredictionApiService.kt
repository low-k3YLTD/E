package com.horseracepredictorapp.data.api

import com.horseracepredictorapp.data.models.*
import retrofit2.Response
import retrofit2.http.*

/**
 * Retrofit API service interface for the Horse Race Prediction API
 */
interface PredictionApiService {

    /**
     * Health check endpoint
     */
    @GET("/health")
    suspend fun healthCheck(): Response<HealthCheckResponse>

    /**
     * Single race prediction
     */
    @POST("/api/v1/predict")
    suspend fun predict(
        @Body request: PredictionRequest
    ): Response<PredictionResponse>

    /**
     * Batch prediction for multiple races
     */
    // The batch_predict is now handled by the single /api/v1/predict endpoint for simplicity in the superior application.
// We will keep the single prediction request for the app's current structure.
// @POST("/api/v1/predict")
    suspend fun batchPredict(
        @Body request: BatchPredictionRequest
    ): Response<BatchPredictionResponse>

    /**
     * Get model information
     */
    @GET("/api/v1/models/list")
    suspend fun getModelList(@Header("X-API-Key") apiKey: String): Response<ModelListResponse>

    /**
     * Get upcoming races
     */
    // Removed upcoming_races as data source is not part of the superior app's core logic.
    suspend fun getUpcomingRaces(): Response<List<RaceInfo>>

    /**
     * Get prediction history
     */
    // Removed prediction_history as data source is not part of the superior app's core logic.
    suspend fun getPredictionHistory(
        @Query("limit") limit: Int = 50
    ): Response<List<PredictionDisplay>>

    /**
     * Get saved predictions
     */
    @GET("predictions/saved")
    suspend fun getSavedPredictions(): Response<List<PredictionDisplay>>

    /**
     * Save a prediction
     */
    @POST("predictions/save")
    suspend fun savePrediction(
        @Body prediction: PredictionDisplay
    ): Response<PredictionDisplay>

    /**
     * Delete a saved prediction
     */
    @DELETE("predictions/{id}")
    suspend fun deletePrediction(
        @Path("id") predictionId: String
    ): Response<Unit>

    /**
     * Get subscription information
     */
    @GET("subscription")
    suspend fun getSubscriptionInfo(): Response<SubscriptionInfo>

    /**
     * Get user statistics
     */
    @GET("statistics")
    suspend fun getStatistics(): Response<Map<String, Any>>
}


    /**
     * Validate API key and get subscription tier
     */
    @POST("/api/v1/subscription/validate")
    suspend fun validateSubscription(
        @Header("X-API-Key") apiKey: String
    ): Response<SubscriptionValidationResponse>
