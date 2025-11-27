package com.horseracepredictorapp.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

/**
 * Preferences manager for secure local data storage
 */
class PreferencesManager(private val context: Context) {

    companion object {
        private const val PREFERENCES_NAME = "horse_race_predictor_prefs"
        private const val DATASTORE_NAME = "horse_race_predictor_datastore"

        // Preference keys
        private val API_KEY_KEY = stringPreferencesKey("api_key")
        private val USER_EMAIL_KEY = stringPreferencesKey("user_email")
        private val USER_ID_KEY = stringPreferencesKey("user_id")
        private val SUBSCRIPTION_TIER_KEY = stringPreferencesKey("subscription_tier")
        private val LAST_SYNC_KEY = stringPreferencesKey("last_sync")
        private val THEME_MODE_KEY = stringPreferencesKey("theme_mode")
        private val NOTIFICATION_ENABLED_KEY = stringPreferencesKey("notification_enabled")
    }

    private val dataStore: DataStore<Preferences> = context.dataStore

    /**
     * Save API key securely
     */
    suspend fun saveApiKey(apiKey: String) {
        dataStore.edit { preferences ->
            preferences[API_KEY_KEY] = apiKey
        }
    }

    /**
     * Get API key
     */
    fun getApiKey(): Flow<String?> {
        return dataStore.data.map { preferences ->
            preferences[API_KEY_KEY]
        }
    }

    /**
     * Save user email
     */
    suspend fun saveUserEmail(email: String) {
        dataStore.edit { preferences ->
            preferences[USER_EMAIL_KEY] = email
        }
    }

    /**
     * Get user email
     */
    fun getUserEmail(): Flow<String?> {
        return dataStore.data.map { preferences ->
            preferences[USER_EMAIL_KEY]
        }
    }

    /**
     * Save user ID
     */
    suspend fun saveUserId(userId: String) {
        dataStore.edit { preferences ->
            preferences[USER_ID_KEY] = userId
        }
    }

    /**
     * Get user ID
     */
    fun getUserId(): Flow<String?> {
        return dataStore.data.map { preferences ->
            preferences[USER_ID_KEY]
        }
    }

    /**
     * Save subscription tier
     */
    suspend fun saveSubscriptionTier(tier: String) {
        dataStore.edit { preferences ->
            preferences[SUBSCRIPTION_TIER_KEY] = tier
        }
    }

    /**
     * Get subscription tier
     */
    fun getSubscriptionTier(): Flow<String?> {
        return dataStore.data.map { preferences ->
            preferences[SUBSCRIPTION_TIER_KEY]
        }
    }

    /**
     * Save last sync timestamp
     */
    suspend fun saveLastSync(timestamp: Long) {
        dataStore.edit { preferences ->
            preferences[LAST_SYNC_KEY] = timestamp.toString()
        }
    }

    /**
     * Get last sync timestamp
     */
    fun getLastSync(): Flow<Long?> {
        return dataStore.data.map { preferences ->
            preferences[LAST_SYNC_KEY]?.toLongOrNull()
        }
    }

    /**
     * Save theme mode preference
     */
    suspend fun saveThemeMode(mode: String) {
        dataStore.edit { preferences ->
            preferences[THEME_MODE_KEY] = mode
        }
    }

    /**
     * Get theme mode preference
     */
    fun getThemeMode(): Flow<String?> {
        return dataStore.data.map { preferences ->
            preferences[THEME_MODE_KEY]
        }
    }

    /**
     * Save notification preference
     */
    suspend fun saveNotificationEnabled(enabled: Boolean) {
        dataStore.edit { preferences ->
            preferences[NOTIFICATION_ENABLED_KEY] = enabled.toString()
        }
    }

    /**
     * Get notification preference
     */
    fun getNotificationEnabled(): Flow<Boolean> {
        return dataStore.data.map { preferences ->
            preferences[NOTIFICATION_ENABLED_KEY]?.toBoolean() ?: true
        }
    }

    /**
     * Clear all preferences (logout)
     */
    suspend fun clearAll() {
        dataStore.edit { preferences ->
            preferences.clear()
        }
    }
}

// Extension property for easy access to DataStore
private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(
    name = PreferencesManager.DATASTORE_NAME
)

