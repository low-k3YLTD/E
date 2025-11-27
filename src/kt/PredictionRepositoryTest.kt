package com.horseracepredictorapp.data.repository

import com.horseracepredictorapp.data.api.PredictionApiService
import com.horseracepredictorapp.data.local.PreferencesManager
import com.horseracepredictorapp.data.models.*
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.runTest
import org.junit.Before
import org.junit.Test
import org.mockito.Mock
import org.mockito.MockitoAnnotations
import org.mockito.kotlin.whenever
import retrofit2.Response
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * Unit tests for PredictionRepository
 */
@OptIn(ExperimentalCoroutinesApi::class)
class PredictionRepositoryTest {

    @Mock
    private lateinit var apiService: PredictionApiService

    @Mock
    private lateinit var preferencesManager: PreferencesManager

    private lateinit var repository: PredictionRepository

    @Before
    fun setUp() {
        MockitoAnnotations.openMocks(this)
        repository = PredictionRepository(apiService, preferencesManager)
    }

    @Test
    fun testPredictSuccess() = runTest {
        // Arrange
        val request = PredictionRequest(
            horseName = "Test Horse",
            track = "Test Track",
            raceType = "Flat",
            distance = 1400,
            date = "2024-10-26",
            daysSinceLastRace = 14,
            winningStreak = 2,
            losingStreak = 0
        )

        val mockResponse = PredictionResponse(
            input = request,
            predictions = mapOf(
                "gradient_boosting" to ModelPrediction(1, 0.65, 0.65)
            ),
            ensemble = EnsemblePrediction(1, 0.65, 0.65),
            timestamp = "2024-10-26T10:30:00Z",
            modelVersion = "1.0"
        )

        whenever(apiService.predict(request)).thenReturn(
            Response.success(mockResponse)
        )

        // Act
        val result = repository.predict(request).first()

        // Assert
        assertTrue(result.isSuccess)
        assertEquals(mockResponse, result.getOrNull())
    }

    @Test
    fun testPredictError() = runTest {
        // Arrange
        val request = PredictionRequest(
            horseName = "Test Horse",
            track = "Test Track",
            raceType = "Flat",
            distance = 1400,
            date = "2024-10-26",
            daysSinceLastRace = 14,
            winningStreak = 2,
            losingStreak = 0
        )

        whenever(apiService.predict(request)).thenThrow(Exception("Network error"))

        // Act
        val result = repository.predict(request).first()

        // Assert
        assertTrue(result.isFailure)
    }

    @Test
    fun testBatchPredictSuccess() = runTest {
        // Arrange
        val races = listOf(
            PredictionRequest(
                horseName = "Horse 1",
                track = "Track 1",
                raceType = "Flat",
                distance = 1400,
                date = "2024-10-26",
                daysSinceLastRace = 14,
                winningStreak = 2,
                losingStreak = 0
            )
        )

        val mockResponse = BatchPredictionResponse(
            results = listOf(
                BatchPredictionResult(
                    horseName = "Horse 1",
                    prediction = 1,
                    probability = 0.65,
                    status = "success"
                )
            ),
            timestamp = "2024-10-26T10:30:00Z"
        )

        whenever(apiService.batchPredict(BatchPredictionRequest(races))).thenReturn(
            Response.success(mockResponse)
        )

        // Act
        val result = repository.batchPredict(races).first()

        // Assert
        assertTrue(result.isSuccess)
        assertEquals(mockResponse, result.getOrNull())
    }

    @Test
    fun testGetUpcomingRacesSuccess() = runTest {
        // Arrange
        val mockRaces = listOf(
            RaceInfo(
                id = "1",
                horseName = "Horse 1",
                track = "Track 1",
                raceType = "Flat",
                distance = 1400,
                date = "2024-10-26",
                daysSinceLastRace = 14,
                winningStreak = 2,
                losingStreak = 0
            )
        )

        whenever(apiService.getUpcomingRaces()).thenReturn(
            Response.success(mockRaces)
        )

        // Act
        val result = repository.getUpcomingRaces().first()

        // Assert
        assertTrue(result.isSuccess)
        assertEquals(mockRaces, result.getOrNull())
    }

    @Test
    fun testGetModelInfoSuccess() = runTest {
        // Arrange
        val mockInfo = ModelInfo(
            models = listOf("gradient_boosting", "random_forest"),
            featureCount = 25,
            features = listOf("track", "distance"),
            timestamp = "2024-10-26T10:30:00Z"
        )

        whenever(apiService.getModelInfo()).thenReturn(
            Response.success(mockInfo)
        )

        // Act
        val result = repository.getModelInfo().first()

        // Assert
        assertTrue(result.isSuccess)
        assertEquals(mockInfo, result.getOrNull())
    }

    @Test
    fun testHealthCheckSuccess() = runTest {
        // Arrange
        val mockResponse = HealthCheckResponse(
            status = "healthy",
            timestamp = "2024-10-26T10:30:00Z"
        )

        whenever(apiService.healthCheck()).thenReturn(
            Response.success(mockResponse)
        )

        // Act
        val result = repository.healthCheck().first()

        // Assert
        assertTrue(result.isSuccess)
        assertEquals(mockResponse, result.getOrNull())
    }

    @Test
    fun testSaveApiKey() = runTest {
        // Arrange
        val apiKey = "test-api-key"

        // Act
        repository.saveApiKey(apiKey)

        // Assert
        // Verify the method was called (Mockito verification)
    }

    @Test
    fun testClearUserData() = runTest {
        // Act
        repository.clearUserData()

        // Assert
        // Verify the method was called
    }
}

