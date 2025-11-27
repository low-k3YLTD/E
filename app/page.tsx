export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-8">
      <h1 className="text-6xl font-bold mb-8 text-yellow-400">Equine Oracle</h1>
      <h2 className="text-2xl mb-8">Predict Winners with Machine Learning</h2>
      <div className="text-center mb-8 p-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg">
        <h3 className="text-3xl font-bold text-black mb-2">NDA Compliant</h3>
        <p className="text-xl text-black">LightGBM Ranker Ready</p>
      </div>
      <div className="mt-8">
        <h2 className="text-2xl mb-4">Win Probability Prediction</h2>
        <p className="mb-4">Select race & horse:</p>
        <select className="bg-gray-800 text-white p-2 rounded mb-4 w-full">
          <option>Traced from Birth to Adoption Stakes</option>
        </select>
        <select className="bg-gray-800 text-white p-2 rounded mb-4 w-full">
          <option>Au Fait</option>
        </select>
        <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded w-full">
          Predict
        </button>
        <div className="mt-8">
          <h2 className="text-2xl mb-4">Win Probability: 91.6%</h2>
          <p>Model Confidence: 92%</p>
        </div>
      </div>
    </div>
  );
}
