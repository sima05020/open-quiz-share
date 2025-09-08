"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface MyQuizListProps {
    userId: string;
}

interface MyQuizRecord {
    quizId: string;
    question: string;
    answer: string;
    openedLetters: number;
    rank: number;
    creatorName: string;
}

export default function MyQuizList({ userId }: MyQuizListProps) {
    const [quizzes, setQuizzes] = useState<MyQuizRecord[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!userId) return;

        async function fetchMyQuizzes() {
            setLoading(true);
            const { data, error } = await supabase
                .from("quiz_answers")
                .select(`
                    opened_letters,
                    answer,
                    quiz:quiz_id (
                        id,
                        question,
                        answer,
                        user_id,
                        profiles (
                        nickname
                        )
                    )
                `)
                .eq("user_id", userId)
                .order("created_at", { ascending: false })
                .limit(10);


            if (error) {
                console.error("Error fetching quiz answers:", error);
                setQuizzes([]);
                setLoading(false);
                return;
            }

            if (!data) {
                setQuizzes([]);
                setLoading(false);
                return;
            }

            // 各クイズごとに順位を計算
            const records: MyQuizRecord[] = await Promise.all(
                data.map(async (ans: any) => {
                    const quiz = ans.quiz;
                    let rank = 1;
                    if (quiz?.id) {
                        const { data: allAnswers } = await supabase
                            .from("quiz_answers")
                            .select("opened_letters,user_id")
                            .eq("quiz_id", quiz.id)
                            .order("opened_letters", { ascending: true });

                        if (allAnswers) {
                            rank =
                                allAnswers.findIndex(
                                    (a: any) =>
                                        a.user_id === userId &&
                                        a.opened_letters === ans.opened_letters
                                ) + 1;
                        }
                    }
                    return {
                        quizId: quiz?.id,
                        question: quiz?.question,
                        answer: ans.answer,
                        openedLetters: ans.opened_letters,
                        rank: rank || 1,
                        creatorName:
                            quiz?.profiles?.nickname ||
                            "(ニックネーム未登録)",
                    };
                })
            );

            setQuizzes(records);
            setLoading(false);
        }

        fetchMyQuizzes();
    }, [userId]);

    if (loading) return <p>読み込み中...</p>;
    if (quizzes.length === 0) {
        return <p>まだ回答済みのクイズはありません。</p>;
    }

    return (
        <div className="space-y-4">
            <h3 className="font-bold text-lg">回答済みクイズ一覧</h3>
            <ol className="list-decimal ml-4">
                {quizzes.map((q) => (
                    <li key={q.quizId + q.openedLetters} className="mb-2">
                        <p>
                            <span className="font-semibold">あなたの順位：{q.rank}位</span>：
                            {q.question} <br />
                            回答: {q.answer} / 作成者: {q.creatorName} / 開示文字数:{" "}
                            {q.openedLetters}
                        </p>
                    </li>
                ))}
            </ol>
        </div>
    );
}
