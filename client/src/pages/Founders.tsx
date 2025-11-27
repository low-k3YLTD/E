import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle, Zap, TrendingUp, Users, Award } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Founders() {
  const [isLoading, setIsLoading] = useState(false);

  const handleFounderPurchase = async () => {
    setIsLoading(true);
    try {
      // Create Stripe checkout session
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId: "price_founder_lifetime", // You'll need to set this in Stripe
          quantity: 1,
          successUrl: `${window.location.origin}/founder/success`,
          cancelUrl: `${window.location.origin}/founder`,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create checkout session");
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to start checkout. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-amber-500/10"></div>
        <div className="relative max-w-6xl mx-auto px-6 py-20">
          <div className="text-center">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
              Founder Access
            </h1>
            <p className="text-2xl text-yellow-400 font-bold mb-4">
              85.8% TRIFECTA ACCURACY
            </p>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-8">
              LIVE NZ GALLOPS MODEL — Retrained LightGBM Ranker on 78K+ races (NDCG@3 0.8579)
            </p>
            <p className="text-lg text-slate-400">
              Elite edge for TAB punters. Opening 50 LIFETIME FOUNDER SPOTS before monthly launch.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Pricing Card */}
          <Card className="lg:col-span-1 bg-gradient-to-br from-yellow-500 to-yellow-600 border-yellow-400 p-8">
            <div className="text-center">
              <p className="text-white text-sm font-semibold mb-2">ONE-TIME PAYMENT</p>
              <p className="text-5xl font-bold text-white mb-2">NZ$499</p>
              <p className="text-white text-sm mb-6">Unlimited access forever</p>
              <p className="text-white text-xs mb-8 opacity-90">
                Normal price: NZ$129/month from Feb 2026
              </p>
              <Button
                onClick={handleFounderPurchase}
                disabled={isLoading}
                className="w-full bg-white text-yellow-600 hover:bg-gray-100 font-bold py-6 text-lg"
              >
                {isLoading ? "Processing..." : "Secure Founder Spot"}
              </Button>
              <p className="text-white text-xs mt-4 opacity-75">30-day refund guarantee</p>
            </div>
          </Card>

          {/* Features */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-2xl font-bold text-white mb-6">What You Get</h2>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-white font-semibold">Daily Ranked Predictions</p>
                  <p className="text-slate-400 text-sm">Top 3 horses + confidence scores for every race</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-white font-semibold">Web Dashboard + Android App</p>
                  <p className="text-slate-400 text-sm">Access predictions anywhere, anytime</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-white font-semibold">First 20 Founders: Free Backtest Excel</p>
                  <p className="text-slate-400 text-sm">Verify our metrics with historical data</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-white font-semibold">Lifetime Updates</p>
                  <p className="text-slate-400 text-sm">New models, features, and improvements included forever</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Model Details */}
        <Card className="bg-slate-800 border-slate-700 p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">Model Performance</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-4xl font-bold text-yellow-400 mb-2">85.8%</p>
              <p className="text-slate-300">Trifecta Accuracy</p>
            </div>
            <div className="text-center">
              <p className="text-4xl font-bold text-blue-400 mb-2">0.8579</p>
              <p className="text-slate-300">NDCG@3 Score</p>
            </div>
            <div className="text-center">
              <p className="text-4xl font-bold text-green-400 mb-2">78K+</p>
              <p className="text-slate-300">Races Trained</p>
            </div>
          </div>
        </Card>

        {/* Live Demo */}
        <Card className="bg-slate-800 border-slate-700 p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-4">Live Demo</h2>
          <p className="text-slate-300 mb-6">
            Mock races now — real TAB feed launching February 2026
          </p>
          <Button
            onClick={() => window.location.href = "/live"}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6"
          >
            Try Live Predictions
          </Button>
        </Card>

        {/* Why Founders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <Card className="bg-slate-800 border-slate-700 p-6">
            <Award className="w-8 h-8 text-yellow-400 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Exclusive Access</h3>
            <p className="text-slate-400">
              Only 50 founder spots available. Lock in lifetime pricing before monthly subscriptions launch.
            </p>
          </Card>

          <Card className="bg-slate-800 border-slate-700 p-6">
            <TrendingUp className="w-8 h-8 text-green-400 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Proven Edge</h3>
            <p className="text-slate-400">
              85.8% accuracy on trifecta predictions. Serious punters verify with our backtest data.
            </p>
          </Card>

          <Card className="bg-slate-800 border-slate-700 p-6">
            <Zap className="w-8 h-8 text-blue-400 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Lifetime Value</h3>
            <p className="text-slate-400">
              NZ$499 one-time vs NZ$129/month = saves you thousands over time. Forever updates included.
            </p>
          </Card>

          <Card className="bg-slate-800 border-slate-700 p-6">
            <Users className="w-8 h-8 text-purple-400 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Community</h3>
            <p className="text-slate-400">
              Join elite NZ punters with access to the most accurate horse racing predictions.
            </p>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-yellow-500 to-amber-500 rounded-lg p-12 text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Get Your Edge?
          </h2>
          <p className="text-white text-lg mb-8 max-w-2xl mx-auto">
            50 founder spots. 30-day refund. Serious punters: DM for proof of accuracy.
          </p>
          <Button
            onClick={handleFounderPurchase}
            disabled={isLoading}
            className="bg-white text-yellow-600 hover:bg-gray-100 font-bold py-6 px-8 text-lg"
          >
            {isLoading ? "Processing..." : "Secure Your Founder Spot - NZ$499"}
          </Button>
        </div>

        {/* Footer Info */}
        <div className="text-center text-slate-400 text-sm">
          <p className="mb-2">#NZRacing #TAB #Trifecta #HorseBetting</p>
          <p>30-day refund guarantee. Serious punters: DM for proof.</p>
        </div>
      </div>
    </div>
  );
}
