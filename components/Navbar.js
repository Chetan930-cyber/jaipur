import { signInWithPopup, signOut } from "firebase/auth";
import { auth, provider } from "../lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import Link from "next/link";
export default function Navbar() {
  const [user] = useAuthState(auth);
  return (
    <nav className="bg-gray-900 text-white px-6 py-3 flex justify-between items-center shadow-md">
      {" "}
      <h1 className="text-xl font-bold">AI PDF Generator 🚀</h1>{" "}
      <div className="flex items-center gap-4">
        {" "}
        <Link href="/pdf-generator" className="hover:underline">
          PDF Generator
        </Link>{" "}
        <Link href="/profile" className="hover:underline">
          Profile
        </Link>{" "}
        <Link href="/history" className="hover:underline">
          History
        </Link>{" "}
        {!user ? (
          <button
            onClick={() => signInWithPopup(auth, provider)}
            className="bg-blue-600 px-3 py-1 rounded"
          >
            Login
          </button>
        ) : (
          <div className="flex items-center gap-2">
            {" "}
            {user.photoURL && (
              <img
                src={user.photoURL}
                alt="profile"
                className="w-8 h-8 rounded-full"
              />
            )}{" "}
            <span>{user.displayName}</span>{" "}
            <button
              onClick={() => signOut(auth)}
              className="bg-red-600 px-3 py-1 rounded"
            >
              Logout
            </button>{" "}
          </div>
        )}{" "}
      </div>{" "}
    </nav>
  );
}
