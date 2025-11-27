package com.horseracepredictorapp.data.api

import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import java.util.concurrent.TimeUnit

/**
 * API Client configuration for Retrofit
 */
object ApiClient {

    private const val BASE_URL = "https://api.horseracepredictorapp.com/"
    private const val TIMEOUT_SECONDS = 30L
    private const val API_KEY_HEADER = "X-API-Key"

    private var apiKey: String = ""

    /**
     * Set the API key for authentication
     */
    fun setApiKey(key: String) {
        apiKey = key
    }

    /**
     * Create an OkHttp client with interceptors
     */
    private fun createOkHttpClient(): OkHttpClient {
        val httpClient = OkHttpClient.Builder()
            .connectTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)
            .readTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)
            .writeTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)

        // Add API key interceptor
        httpClient.addInterceptor(ApiKeyInterceptor(apiKey))

        // Add logging interceptor for debugging
        val loggingInterceptor = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BODY
        }
        httpClient.addInterceptor(loggingInterceptor)

        return httpClient.build()
    }

    /**
     * Create Moshi instance for JSON serialization
     */
    private fun createMoshi(): Moshi {
        return Moshi.Builder()
            .add(KotlinJsonAdapterFactory())
            .build()
    }

    /**
     * Create and return the Retrofit service
     */
    fun createApiService(): PredictionApiService {
        return Retrofit.Builder()
            .baseUrl(BASE_URL)
            .client(createOkHttpClient())
            .addConverterFactory(MoshiConverterFactory.create(createMoshi()))
            .build()
            .create(PredictionApiService::class.java)
    }
}

/**
 * Interceptor to add API key to all requests
 */
class ApiKeyInterceptor(private val apiKey: String) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): okhttp3.Response {
        val originalRequest = chain.request()
        
        if (apiKey.isEmpty()) {
            return chain.proceed(originalRequest)
        }

        val requestWithApiKey = originalRequest.newBuilder()
            .header("X-API-Key", apiKey)
            .build()

        return chain.proceed(requestWithApiKey)
    }
}

