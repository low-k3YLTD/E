export default function Predict() {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold mb-8">Equine Oracle - Quick Prediction</h1>
      <p className="mb-4">Select race & horse:</p>
      <select className="bg-gray-800 text-white p-2 rounded mb-4 w-full max-w-md">
        <option>Traced from Birth to Adoption Stakes</option>
      </select>
      <select className="bg-gray-800 text-white p-2 rounded mb-4 w-full max-w-md">
        <option>Au Fait</option>
      </select>
      <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded w-full max-w-md">
        Predict
      </button>
      <div className="mt-8">
        <h2 className="text-2xl mb-4">Win Probability: 91.6%</h2>
        <p>Model Confidence: 92%</p>
      </div>
    </div>
  );
}
