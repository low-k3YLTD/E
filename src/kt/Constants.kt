package com.horseracepredictorapp.utils

/**
 * Application constants
 */
object Constants {
    const val APP_NAME = "Equine Oracle"
    const val APP_VERSION = "1.0.0"
    
    // API Configuration
    const val API_BASE_URL = "https://api.horseracepredictorapp.com/"
    const val API_TIMEOUT_SECONDS = 30L
    const val API_KEY_HEADER = "X-API-Key"
    
    // Prediction thresholds
    const val HIGH_CONFIDENCE_THRESHOLD = 0.65
    const val MEDIUM_CONFIDENCE_THRESHOLD = 0.55
    const val LOW_CONFIDENCE_THRESHOLD = 0.45
    
    // UI Constants
    const val ANIMATION_DURATION_MS = 300
    const val SPLASH_SCREEN_DURATION_MS = 2000
    
    // Pagination
    const val DEFAULT_PAGE_SIZE = 20
    const val MAX_PAGE_SIZE = 100
    
    // Cache
    const val CACHE_DURATION_HOURS = 24
    const val CACHE_DURATION_MINUTES = 60
    
    // Subscription tiers
    const val TIER_FREE = "free"
    const val TIER_PREMIUM = "premium"
    const val TIER_ELITE = "elite"
    
    // Theme modes
    const val THEME_LIGHT = "light"
    const val THEME_DARK = "dark"
    const val THEME_AUTO = "auto"
    
    // Race types
    val RACE_TYPES = listOf(
        "Flat",
        "Hurdle",
        "Chase",
        "National Hunt",
        "Harness",
        "Steeplechase"
    )
    
    // New Zealand TAB tracks
    val NZ_TRACKS = listOf(
        "Ellerslie",
        "Hastings",
        "Tauranga",
        "Rotorua",
        "Cambridge",
        "Matamata",
        "Te Aroha",
        "Ruakaka",
        "New Plymouth",
        "Awapuni",
        "Palmerston North",
        "Foxton",
        "Levin",
        "Otaki",
        "Trentham",
        "Riccarton",
        "Rangiora",
        "Ashburton",
        "Timaru",
        "Oamaru",
        "Winton",
        "Invercargill"
    )
}

/**
 * Navigation routes
 */
object NavRoutes {
    const val SPLASH = "splash"
    const val LOGIN = "login"
    const val HOME = "home"
    const val PREDICTION_DETAIL = "prediction_detail/{predictionId}"
    const val SETTINGS = "settings"
    const val SUBSCRIPTION = "subscription"
    const val PREDICTION_HISTORY = "prediction_history"
    const val SAVED_PREDICTIONS = "saved_predictions"
}

/**
 * Error messages
 */
object ErrorMessages {
    const val NETWORK_ERROR = "Network error. Please check your connection."
    const val API_ERROR = "API error. Please try again later."
    const val INVALID_API_KEY = "Invalid API key. Please check your credentials."
    const val UNAUTHORIZED = "Unauthorized. Please log in again."
    const val NOT_FOUND = "Resource not found."
    const val SERVER_ERROR = "Server error. Please try again later."
    const val UNKNOWN_ERROR = "An unknown error occurred."
}

/**
 * Success messages
 */
object SuccessMessages {
    const val PREDICTION_SAVED = "Prediction saved successfully."
    const val PREDICTION_DELETED = "Prediction deleted successfully."
    const val SETTINGS_SAVED = "Settings saved successfully."
    const val LOGIN_SUCCESS = "Logged in successfully."
    const val LOGOUT_SUCCESS = "Logged out successfully."
}

