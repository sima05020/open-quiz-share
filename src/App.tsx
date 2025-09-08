import { useEffect, useState } from "react"
import QuizForm from "./components/QuizForm"
import { supabase } from "./lib/supabaseClient"

function App() {
  const [session, setSession] = useState<any>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    )

    return () => subscription.unsubscribe()
  }, [])

  async function signInWithGithub() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: "github" })
    if (error) console.error(error)
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) console.error(error)
  }

  return (
    <div style={{ padding: "2rem" }}>
      {session ? (
        <>
          <p>ログイン中: {session.user.email}</p>
          <button onClick={signOut}>ログアウト</button>

          {/* 投稿フォーム */}
          <QuizForm user={session.user} />
        </>
      ) : (
        <button onClick={signInWithGithub}>GitHubでログイン</button>
      )}
    </div>
  )
}

export default App
