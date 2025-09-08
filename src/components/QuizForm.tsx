"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface QuizPostFormProps {
    user: any;
}

export default function QuizPostForm({ user }: QuizPostFormProps) {
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [error, setError] = useState("");

    // カタカナ＋伸ばし棒＋大文字英字＋数字のみ
    const VALID_REGEX = /^[ァ-ヴーA-Z0-9]*$/;

    function handleAnswerChange(e: React.ChangeEvent<HTMLInputElement>) {
        const value = e.target.value.toUpperCase(); // 大文字変換
        if (VALID_REGEX.test(value)) {
            setAnswer(value);
            setError("");
        } else {
            // 無効文字は入力させない
            setError("使用できる文字は全角カタカナ・伸ばし棒・大文字英字・数字のみです");
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!question || !answer) {
            setError("問題文と答えを入力してください");
            return;
        }

        try {
            const { error: supabaseError } = await supabase.from("quiz_posts").insert({
                user_id: user.id,
                question,
                answer,
            });

            if (supabaseError) throw supabaseError;

            setQuestion("");
            setAnswer("");
            setError("投稿しました！");
        } catch (err: any) {
            setError(err.message);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block mb-1">問題文</label>
                <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    className="w-full px-2 py-1 border rounded"
                />
            </div>

            <div>
                <label className="block mb-1">答え（カタカナ・伸ばし棒・大文字英字・数字のみ）</label>
                <input
                    type="text"
                    value={answer}
                    onChange={handleAnswerChange}
                    className="w-full px-2 py-1 border rounded"
                />
            </div>

            {error && <p className="text-red-500">{error}</p>}

            <button
                type="submit"
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
                投稿
            </button>
        </form>
    );
}
