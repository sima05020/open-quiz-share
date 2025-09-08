"use client";

import { useEffect, useState } from "react";
import AuthForm from "./components/AuthForm";
import MyQuizList from "./components/MyQuizList";
import NicknameForm from "./components/NicknameForm";
import QuizPostForm from "./components/QuizForm";
import QuizPlay from "./components/QuizPlay";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { supabase } from "./lib/supabaseClient";

export default function Page() {
    const [session, setSession] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null); // ニックネーム情報
    const [quiz, setQuiz] = useState<{ id: string; question: string; answer: string } | null>(null);

    // セッション取得 + 監視
    useEffect(() => {
        async function getSession() {
            const { data } = await supabase.auth.getSession();
            setSession(data.session ?? null);

            supabase.auth.onAuthStateChange((_event, session) => {
                setSession(session);
            });
        }
        getSession();
    }, []);

    // プロフィール取得
    useEffect(() => {
        async function fetchProfile() {
            if (!session) return;
            const { data } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", session.user.id)
                .single();
            setProfile(data);
        }
        fetchProfile();
    }, [session]);

    // ランダムクイズ取得
    async function fetchRandomQuiz() {
        if (!session) return;

        const { data: answered } = await supabase
            .from("quiz_answers")
            .select("quiz_id")
            .eq("user_id", session.user.id);

        const answeredIds = answered?.map((a) => a.quiz_id) || [];

        const { data: quizzes } = await supabase
            .from("quiz_posts")
            .select("*")
            .not("id", "in", `(${answeredIds.join(",")})`);

        if (quizzes && quizzes.length > 0) {
            const randomIndex = Math.floor(Math.random() * quizzes.length);
            setQuiz(quizzes[randomIndex]);
        } else {
            setQuiz(null);
        }
    }

    // 正解処理
    async function handleCorrect(openedCount: number) {
        if (!quiz || !session) return;

        await supabase.from("quiz_answers").insert({
            quiz_id: quiz.id,
            user_id: session.user.id,
            opened_letters: openedCount,
        });

        alert("正解！記録しました。次のクイズを読み込みます。");
        fetchRandomQuiz();
    }

    // クイズ取得（セッション変更時）
    useEffect(() => {
        fetchRandomQuiz();
    }, [session]);

    // GitHubログイン処理
    const handleGitHubLogin = async () => {
        await supabase.auth.signInWithOAuth({
            provider: "github",
            options: { redirectTo: window.location.origin },
        });
    };

    // ログインしていない場合は AuthForm + GitHubボタンを表示
    if (!session) {
        return (
            <div className="min-h-screen flex flex-col justify-center items-center bg-gray-900 text-white p-6 gap-4">
                <h2 className="text-xl font-bold">ログイン / 新規登録</h2>
                <AuthForm
                    onLogin={async () => {
                        const { data } = await supabase.auth.getSession();
                        setSession(data.session ?? null);
                    }}
                />
                <button
                    onClick={handleGitHubLogin}
                    className="px-4 py-2 bg-gray-700 rounded hover:bg-gray-600"
                >
                    GitHubでログイン
                </button>
            </div>
        );
    }

    // プロフィール未登録ならニックネームフォームを表示（GitHubログイン後）
    if (!profile) {
        return (
            <div className="min-h-screen flex flex-col justify-center items-center bg-gray-900 text-white p-6">
                <h2 className="mb-4 text-xl font-bold">ニックネームを登録してください</h2>
                <NicknameForm
                    userId={session.user.id}
                    onComplete={async () => {
                        const { data } = await supabase
                            .from("profiles")
                            .select("*")
                            .eq("id", session.user.id)
                            .single();
                        setProfile(data);
                    }}
                />
            </div>
        );
    }

    // 通常画面
    return (
        <div className="min-h-screen bg-gray-900 text-white p-6">
            <div className="flex justify-between items-center mb-4">
                <span>ログイン中: {profile?.nickname || session.user.email}</span>
                <button
                    onClick={() => supabase.auth.signOut()}
                    className="px-4 py-2 bg-red-500 rounded hover:bg-red-600"
                >
                    ログアウト
                </button>
            </div>

            <Tabs defaultValue="play" className="w-full">
                <TabsList>
                    <TabsTrigger value="play">クイズ挑戦</TabsTrigger>
                    <TabsTrigger value="post">クイズ投稿</TabsTrigger>
                    <TabsTrigger value="mylist">回答済み一覧</TabsTrigger>
                </TabsList>

                <TabsContent value="play">
                    {quiz ? (
                        <QuizPlay
                            userId={session.user.id}
                            quizId={quiz.id.toString()}
                            question={quiz.question}
                            correctAnswer={quiz.answer}
                            onCorrect={handleCorrect}
                        />
                    ) : (
                        <p>新しいクイズはありません。投稿を待ちましょう。</p>
                    )}
                </TabsContent>

                <TabsContent value="post">
                    <QuizPostForm user={session.user} />
                </TabsContent>

                <TabsContent value="mylist">
                    <MyQuizList userId={session.user.id} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
