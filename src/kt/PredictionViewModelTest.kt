package com.horseracepredictorapp.viewmodel

import com.horseracepredictorapp.data.models.*
import com.horseracepredictorapp.data.repository.PredictionRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.mockito.Mock
import org.mockito.MockitoAnnotations
import org.mockito.kotlin.whenever
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

/**
 * Unit tests for PredictionViewModel
 */
@OptIn(ExperimentalCoroutinesApi::class)
class PredictionViewModelTest {

    @Mock
    private lateinit var repository: PredictionRepository

    private lateinit var viewModel: PredictionViewModel
    private val testDispatcher = StandardTestDispatcher()

    @Before
    fun setUp() {
        MockitoAnnotations.openMocks(this)
        Dispatchers.setMain(testDispatcher)
        viewModel = PredictionViewModel(repository)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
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
                "gradient_boosting" to ModelPrediction(1, 0.65, 0.65),
                "random_forest" to ModelPrediction(1, 0.62, 0.62),
                "logistic_regression" to ModelPrediction(1, 0.59, 0.59)
            ),
            ensemble = EnsemblePrediction(1, 0.62, 0.62),
            timestamp = "2024-10-26T10:30:00Z",
            modelVersion = "1.0"
        )

        whenever(repository.predict(request)).thenReturn(
            flowOf(Result.success(mockResponse))
        )

        // Act
        viewModel.predict(request)
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(PredictionUiState.Success, viewModel.uiState.value)
        assertNotNull(viewModel.currentPrediction.value)
        assertEquals(mockResponse, viewModel.currentPrediction.value)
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

        val error = Exception("Network error")
        whenever(repository.predict(request)).thenReturn(
            flowOf(Result.failure(error))
        )

        // Act
        viewModel.predict(request)
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(true, viewModel.uiState.value is PredictionUiState.Error)
        assertNotNull(viewModel.errorMessage.value)
    }

    @Test
    fun testLoadUpcomingRacesSuccess() = runTest {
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

        whenever(repository.getUpcomingRaces()).thenReturn(
            flowOf(Result.success(mockRaces))
        )

        // Act
        viewModel.loadUpcomingRaces()
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(PredictionUiState.Success, viewModel.uiState.value)
        assertEquals(mockRaces, viewModel.upcomingRaces.value)
    }

    @Test
    fun testClearError() = runTest {
        // Arrange
        viewModel.errorMessage.value = "Test error"

        // Act
        viewModel.clearError()

        // Assert
        assertNull(viewModel.errorMessage.value)
    }

    @Test
    fun testClearCurrentPrediction() = runTest {
        // Arrange
        val mockPrediction = PredictionResponse(
            input = PredictionRequest(
                horseName = "Test",
                track = "Test",
                raceType = "Flat",
                distance = 1400,
                date = "2024-10-26",
                daysSinceLastRace = 14,
                winningStreak = 2,
                losingStreak = 0
            ),
            predictions = emptyMap(),
            ensemble = EnsemblePrediction(1, 0.6, 0.6),
            timestamp = "2024-10-26T10:30:00Z",
            modelVersion = "1.0"
        )
        viewModel.currentPrediction.value = mockPrediction

        // Act
        viewModel.clearCurrentPrediction()

        // Assert
        assertNull(viewModel.currentPrediction.value)
    }

    @Test
    fun testResetUiState() = runTest {
        // Arrange
        viewModel.uiState.value = PredictionUiState.Success

        // Act
        viewModel.resetUiState()

        // Assert
        assertEquals(PredictionUiState.Idle, viewModel.uiState.value)
    }
}

