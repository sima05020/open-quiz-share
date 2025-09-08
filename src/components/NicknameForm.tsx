"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface NicknameFormProps {
    userId: string;
    onComplete: () => void;
}

export default function NicknameForm({ userId, onComplete }: NicknameFormProps) {
    const [nickname, setNickname] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!nickname) return;

        setLoading(true);

        const { error } = await supabase.from("profiles").upsert({
            id: userId,
            nickname,
        });

        setLoading(false);

        if (error) {
            alert("登録エラー: " + error.message);
        } else {
            onComplete();
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="ニックネームを入力"
                className="px-2 py-1 border rounded"
            />
            <button type="submit" className="px-4 py-2 bg-blue-500 rounded hover:bg-blue-600" disabled={loading}>
                登録
            </button>
        </form>
    );
}
