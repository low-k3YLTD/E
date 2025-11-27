package com.horseracepredictorapp.di

import android.content.Context
import com.horseracepredictorapp.data.api.ApiClient
import com.horseracepredictorapp.data.api.PredictionApiService
import com.horseracepredictorapp.data.local.PreferencesManager
import com.horseracepredictorapp.data.repository.PredictionRepository
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

/**
 * Hilt dependency injection module
 */
@Module
@InstallIn(SingletonComponent::class)
object AppModule {

    @Provides
    @Singleton
    fun providePreferencesManager(
        @ApplicationContext context: Context
    ): PreferencesManager {
        return PreferencesManager(context)
    }

    @Provides
    @Singleton
    fun providePredictionApiService(): PredictionApiService {
        return ApiClient.createApiService()
    }

    @Provides
    @Singleton
    fun providePredictionRepository(
        apiService: PredictionApiService,
        preferencesManager: PreferencesManager
    ): PredictionRepository {
        return PredictionRepository(apiService, preferencesManager)
    }
}

