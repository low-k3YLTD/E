package com.horseracepredictorapp.data.subscription

import com.horseracepredictorapp.data.local.PreferencesManager
import com.horseracepredictorapp.data.models.Subscription
import com.horseracepredictorapp.data.repository.PredictionRepository
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Manages subscription tiers and premium features.
 */
@Singleton
class SubscriptionManager @Inject constructor(
    private val preferencesManager: PreferencesManager,
    private val repository: PredictionRepository
) {
    
    private val _currentSubscription = MutableStateFlow<Subscription?>(null)
    val currentSubscription: StateFlow<Subscription?> = _currentSubscription.asStateFlow()
    
    private val _isPremium = MutableStateFlow(false)
    val isPremium: StateFlow<Boolean> = _isPremium.asStateFlow()
    
    companion object {
        const val TIER_FREE = "free"
        const val TIER_BASIC = "basic"
        const val TIER_PREMIUM = "premium"
        const val TIER_ELITE = "elite"
    }
    
    /**
     * Fetch and update subscription information.
     */
    suspend fun updateSubscription() {
        try {
            val apiKey = preferencesManager.getApiKey() ?: return // No API key, can't update
            val response = repository.validateSubscription(apiKey)
            
            if (response.isSuccessful) {
                val body = response.body() ?: return
                val subscription = Subscription(
                    tier = body.tier,
                    isActive = true // Assume if validation is successful, subscription is active
                )
            _currentSubscription.value = subscription
            _isPremium.value = subscription.isActive && subscription.tier != TIER_FREE
            preferencesManager.setSubscriptionTier(subscription.tier)
        } catch (e: Exception) {
            // Handle error silently, keep existing subscription
            } else {
                // Handle validation failure (e.g., invalid key, server error)
                // Optionally log the error response.errorBody()?.string()
            }
        }
    }
    
    /**
     * Check if user has access to a specific feature.
     */
    fun hasFeatureAccess(feature: String): Boolean {
        val subscription = _currentSubscription.value ?: return false
        if (!subscription.isActive) return false
        
        return when (feature) {
            // Free features
            "view_predictions" -> true
            "basic_stats" -> true
            
            // Basic tier features
            "advanced_analytics" -> subscription.tier in listOf(TIER_BASIC, TIER_PREMIUM, TIER_ELITE)
            "prediction_history" -> subscription.tier in listOf(TIER_BASIC, TIER_PREMIUM, TIER_ELITE)
            "saved_predictions" -> subscription.tier in listOf(TIER_BASIC, TIER_PREMIUM, TIER_ELITE)
            
            // Premium tier features
            "batch_predictions" -> subscription.tier in listOf(TIER_PREMIUM, TIER_ELITE)
            "confidence_alerts" -> subscription.tier in listOf(TIER_PREMIUM, TIER_ELITE)
            "export_predictions" -> subscription.tier in listOf(TIER_PREMIUM, TIER_ELITE)
            "custom_thresholds" -> subscription.tier in listOf(TIER_PREMIUM, TIER_ELITE)
            
            // Elite tier features
            "priority_support" -> subscription.tier == TIER_ELITE
            "api_access" -> subscription.tier == TIER_ELITE
            "custom_models" -> subscription.tier == TIER_ELITE
            "white_label" -> subscription.tier == TIER_ELITE
            
            else -> false
        }
    }
    
    /**
     * Get available features for current subscription.
     */
    fun getAvailableFeatures(): List<String> {
        val subscription = _currentSubscription.value ?: return listOf("view_predictions", "basic_stats")
        
        return when (subscription.tier) {
            TIER_FREE -> listOf(
                "view_predictions",
                "basic_stats"
            )
            TIER_BASIC -> listOf(
                "view_predictions",
                "basic_stats",
                "advanced_analytics",
                "prediction_history",
                "saved_predictions"
            )
            TIER_PREMIUM -> listOf(
                "view_predictions",
                "basic_stats",
                "advanced_analytics",
                "prediction_history",
                "saved_predictions",
                "batch_predictions",
                "confidence_alerts",
                "export_predictions",
                "custom_thresholds"
            )
            TIER_ELITE -> listOf(
                "view_predictions",
                "basic_stats",
                "advanced_analytics",
                "prediction_history",
                "saved_predictions",
                "batch_predictions",
                "confidence_alerts",
                "export_predictions",
                "custom_thresholds",
                "priority_support",
                "api_access",
                "custom_models",
                "white_label"
            )
            else -> listOf("view_predictions", "basic_stats")
        }
    }
    
    /**
     * Get subscription tier details.
     */
    fun getTierDetails(tier: String): TierDetails? {
        return when (tier) {
            TIER_FREE -> TierDetails(
                name = "Free",
                price = 0.0,
                currency = "NZD",
                features = listOf(
                    "View daily predictions",
                    "Basic statistics",
                    "Limited to 5 predictions/day"
                ),
                description = "Get started with basic predictions"
            )
            TIER_BASIC -> TierDetails(
                name = "Basic",
                price = 9.99,
                currency = "NZD",
                features = listOf(
                    "All Free features",
                    "Advanced analytics",
                    "Prediction history",
                    "Save favorite predictions",
                    "Unlimited predictions"
                ),
                description = "Perfect for casual bettors"
            )
            TIER_PREMIUM -> TierDetails(
                name = "Premium",
                price = 24.99,
                currency = "NZD",
                features = listOf(
                    "All Basic features",
                    "Batch predictions",
                    "Confidence alerts",
                    "Export predictions (PDF/CSV)",
                    "Custom confidence thresholds",
                    "Priority email support"
                ),
                description = "For serious horse racing enthusiasts"
            )
            TIER_ELITE -> TierDetails(
                name = "Elite",
                price = 49.99,
                currency = "NZD",
                features = listOf(
                    "All Premium features",
                    "Priority 24/7 support",
                    "API access",
                    "Custom model training",
                    "White-label solutions",
                    "Dedicated account manager"
                ),
                description = "For professional bettors and organizations"
            )
            else -> null
        }
    }
    
    /**
     * Check if subscription is expiring soon.
     */
    fun isExpiringSoon(): Boolean {
        val subscription = _currentSubscription.value ?: return false
        val renewalDate = java.time.LocalDate.parse(subscription.renewalDate)
        val today = java.time.LocalDate.now()
        val daysUntilRenewal = java.time.temporal.ChronoUnit.DAYS.between(today, renewalDate)
        return daysUntilRenewal in 1..7
    }
    
    /**
     * Get days until subscription renewal.
     */
    fun getDaysUntilRenewal(): Long {
        val subscription = _currentSubscription.value ?: return 0
        val renewalDate = java.time.LocalDate.parse(subscription.renewalDate)
        val today = java.time.LocalDate.now()
        return java.time.temporal.ChronoUnit.DAYS.between(today, renewalDate)
    }
}

/**
 * Data class for subscription tier details.
 */
data class TierDetails(
    val name: String,
    val price: Double,
    val currency: String,
    val features: List<String>,
    val description: String
)

