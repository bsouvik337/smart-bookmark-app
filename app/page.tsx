"use client";

import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";

type Bookmark = {
  id: string;
  title: string;
  url: string;
};

export default function Home() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
  getUser();

  const channel = supabase
    .channel("bookmarks-channel")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "bookmarks" },
      (payload) => {
        if (user) fetchBookmarks(user.id);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [user]);

  async function getUser() {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      setUser(data.user);
    }
  }

  async function fetchBookmarks(userId: string) {
    const { data } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", {ascending: false});

    if (data) setBookmarks(data);
  }

  async function addBookmark() {
    if (!user) return alert("Login first");

    await supabase.from("bookmarks").insert([
      {
        title,
        url,
        user_id: user.id,
      },
    ]);

    setTitle("");
    setUrl("");
    fetchBookmarks(user.id);
  }

  async function deleteBookmark(id: string) {
    await supabase.from("bookmarks").delete().eq("id", id);
    fetchBookmarks(user.id);
  }

  return (
  <div className="min-h-screen bg-gray-100 flex justify-center p-10">
    <div className="w-full max-w-xl bg-white shadow-lg rounded-lg p-6">
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Smart Bookmark</h1>
        <button
          onClick={() => supabase.auth.signOut()}
          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
        >
          Logout
        </button>
      </div>

      <div className="space-y-3 mb-6">
        <input
          type="text"
          placeholder="Bookmark Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <input
          type="text"
          placeholder="Bookmark URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <button
          onClick={addBookmark}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 rounded"
        >
          Add Bookmark
        </button>
      </div>

      <div className="space-y-4">
        {bookmarks.map((b) => (
          <div
            key={b.id}
            className="flex justify-between items-center bg-gray-50 p-4 rounded shadow-sm"
          >
            <div>
              <a
                href={b.url}
                target="_blank"
                className="text-blue-600 font-semibold"
              >
                {b.title}
              </a>
              <p className="text-sm text-gray-500">{b.url}</p>
            </div>
            <button
              onClick={() => deleteBookmark(b.id)}
              className="text-red-500 hover:text-red-700"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

    </div>
  </div>
);
}