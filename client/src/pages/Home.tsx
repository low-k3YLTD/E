import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { ArrowRight, Brain, TrendingUp, Zap, Shield, BarChart3 } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Navigation */}
      <nav className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            {APP_LOGO && <img src={APP_LOGO} alt="Oracle Engine" className="h-8 w-8" />}
            <span className="text-xl font-bold">{APP_TITLE}</span>
          </div>
          <div className="flex gap-4">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard">
                  <Button variant="outline" className="border-slate-600 hover:bg-slate-800">
                    Dashboard
                  </Button>
                </Link>
              </>
            ) : (
              <a href={getLoginUrl()}>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Sign In
                </Button>
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="mb-8">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            The Oracle Engine
          </h1>
          <p className="text-xl md:text-2xl text-slate-300 mb-8 max-w-2xl mx-auto">
            Advanced Machine Learning Predictions for Horse Racing. Predict single race winners or sequences of four consecutive wins with unprecedented accuracy.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <a href={getLoginUrl()}>
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white">
                Get Started <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </a>
            <Link href="/documentation">
              <Button size="lg" variant="outline" className="border-slate-600 hover:bg-slate-800">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Powerful Prediction Capabilities</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Feature 1: Single Race Predictions */}
          <Card className="bg-slate-800 border-slate-700 hover:border-blue-500 transition-colors">
            <CardHeader>
              <Brain className="h-8 w-8 text-blue-400 mb-2" />
              <CardTitle>Single Race Predictions</CardTitle>
              <CardDescription className="text-slate-400">
                Analyze individual races with advanced ML models
              </CardDescription>
            </CardHeader>
            <CardContent className="text-slate-300">
              Get win probabilities for each horse with confidence scores. Our ensemble of five trained models (LightGBM, XGBoost, Gradient Boosting, Random Forest, and Logistic Regression) analyzes 13+ features including market data, historical performance, and sequential patterns.
            </CardContent>
          </Card>

          {/* Feature 2: Four-Race Streaks */}
          <Card className="bg-slate-800 border-slate-700 hover:border-cyan-500 transition-colors">
            <CardHeader>
              <TrendingUp className="h-8 w-8 text-cyan-400 mb-2" />
              <CardTitle>Four-Race Streak Predictions</CardTitle>
              <CardDescription className="text-slate-400">
                Predict consecutive race winners
              </CardDescription>
            </CardHeader>
            <CardContent className="text-slate-300">
              Calculate the probability of the same horse winning four consecutive races. Our sequential prediction strategy multiplies individual race probabilities to give you precise odds for multi-race bets.
            </CardContent>
          </Card>

          {/* Feature 3: Advanced Analytics */}
          <Card className="bg-slate-800 border-slate-700 hover:border-purple-500 transition-colors">
            <CardHeader>
              <BarChart3 className="h-8 w-8 text-purple-400 mb-2" />
              <CardTitle>Advanced Analytics</CardTitle>
              <CardDescription className="text-slate-400">
                Track predictions and performance metrics
              </CardDescription>
            </CardHeader>
            <CardContent className="text-slate-300">
              Access your prediction history, accuracy metrics, and usage statistics. Analyze trends over time and optimize your betting strategy with detailed insights.
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Technology Section */}
      <section className="container mx-auto px-4 py-16 bg-slate-800/50 rounded-lg my-12">
        <h2 className="text-3xl font-bold text-center mb-12">Built on Advanced Technology</h2>
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-400" />
              Machine Learning Models
            </h3>
            <ul className="space-y-2 text-slate-300">
              <li>• LightGBM (Best performer with 0.5876 ROC-AUC)</li>
              <li>• XGBoost with hyperparameter tuning</li>
              <li>• Gradient Boosting ensemble</li>
              <li>• Random Forest classification</li>
              <li>• Logistic Regression baseline</li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-400" />
              Data & Features
            </h3>
            <ul className="space-y-2 text-slate-300">
              <li>• Historical racing data from 1990-2020</li>
              <li>• Global Betfair betting odds</li>
              <li>• Sequential performance metrics</li>
              <li>• Market efficiency indicators</li>
              <li>• 13+ engineered features</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Simple, Transparent Pricing</h2>
        <div className="grid md:grid-cols-4 gap-6">
          {/* Free Tier */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle>Free</CardTitle>
              <CardDescription className="text-slate-400">Get started</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">$0</div>
              <ul className="space-y-2 text-sm text-slate-300 mb-6">
                <li>✓ 5 predictions/month</li>
                <li>✓ 1 streak prediction/month</li>
                <li>✓ Prediction history</li>
                <li>✗ API access</li>
              </ul>
              <Button className="w-full bg-slate-700 hover:bg-slate-600">Current Plan</Button>
            </CardContent>
          </Card>

          {/* Basic Tier */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle>Basic</CardTitle>
              <CardDescription className="text-slate-400">For enthusiasts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">$9<span className="text-lg text-slate-400">/mo</span></div>
              <ul className="space-y-2 text-sm text-slate-300 mb-6">
                <li>✓ 50 predictions/month</li>
                <li>✓ 10 streak predictions/month</li>
                <li>✓ Prediction history</li>
                <li>✓ API access</li>
              </ul>
              <a href={getLoginUrl()}>
                <Button className="w-full bg-blue-600 hover:bg-blue-700">Upgrade</Button>
              </a>
            </CardContent>
          </Card>

          {/* Premium Tier */}
          <Card className="bg-slate-800 border-blue-500 ring-2 ring-blue-500/50">
            <CardHeader>
              <CardTitle>Premium</CardTitle>
              <CardDescription className="text-slate-400">Most popular</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">$29<span className="text-lg text-slate-400">/mo</span></div>
              <ul className="space-y-2 text-sm text-slate-300 mb-6">
                <li>✓ Unlimited predictions</li>
                <li>✓ Unlimited streak predictions</li>
                <li>✓ Full API access</li>
                <li>✓ Advanced analytics</li>
              </ul>
              <a href={getLoginUrl()}>
                <Button className="w-full bg-blue-600 hover:bg-blue-700">Upgrade</Button>
              </a>
            </CardContent>
          </Card>

          {/* Elite Tier */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle>Elite</CardTitle>
              <CardDescription className="text-slate-400">Enterprise</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">$99<span className="text-lg text-slate-400">/mo</span></div>
              <ul className="space-y-2 text-sm text-slate-300 mb-6">
                <li>✓ Everything in Premium</li>
                <li>✓ Priority support</li>
                <li>✓ Custom models</li>
                <li>✓ Dedicated account manager</li>
              </ul>
              <a href={getLoginUrl()}>
                <Button className="w-full bg-blue-600 hover:bg-blue-700">Contact Sales</Button>
              </a>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-3xl font-bold mb-6">Ready to Predict Winners?</h2>
        <p className="text-xl text-slate-300 mb-8">Join thousands of users leveraging AI for smarter predictions.</p>
        <a href={getLoginUrl()}>
          <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white">
            Get Started Free <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </a>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700 bg-slate-900 mt-16 py-8">
        <div className="container mx-auto px-4 text-center text-slate-400">
          <p>&copy; 2024 Oracle Engine. All rights reserved.</p>
          <p className="text-sm mt-2">Powered by advanced machine learning and global racing data.</p>
        </div>
      </footer>
    </div>
  );
}

