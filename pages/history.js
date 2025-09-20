import { useAuthState } from "react-firebase-hooks/auth";
import { auth } from "../lib/firebase";
import Navbar from "../components/Navbar";

export default function History() {
  const [user] = useAuthState(auth);

  if (!user) {
    return (
      <div className="p-6 text-center text-red-600">
        Please login to view history
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
   
      <div className="max-w-3xl mx-auto bg-white shadow-lg p-6 rounded mt-6">
        <h2 className="text-2xl font-bold mb-4">Your PDF History</h2>
        <p className="text-gray-700">
          This section will list all previously generated PDFs per user.
        </p>
        <p className="text-sm text-gray-500 mt-2 italic">
          (Future: Connect Firestore to save and retrieve history)
        </p>
      </div>
    </div>
  );
}
