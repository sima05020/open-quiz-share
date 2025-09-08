"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface QuizPlayProps {
    userId: string;
    quizId: string | number;
    question: string;
    correctAnswer: string;
    onCorrect: (openedCount: number) => void;
}

interface AnswerRecord {
    user_id: string;
    opened_letters: number;
    answer: string;
    correct?: boolean;
    reason?: string;
    user?: {
        email?: string;
        user_metadata?: { name?: string };
    } | null;
}

export default function QuizPlay({
    userId,
    quizId,
    question,
    correctAnswer,
    onCorrect,
}: QuizPlayProps) {
    const [revealed, setRevealed] = useState<boolean[]>([]);
    const [answer, setAnswer] = useState("");
    const [openedCount, setOpenedCount] = useState(0);
    const [answered, setAnswered] = useState(false);
    const [previousAnswer, setPreviousAnswer] = useState("");
    const [ranking, setRanking] = useState<AnswerRecord[]>([]);
    const [isComposing, setIsComposing] = useState(false);
    const [mode, setMode] = useState<"play" | "readonly">("play");
    const [attempts, setAttempts] = useState(0);
    const isLeaving = useRef(false);

    // 初期化・回答履歴取得・再挑戦禁止
    useEffect(() => {
        setRevealed(Array.from(question).map(() => false));
        setOpenedCount(0);
        setAnswer("");
        setAnswered(false);
        setPreviousAnswer("");
        setAttempts(0);
        setMode("play");

        async function fetchAnswerData() {
            // 既に挑戦済みかチェック
            const { data: existing } = await supabase
                .from("quiz_answers")
                .select("id,answer")
                .eq("quiz_id", quizId)
                .eq("user_id", userId)
                .maybeSingle();

            if (existing) {
                setMode("readonly");
                setAnswered(true);
                setPreviousAnswer(existing.answer);
                setRevealed(Array.from(question).map(() => true));
                setOpenedCount(question.length);
            }

            // ランキング取得
            const { data } = await supabase
                .from("quiz_answers")
                .select(`
                    opened_letters,
                    answer,
                    user_id,
                    correct,
                    reason,
                    user:user_id!inner ( email, user_metadata )
                `)
                .eq("quiz_id", quizId)
                .order("opened_letters", { ascending: true });

            if (data) {
                setRanking(data as AnswerRecord[]);
            }
        }

        fetchAnswerData();
    }, [quizId, question, userId]);

    // 文字クリックで開示
    function handleReveal(idx: number) {
        if (answered || mode === "readonly") return;
        if (!revealed[idx]) {
            const newRevealed = [...revealed];
            newRevealed[idx] = true;
            setRevealed(newRevealed);
            setOpenedCount((c) => c + 1);
        }
    }

    // ページ離脱防止＆離脱時に不正解記録
    useEffect(() => {
        if (mode !== "play" || answered) return;

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "挑戦中のクイズがあります。本当に移動しますか？";
        };

        const handleVisibilityChange = async () => {
            if (document.visibilityState === "hidden" && !isLeaving.current) {
                isLeaving.current = true;
                await supabase.from("quiz_answers").insert({
                    quiz_id: quizId,
                    user_id: userId,
                    answer: null,
                    opened_letters: openedCount,
                    correct: false,
                    reason: "離脱"
                });
            }
        };

        window.addEventListener("beforeunload", handleBeforeUnload);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [mode, quizId, userId, openedCount, answered]);

    // 回答送信（3回まで）
    async function handleSubmit() {
        if (!quizId) {
            alert("クイズIDが不明です。");
            return;
        }
        if (mode !== "play" || answered) return;

        if (answer !== correctAnswer) {
            const next = attempts + 1;
            setAttempts(next);

            // ★ここで不正解時のopened_lettersを「問題文の長さ+1」にする
            const failOpenedLetters = question.length + 1;

            if (next >= 3) {
                await supabase.from("quiz_answers").insert({
                    quiz_id: quizId,
                    user_id: userId,
                    answer,
                    opened_letters: failOpenedLetters,
                    correct: false,
                    reason: "3回不正解"
                });
                alert("3回不正解になりました。不正解として記録します。");
                setAnswered(true);
                setMode("readonly");
                setPreviousAnswer(answer);
                setRevealed(Array.from(question).map(() => true));
                setOpenedCount(failOpenedLetters);
            } else {
                alert(`不正解です。残り ${3 - next} 回挑戦できます。`);
            }
            return;
        }

        // 正解
        const { error } = await supabase.from("quiz_answers").insert({
            quiz_id: quizId,
            user_id: userId,
            opened_letters: openedCount,
            answer,
            correct: true
        });

        if (error) {
            alert("送信エラー: " + error.message);
            return;
        }

        onCorrect(openedCount);
        setAnswered(true);
        setPreviousAnswer(answer);
        setRevealed(Array.from(question).map(() => true));
        setMode("readonly");
    }

    // ランキング表示用スタイル
    const getRankColor = (idx: number) => {
        switch (idx) {
            case 0:
                return "text-yellow-400 font-bold"; // 1位：ゴールド
            case 1:
                return "text-gray-300 font-semibold"; // 2位：シルバー
            case 2:
                return "text-orange-400 font-semibold"; // 3位：ブロンズ
            default:
                return "text-white";
        }
    };

    return (
        <div className="space-y-4">
            {/* クイズ問題 */}
            <div className="flex flex-wrap gap-1 text-2xl">
                {Array.from(question).map((char, idx) => (
                    <button
                        key={idx}
                        onClick={() => handleReveal(idx)}
                        className={`w-10 h-10 flex items-center justify-center border rounded ${revealed[idx] ? "bg-white text-black" : "bg-gray-700 text-gray-700"
                            }`}
                    >
                        {revealed[idx] ? char : "・"}
                    </button>
                ))}
            </div>

            {/* 回答入力 */}
            {mode === "play" && (
                <div className="flex gap-2 items-center">
                    <input
                        type="text"
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        onCompositionStart={() => setIsComposing(true)}
                        onCompositionEnd={(e) => {
                            setIsComposing(false);
                            setAnswer(e.currentTarget.value);
                        }}
                        disabled={answered}
                        className="px-2 py-1 border rounded bg-gray-800 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="答えを入力"
                    />
                    {!answered && (
                        <button
                            onClick={handleSubmit}
                            className="px-4 py-2 bg-green-500 rounded hover:bg-green-600"
                        >
                            解答
                        </button>
                    )}
                </div>
            )}

            {/* 開示文字数 */}
            <p>開示した文字数: {openedCount}</p>

            {/* 回答済みの場合 */}
            {answered && <p>あなたの回答: {previousAnswer}</p>}

            {/* ランキング表示 */}
            {ranking.length > 0 && (
                <div className="mt-4">
                    <h3 className="font-bold text-lg">最短開示数ランキング</h3>
                    <ol className="list-decimal ml-4 space-y-1">
                        {ranking.map((r, idx) => (
                            <li key={idx} className={`flex justify-between ${getRankColor(idx)}`}>
                                <span>
                                    {r.user?.user_metadata?.name || r.user?.email || r.user_id}
                                    {r.correct === false && r.reason ? `（${r.reason}）` : ""}
                                </span>
                                <span>{r.opened_letters}文字</span>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {/* 閲覧のみモードの場合 */}
            {mode === "readonly" && (
                <div className="mt-4 text-yellow-400">
                    <p>このクイズには既に挑戦済みです。再挑戦はできません。</p>
                </div>
            )}
        </div>
    );
}