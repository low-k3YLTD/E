package com.horseracepredictorapp.utils

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.horseracepredictorapp.ui.theme.HighConfidence
import com.horseracepredictorapp.ui.theme.LowConfidence
import com.horseracepredictorapp.ui.theme.MediumConfidence
import java.text.SimpleDateFormat
import java.util.*

/**
 * Extension functions for common operations
 */

/**
 * Format double as percentage
 */
fun Double.toPercentage(): String {
    return String.format("%.1f%%", this * 100)
}

/**
 * Format double as percentage with custom decimal places
 */
fun Double.toPercentage(decimals: Int): String {
    val format = "%.${decimals}f%%"
    return String.format(format, this * 100)
}

/**
 * Get confidence color based on probability
 */
fun Double.getConfidenceColor(): Color {
    return when {
        this >= Constants.HIGH_CONFIDENCE_THRESHOLD -> HighConfidence
        this >= Constants.MEDIUM_CONFIDENCE_THRESHOLD -> MediumConfidence
        else -> LowConfidence
    }
}

/**
 * Get confidence level text
 */
fun Double.getConfidenceLevel(): String {
    return when {
        this >= Constants.HIGH_CONFIDENCE_THRESHOLD -> "High"
        this >= Constants.MEDIUM_CONFIDENCE_THRESHOLD -> "Medium"
        else -> "Low"
    }
}

/**
 * Format date string
 */
fun String.formatDate(inputFormat: String = "yyyy-MM-dd", outputFormat: String = "MMM dd, yyyy"): String {
    return try {
        val inputSdf = SimpleDateFormat(inputFormat, Locale.getDefault())
        val outputSdf = SimpleDateFormat(outputFormat, Locale.getDefault())
        val date = inputSdf.parse(this)
        outputSdf.format(date ?: Date())
    } catch (e: Exception) {
        this
    }
}

/**
 * Format timestamp to readable date
 */
fun Long.formatTimestamp(format: String = "MMM dd, yyyy HH:mm"): String {
    return try {
        val sdf = SimpleDateFormat(format, Locale.getDefault())
        sdf.format(Date(this))
    } catch (e: Exception) {
        ""
    }
}

/**
 * Check if string is valid email
 */
fun String.isValidEmail(): Boolean {
    return this.matches(Regex("^[A-Za-z0-9+_.-]+@(.+)$"))
}

/**
 * Check if string is valid API key (basic check)
 */
fun String.isValidApiKey(): Boolean {
    return this.isNotBlank() && this.length >= 10
}

/**
 * Safe cast with default value
 */
inline fun <reified T> Any?.safeCast(default: T? = null): T? {
    return if (this is T) this else default
}

/**
 * Show snackbar message
 */
suspend fun SnackbarHostState.showMessage(message: String) {
    this.showSnackbar(message)
}

/**
 * Truncate string to max length
 */
fun String.truncate(maxLength: Int): String {
    return if (this.length > maxLength) {
        this.substring(0, maxLength) + "..."
    } else {
        this
    }
}

/**
 * Convert prediction result to readable text
 */
fun Int.toPredictionText(): String {
    return if (this == 1) "Will Win" else "Will Not Win"
}

/**
 * Format distance with unit
 */
fun Int.formatDistance(): String {
    return when {
        this >= 1000 -> String.format("%.1f km", this / 1000.0)
        else -> "$this m"
    }
}

/**
 * Get days since last race text
 */
fun Int.daysSinceLastRaceText(): String {
    return when {
        this == 0 -> "Today"
        this == 1 -> "Yesterday"
        this < 7 -> "$this days ago"
        this < 30 -> "${this / 7} weeks ago"
        else -> "${this / 30} months ago"
    }
}

/**
 * Safe list access with default
 */
fun <T> List<T>?.getOrNull(index: Int, default: T? = null): T? {
    return if (this != null && index in this.indices) {
        this[index]
    } else {
        default
    }
}

/**
 * Check if list is not empty
 */
fun <T> List<T>?.isNotEmpty(): Boolean {
    return this != null && this.isNotEmpty()
}

