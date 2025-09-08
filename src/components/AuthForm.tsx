"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function AuthForm({ onLogin }: { onLogin: () => void }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [nickname, setNickname] = useState("");
    const [isSignUp, setIsSignUp] = useState(false);

    // サインアップ処理
    const handleSignUp = async () => {
        if (!email || !password || !nickname) {
            alert("すべての項目を入力してください");
            return;
        }

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
        });

        if (error) {
            alert("サインアップ失敗: " + error.message);
            return;
        }

        // プロフィールにニックネームを登録
        await supabase.from("profiles").upsert({
            id: data.user?.id,
            nickname,
        });

        alert("登録完了！メールを確認してください");
    };

    // ログイン処理
    const handleSignIn = async () => {
        if (!email || !password) {
            alert("メールとパスワードを入力してください");
            return;
        }

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            alert("ログイン失敗: " + error.message);
        } else {
            onLogin();
        }
    };

    return (
        <div className="max-w-md mx-auto p-6 bg-gray-800 rounded space-y-4 text-white">
            <h2 className="text-xl font-bold">{isSignUp ? "新規登録" : "ログイン"}</h2>

            <input
                type="email"
                placeholder="メールアドレス"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded bg-gray-700 text-white focus:outline-none"
            />
            <input
                type="password"
                placeholder="パスワード"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded bg-gray-700 text-white focus:outline-none"
            />

            {isSignUp && (
                <input
                    type="text"
                    placeholder="ニックネーム"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-gray-700 text-white focus:outline-none"
                />
            )}

            <button
                onClick={isSignUp ? handleSignUp : handleSignIn}
                className="w-full py-2 bg-blue-500 rounded hover:bg-blue-600"
            >
                {isSignUp ? "登録" : "ログイン"}
            </button>

            <p className="text-sm text-gray-400">
                {isSignUp ? (
                    <>
                        すでにアカウントがありますか?{" "}
                        <button onClick={() => setIsSignUp(false)} className="underline">
                            ログイン
                        </button>
                    </>
                ) : (
                    <>
                        アカウントがありませんか?{" "}
                        <button onClick={() => setIsSignUp(true)} className="underline">
                            新規登録
                        </button>
                    </>
                )}
            </p>
        </div>
    );
}
