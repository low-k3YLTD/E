package com.horseracepredictorapp.viewmodel

import com.horseracepredictorapp.data.models.HealthCheckResponse
import com.horseracepredictorapp.data.models.SubscriptionInfo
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
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/**
 * Unit tests for UserViewModel
 */
@OptIn(ExperimentalCoroutinesApi::class)
class UserViewModelTest {

    @Mock
    private lateinit var repository: PredictionRepository

    private lateinit var viewModel: UserViewModel
    private val testDispatcher = StandardTestDispatcher()

    @Before
    fun setUp() {
        MockitoAnnotations.openMocks(this)
        Dispatchers.setMain(testDispatcher)
        viewModel = UserViewModel(repository)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun testLoginSuccess() = runTest {
        // Arrange
        val email = "test@example.com"
        val apiKey = "test-api-key-12345"

        val mockHealthCheck = HealthCheckResponse(
            status = "healthy",
            timestamp = "2024-10-26T10:30:00Z"
        )

        whenever(repository.healthCheck()).thenReturn(
            flowOf(Result.success(mockHealthCheck))
        )

        whenever(repository.saveApiKey(apiKey)).thenReturn(Unit)

        // Act
        viewModel.login(email, apiKey)
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(UserUiState.Success, viewModel.uiState.value)
        assertEquals(apiKey, viewModel.apiKey.value)
        assertEquals(email, viewModel.userEmail.value)
    }

    @Test
    fun testLoginFailure() = runTest {
        // Arrange
        val email = "test@example.com"
        val apiKey = "invalid-key"

        val error = Exception("Invalid API key")
        whenever(repository.healthCheck()).thenReturn(
            flowOf(Result.failure(error))
        )

        // Act
        viewModel.login(email, apiKey)
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(true, viewModel.uiState.value is UserUiState.Error)
        assertNotNull(viewModel.errorMessage.value)
    }

    @Test
    fun testLogout() = runTest {
        // Arrange
        viewModel.apiKey.value = "test-key"
        viewModel.userEmail.value = "test@example.com"

        whenever(repository.clearUserData()).thenReturn(Unit)

        // Act
        viewModel.logout()
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(null, viewModel.apiKey.value)
        assertEquals(null, viewModel.userEmail.value)
        assertEquals("free", viewModel.subscriptionTier.value)
    }

    @Test
    fun testLoadSubscriptionInfo() = runTest {
        // Arrange
        val mockSubscription = SubscriptionInfo(
            tier = "premium",
            renewalDate = "2024-11-26",
            isActive = true,
            features = listOf("unlimited_predictions", "advanced_analytics")
        )

        whenever(repository.getSubscriptionInfo()).thenReturn(
            flowOf(Result.success(mockSubscription))
        )

        // Act
        viewModel.loadSubscriptionInfo()
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(mockSubscription, viewModel.subscriptionInfo.value)
        assertEquals("premium", viewModel.subscriptionTier.value)
    }

    @Test
    fun testLoadStatistics() = runTest {
        // Arrange
        val mockStats = mapOf(
            "total_predictions" to 100,
            "accuracy" to 0.5471,
            "winning_predictions" to 55
        )

        whenever(repository.getStatistics()).thenReturn(
            flowOf(Result.success(mockStats))
        )

        // Act
        viewModel.loadStatistics()
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(mockStats, viewModel.statistics.value)
    }

    @Test
    fun testIsLoggedInTrue() = runTest {
        // Arrange
        viewModel.apiKey.value = "test-key"
        viewModel.userEmail.value = "test@example.com"

        // Act
        val result = viewModel.isLoggedIn()

        // Assert
        assertTrue(result)
    }

    @Test
    fun testIsLoggedInFalse() = runTest {
        // Arrange
        viewModel.apiKey.value = null
        viewModel.userEmail.value = null

        // Act
        val result = viewModel.isLoggedIn()

        // Assert
        assertFalse(result)
    }

    @Test
    fun testUpdateApiKey() = runTest {
        // Arrange
        val newApiKey = "new-api-key-12345"

        whenever(repository.saveApiKey(newApiKey)).thenReturn(Unit)

        // Act
        viewModel.updateApiKey(newApiKey)
        testDispatcher.scheduler.advanceUntilIdle()

        // Assert
        assertEquals(newApiKey, viewModel.apiKey.value)
    }

    @Test
    fun testClearError() = runTest {
        // Arrange
        viewModel.errorMessage.value = "Test error"

        // Act
        viewModel.clearError()

        // Assert
        assertEquals(null, viewModel.errorMessage.value)
    }

    @Test
    fun testResetUiState() = runTest {
        // Arrange
        viewModel.uiState.value = UserUiState.Success

        // Act
        viewModel.resetUiState()

        // Assert
        assertEquals(UserUiState.Idle, viewModel.uiState.value)
    }
}

