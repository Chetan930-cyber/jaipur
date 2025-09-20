import { useAuthState } from "react-firebase-hooks/auth";
import { auth } from "../lib/firebase";
import Navbar from "../components/Navbar";

export default function Profile() {
  const [user] = useAuthState(auth);

  if (!user) {
    return (
      <div className="p-6 text-center text-red-600">
        Please login to view profile
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
    
      <div className="max-w-xl mx-auto bg-white shadow-lg p-6 rounded mt-6 text-center">
        <h2 className="text-2xl font-bold mb-4">Profile</h2>
        {user.photoURL && (
          <img
            src={user.photoURL}
            alt="User Avatar"
            className="w-24 h-24 rounded-full mx-auto mb-4"
          />
        )}
        <p className="text-lg mb-2">
          <strong>Name:</strong> {user.displayName}
        </p>
        <p className="text-lg">
          <strong>Email:</strong> {user.email}
        </p>
      </div>
    </div>
  );
}
