package com.horseracepredictorapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController

@Composable
fun SubscriptionScreen(navController: NavHostController) {
    var selectedTier by remember { mutableStateOf("premium") }
    
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        // Top Bar
        TopAppBar(
            title = {
                Text(
                    "Subscription Plans",
                    color = Color(0xFFD4AF37),
                    fontWeight = FontWeight.Bold
                )
            },
            navigationIcon = {
                IconButton(onClick = { navController.popBackStack() }) {
                    Icon(
                        imageVector = Icons.Default.ArrowBack,
                        contentDescription = "Back",
                        tint = Color(0xFFD4AF37)
                    )
                }
            },
            colors = TopAppBarDefaults.topAppBarColors(
                containerColor = MaterialTheme.colorScheme.surface
            )
        )
        
        // Content
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Current Plan Info
            CurrentPlanCard()
            
            Spacer(modifier = Modifier.height(8.dp))
            
            // Pricing Plans
            Text(
                text = "Choose Your Plan",
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFD4AF37),
                modifier = Modifier.padding(top = 8.dp)
            )
            
            // Free Plan
            PricingCard(
                name = "Free",
                price = "0",
                currency = "NZD",
                period = "Forever",
                features = listOf(
                    "View daily predictions",
                    "Basic statistics",
                    "Limited to 5 predictions/day"
                ),
                isSelected = selectedTier == "free",
                isPremium = false,
                onSelect = { selectedTier = "free" }
            )
            
            // Basic Plan
            PricingCard(
                name = "Basic",
                price = "9.99",
                currency = "NZD",
                period = "per month",
                features = listOf(
                    "All Free features",
                    "Advanced analytics",
                    "Prediction history",
                    "Save favorite predictions",
                    "Unlimited predictions"
                ),
                isSelected = selectedTier == "basic",
                isPremium = false,
                onSelect = { selectedTier = "basic" }
            )
            
            // Premium Plan (Recommended)
            PricingCard(
                name = "Premium",
                price = "24.99",
                currency = "NZD",
                period = "per month",
                features = listOf(
                    "All Basic features",
                    "Batch predictions",
                    "Confidence alerts",
                    "Export predictions (PDF/CSV)",
                    "Custom confidence thresholds",
                    "Priority email support"
                ),
                isSelected = selectedTier == "premium",
                isPremium = true,
                isRecommended = true,
                onSelect = { selectedTier = "premium" }
            )
            
            // Elite Plan
            PricingCard(
                name = "Elite",
                price = "49.99",
                currency = "NZD",
                period = "per month",
                features = listOf(
                    "All Premium features",
                    "Priority 24/7 support",
                    "API access",
                    "Custom model training",
                    "White-label solutions",
                    "Dedicated account manager"
                ),
                isSelected = selectedTier == "elite",
                isPremium = true,
                onSelect = { selectedTier = "elite" }
            )
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // Subscribe Button
            Button(
                onClick = { /* Handle subscription */ },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFFD4AF37)
                ),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(
                    "Subscribe to ${selectedTier.replaceFirstChar { it.uppercase() }}",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.background
                )
            }
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // FAQ Section
            Text(
                text = "Frequently Asked Questions",
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFD4AF37)
            )
            
            FAQItem(
                question = "Can I change plans anytime?",
                answer = "Yes, you can upgrade or downgrade your plan at any time. Changes take effect on your next billing cycle."
            )
            
            FAQItem(
                question = "Is there a free trial?",
                answer = "Yes, all premium features come with a 7-day free trial. No credit card required."
            )
            
            FAQItem(
                question = "What payment methods do you accept?",
                answer = "We accept all major credit cards, PayPal, and Apple Pay."
            )
            
            FAQItem(
                question = "Can I cancel anytime?",
                answer = "Yes, you can cancel your subscription at any time. Your access continues until the end of your billing period."
            )
            
            Spacer(modifier = Modifier.height(40.dp))
        }
    }
}

@Composable
fun CurrentPlanCard() {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = Color(0xFFD4AF37).copy(alpha = 0.1f),
        shadowElevation = 4.dp
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Current Plan",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
            )
            
            Spacer(modifier = Modifier.height(8.dp))
            
            Text(
                text = "Premium",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFD4AF37)
            )
            
            Spacer(modifier = Modifier.height(8.dp))
            
            Text(
                text = "Renews on November 23, 2025",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
            )
            
            Spacer(modifier = Modifier.height(12.dp))
            
            Button(
                onClick = { /* Manage subscription */ },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(40.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFFD4AF37)
                ),
                shape = RoundedCornerShape(8.dp)
            ) {
                Text(
                    "Manage Subscription",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.background
                )
            }
        }
    }
}

@Composable
fun PricingCard(
    name: String,
    price: String,
    currency: String,
    period: String,
    features: List<String>,
    isSelected: Boolean,
    isPremium: Boolean = false,
    isRecommended: Boolean = false,
    onSelect: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .then(
                if (isRecommended) {
                    Modifier.border(
                        width = 2.dp,
                        color = Color(0xFFD4AF37),
                        shape = RoundedCornerShape(12.dp)
                    )
                } else {
                    Modifier
                }
            ),
        shape = RoundedCornerShape(12.dp),
        color = if (isSelected) Color(0xFFD4AF37).copy(alpha = 0.1f) else MaterialTheme.colorScheme.surface,
        shadowElevation = if (isRecommended) 8.dp else 4.dp
    ) {
        Column(
            modifier = Modifier.padding(16.dp)
        ) {
            // Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = name,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    
                    if (isRecommended) {
                        Text(
                            text = "Recommended",
                            fontSize = 10.sp,
                            color = Color(0xFFD4AF37),
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
                
                if (isSelected) {
                    Icon(
                        imageVector = Icons.Default.Check,
                        contentDescription = "Selected",
                        tint = Color(0xFFD4AF37),
                        modifier = Modifier.size(24.dp)
                    )
                }
            }
            
            Spacer(modifier = Modifier.height(12.dp))
            
            // Price
            Row(
                verticalAlignment = Alignment.Baseline
            ) {
                Text(
                    text = currency,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                )
                Text(
                    text = price,
                    fontSize = 32.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFD4AF37)
                )
                Text(
                    text = "/$period",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                )
            }
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // Features
            features.forEach { feature ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.Check,
                        contentDescription = "Included",
                        tint = Color(0xFF10b981),
                        modifier = Modifier.size(16.dp)
                    )
                    
                    Spacer(modifier = Modifier.width(8.dp))
                    
                    Text(
                        text = feature,
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
            }
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // Select Button
            Button(
                onClick = onSelect,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(40.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isSelected) Color(0xFFD4AF37) else Color(0xFFD4AF37).copy(alpha = 0.2f)
                ),
                shape = RoundedCornerShape(8.dp)
            ) {
                Text(
                    if (isSelected) "Selected" else "Select Plan",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isSelected) MaterialTheme.colorScheme.background else Color(0xFFD4AF37)
                )
            }
        }
    }
}

@Composable
fun FAQItem(question: String, answer: String) {
    var isExpanded by remember { mutableStateOf(false) }
    
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .then(
                if (isExpanded) {
                    Modifier.background(
                        color = Color(0xFFD4AF37).copy(alpha = 0.05f),
                        shape = RoundedCornerShape(8.dp)
                    )
                } else {
                    Modifier
                }
            ),
        shape = RoundedCornerShape(8.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = if (isExpanded) 4.dp else 2.dp
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .then(
                        if (isExpanded) {
                            Modifier.background(
                                color = Color(0xFFD4AF37).copy(alpha = 0.1f),
                                shape = RoundedCornerShape(6.dp)
                            )
                        } else {
                            Modifier
                        }
                    )
                    .padding(8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = question,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.weight(1f)
                )
                
                Text(
                    text = if (isExpanded) "−" else "+",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFD4AF37)
                )
            }
            
            if (isExpanded) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = answer,
                    fontSize = 11.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f),
                    modifier = Modifier.padding(8.dp)
                )
            }
        }
    }
}

