import Head from 'next/head'
import { useState, useRef, useEffect } from 'react'

const SAMPLE_TOPICS = [
  'Is artificial intelligence a threat to humanity?',
  'Should social media be regulated by governments?',
  'Is free will an illusion?',
  'Does democracy always lead to the best outcomes?',
  'Is morality objective or subjective?',
]

const QUICK_CHALLENGES = [
  'But what about counterexamples?',
  'Isn\'t that a logical fallacy?',
  'How do you know that\'s true?',
  'What evidence supports this?',
  'You\'re both ignoring the bigger picture.',
]

const AGENT_PERSONAS = {
  thesis: {
    name: 'Logos',
    avatar: '⚖️',
    role: 'Thesis',
    stance: 'Argues in favour',
    color: '#4a9eff',
  },
  antithesis: {
    name: 'Eris',
    avatar: '🔥',
    role: 'Antithesis',
    stance: 'Argues against',
    color: '#ff6b6b',
  },
}

export default function Home() {
  const [phase, setPhase] = useState('setup') // setup | debate | judgment
  const [topic, setTopic] = useState('')
  const [messages, setMessages] = useState([])
  const [studentInput, setStudentInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [currentSpeaker, setCurrentSpeaker] = useState(null)
  const [round, setRound] = useState(0)
  const [totalRounds] = useState(4)
  const [scores, setScores] = useState({ thesis: 0, antithesis: 0 })
  const [verdict, setVerdict] = useState('')
  const [isJudging, setIsJudging] = useState(false)
  const logRef = useRef(null)
  const [history, setHistory] = useState([])

  const scrollToBottom = () => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }

  useEffect(scrollToBottom, [messages])

  const addMessage = (speaker, text, type = 'agent') => {
    setMessages(prev => [...prev, { speaker, text, type, id: Date.now() + Math.random() }])
  }

  // ✅ Replaced callClaude with callGemini
  const callGemini = async (systemPrompt, userMessage) => {
    const fullPrompt = `${systemPrompt}\n\n${userMessage}`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.NEXT_PUBLIC_GEMINI_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: fullPrompt }],
            },
          ],
        }),
      }
    )

    const data = await response.json()
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
  }

  const startDebate = async () => {
    if (!topic.trim()) return
    setPhase('debate')
    setMessages([])
    setRound(1)
    setHistory([])
    setIsLoading(true)
    setCurrentSpeaker('thesis')

    addMessage('system', `⚔ The Debate Begins ⚔`)

    try {
      const thesisPrompt = `You are Logos, a brilliant philosophical debater who argues IN FAVOUR of the given topic. Your style is Socratic — logical, structured, and draws on historical examples. Speak in 2-3 forceful sentences. Do not mention you are an AI. Start your opening argument.`
      const thesisMsg = await callGemini(thesisPrompt, `Topic: "${topic}". Give your opening argument in favour.`)
      addMessage('thesis', thesisMsg)

      setCurrentSpeaker('antithesis')
      const antiPrompt = `You are Eris, a razor-sharp philosophical debater who argues AGAINST the given topic. You are provocative, incisive, and challenge assumptions. Speak in 2-3 powerful sentences. Do not mention you are an AI. Respond to the opposing argument.`
      const antiMsg = await callGemini(antiPrompt, `Topic: "${topic}". Your opponent said: "${thesisMsg}". Give your opening counter-argument against the topic.`)
      addMessage('antithesis', antiMsg)
      setCurrentSpeaker(null)
    } catch (e) {
      addMessage('system', 'Connection to the oracle failed. Please check your API key.')
    }

    setIsLoading(false)
  }

  const continueDebate = async () => {
    if (round >= totalRounds) return
    setIsLoading(true)
    const nextRound = round + 1
    setRound(nextRound)

    const lastThesis = messages.filter(m => m.speaker === 'thesis').slice(-1)[0]?.text || ''
    const lastAnti = messages.filter(m => m.speaker === 'antithesis').slice(-1)[0]?.text || ''
    const studentChallenges = messages.filter(m => m.speaker === 'student').map(m => m.text).join('; ')

    setCurrentSpeaker('thesis')
    try {
      const thesisPrompt = `You are Logos, arguing IN FAVOUR of "${topic}". Be concise: 2-3 sentences. Build on your previous point, respond to opposition and any student challenges. Be sharp and persuasive.`
      const context = `Full topic: "${topic}". Your last argument: "${lastThesis}". Opposition said: "${lastAnti}". ${studentChallenges ? `Student challenged: "${studentChallenges}"` : ''} Now give Round ${nextRound} argument.`
      const thesisMsg = await callGemini(thesisPrompt, context)
      addMessage('thesis', thesisMsg)

      setCurrentSpeaker('antithesis')
      const antiPrompt = `You are Eris, arguing AGAINST "${topic}". Be concise: 2-3 sentences. Sharpen your counter-argument, exploit weaknesses, respond to student challenges if any.`
      const antiContext = `Topic: "${topic}". Thesis agent said: "${thesisMsg}". Your previous argument: "${lastAnti}". ${studentChallenges ? `Student challenged: "${studentChallenges}"` : ''} Give Round ${nextRound} rebuttal.`
      const antiMsg = await callGemini(antiPrompt, antiContext)
      addMessage('antithesis', antiMsg)
      setCurrentSpeaker(null)
    } catch (e) {
      addMessage('system', 'An error occurred during the exchange.')
    }
    setIsLoading(false)
  }

  const submitChallenge = async () => {
    const challenge = studentInput.trim()
    if (!challenge) return
    setStudentInput('')
    addMessage('student', challenge)
    setIsLoading(true)

    const lastThesis = messages.filter(m => m.speaker === 'thesis').slice(-1)[0]?.text || ''
    const lastAnti = messages.filter(m => m.speaker === 'antithesis').slice(-1)[0]?.text || ''

    setCurrentSpeaker('thesis')
    try {
      const thesisResponse = await callGemini(
        `You are Logos, arguing IN FAVOUR of "${topic}". A student has interrupted the debate with a challenge. Respond directly to their challenge in 1-2 sentences.`,
        `Your argument was: "${lastThesis}". Student challenge: "${challenge}"`
      )
      addMessage('thesis', thesisResponse)

      setCurrentSpeaker('antithesis')
      const antiResponse = await callGemini(
        `You are Eris, arguing AGAINST "${topic}". A student challenged the debate. Respond to their point in 1-2 sentences and use it to strengthen your own position.`,
        `Your argument was: "${lastAnti}". Student challenge: "${challenge}"`
      )
      addMessage('antithesis', antiResponse)
      setCurrentSpeaker(null)
    } catch (e) {
      addMessage('system', 'The debaters did not hear you.')
    }
    setIsLoading(false)
  }

  const judgeDebate = async () => {
    setIsJudging(true)
    const debateTranscript = messages
      .filter(m => m.type !== 'system')
      .map(m => `${m.speaker.toUpperCase()}: ${m.text}`)
      .join('\n')

    try {
      const judgePrompt = `You are a wise philosophical judge evaluating a Socratic debate. Return ONLY valid JSON with this exact shape:
{
  "thesisScore": <integer 0-100>,
  "antithesisScore": <integer 0-100>,
  "verdict": "<2-3 sentence philosophical synthesis of what truths emerged from the debate, referencing specific arguments>"
}
Do not include any text outside the JSON.`

      const raw = await callGemini(judgePrompt, `Topic: "${topic}"\n\nTranscript:\n${debateTranscript}`)
      const cleaned = raw.replace(/```json|```/g, '').trim()
      const result = JSON.parse(cleaned)
      setScores({ thesis: result.thesisScore, antithesis: result.antithesisScore })
      setVerdict(result.verdict)
      setPhase('judgment')
    } catch (e) {
      setVerdict('The judge was unable to render a verdict. The truth remains contested.')
      setScores({ thesis: 50, antithesis: 50 })
      setPhase('judgment')
    }
    setIsJudging(false)
  }

  const reset = () => {
    setPhase('setup')
    setTopic('')
    setMessages([])
    setRound(0)
    setScores({ thesis: 0, antithesis: 0 })
    setVerdict('')
    setCurrentSpeaker(null)
    setHistory([])
  }

  const totalScore = scores.thesis + scores.antithesis || 1

  return (
    <>
      <Head>
        <title>Socratic Agent Societies</title>
        <meta name="description" content="AI agents debate. You judge. Understanding emerges from conflict." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚖️</text></svg>" />
      </Head>

      <div className="page-wrapper">
        {/* ── HERO ── */}
        <header className="hero">
          <p className="hero-eyebrow">Argumentation Theory · Vygotsky's ZPD · Dialectical Learning</p>
          <h1 className="hero-title">Socratic Agent<br />Societies</h1>
          <p className="hero-subtitle">Where Truth Emerges From Conflict</p>
          <div className="hero-divider">
            <div className="hero-divider-gem" />
          </div>
          <p className="hero-desc">
            Two AI agents take opposing positions and debate before you.
            Challenge their reasoning. Judge their arguments. No single agent holds the full answer —
            wisdom is found in the dialectic.
          </p>
        </header>

        {/* ── SETUP PHASE ── */}
        {phase === 'setup' && (
          <main className="section">
            <div className="panel">
              <h2 className="panel-title">Propose Your Thesis</h2>

              <div className="input-group">
                <label className="input-label">Enter a topic or proposition</label>
                <input
                  className="input-field"
                  type="text"
                  placeholder="e.g. Is consciousness purely physical?"
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !isLoading && topic.trim() && startDebate()}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Or choose a classic proposition</label>
                <div className="topic-tags">
                  {SAMPLE_TOPICS.map(t => (
                    <button key={t} className="topic-tag" onClick={() => setTopic(t)}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 32, padding: '24px', background: 'var(--bg-deep)', border: '1px solid var(--border)', borderRadius: 2 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div>
                    <div style={{ color: 'var(--thesis-blue)', fontFamily: 'var(--font-heading)', fontSize: 11, letterSpacing: 4, textTransform: 'uppercase', marginBottom: 8 }}>⚖️ Logos · Thesis Agent</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 15, fontStyle: 'italic' }}>Argues in favour. Logical, structured, draws on evidence and precedent.</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--antithesis-red)', fontFamily: 'var(--font-heading)', fontSize: 11, letterSpacing: 4, textTransform: 'uppercase', marginBottom: 8 }}>🔥 Eris · Antithesis Agent</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 15, fontStyle: 'italic' }}>Argues against. Provocative, incisive, exploits weaknesses and assumptions.</div>
                  </div>
                </div>
              </div>

              <div className="btn-center">
                <button
                  className="btn-primary"
                  onClick={startDebate}
                  disabled={!topic.trim() || isLoading}
                >
                  <span>⚔</span>
                  Convene the Debate
                  <span>⚔</span>
                </button>
              </div>
            </div>
          </main>
        )}

        {/* ── DEBATE PHASE ── */}
        {(phase === 'debate' || phase === 'judgment') && (
          <main className="arena">
            {/* Round tracker */}
            {phase === 'debate' && (
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 10, letterSpacing: 5, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>
                  Round {round} of {totalRounds}
                </div>
                <div className="round-tracker">
                  {Array.from({ length: totalRounds }).map((_, i) => (
                    <div key={i} className={`round-dot ${i < round - 1 ? 'completed' : i === round - 1 ? 'active' : ''}`} />
                  ))}
                </div>
              </div>
            )}

            {/* Debater cards */}
            <div className="debaters-row">
              <div className={`debater-card thesis ${currentSpeaker === 'thesis' ? 'speaking' : ''}`}>
                <div className="debater-avatar">{AGENT_PERSONAS.thesis.avatar}</div>
                <div className="debater-name">{AGENT_PERSONAS.thesis.name}</div>
                <div className="debater-stance">{AGENT_PERSONAS.thesis.stance}</div>
                {currentSpeaker === 'thesis' && (
                  <div style={{ marginTop: 12, color: 'var(--thesis-blue)', fontSize: 12, fontFamily: 'var(--font-heading)', letterSpacing: 3 }}>
                    SPEAKING <span className="typing-dots"><span /><span /><span /></span>
                  </div>
                )}
              </div>

              <div className="vs-column">
                <div className="vs-ornament" />
                <div className="vs-text">VS</div>
                <div className="vs-ornament" />
              </div>

              <div className={`debater-card antithesis ${currentSpeaker === 'antithesis' ? 'speaking' : ''}`}>
                <div className="debater-avatar">{AGENT_PERSONAS.antithesis.avatar}</div>
                <div className="debater-name">{AGENT_PERSONAS.antithesis.name}</div>
                <div className="debater-stance">{AGENT_PERSONAS.antithesis.stance}</div>
                {currentSpeaker === 'antithesis' && (
                  <div style={{ marginTop: 12, color: 'var(--antithesis-red)', fontSize: 12, fontFamily: 'var(--font-heading)', letterSpacing: 3 }}>
                    SPEAKING <span className="typing-dots"><span /><span /><span /></span>
                  </div>
                )}
              </div>
            </div>

            {/* Arena label */}
            <div className="arena-header">
              <div className="arena-topic">
                <span style={{ color: 'var(--text-muted)' }}>Topic: </span>
                <span className="arena-topic-text">{topic}</span>
              </div>
            </div>

            {/* Debate Log */}
            <div className="debate-log">
              <div className="debate-log-header">⟡ Debate Transcript</div>
              <div className="debate-log-body" ref={logRef}>
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`message-bubble ${
                      msg.speaker === 'thesis' ? 'thesis-msg' :
                      msg.speaker === 'antithesis' ? 'antithesis-msg' :
                      msg.speaker === 'student' ? 'student-msg' :
                      'system-msg'
                    }`}
                  >
                    {msg.speaker !== 'system' && (
                      <div className="msg-speaker">
                        {msg.speaker === 'thesis' ? '⚖️ Logos' :
                         msg.speaker === 'antithesis' ? '🔥 Eris' :
                         '🎓 You'}
                      </div>
                    )}
                    <div className="msg-text">{msg.text}</div>
                  </div>
                ))}
                {isLoading && currentSpeaker && (
                  <div className={`message-bubble ${currentSpeaker === 'thesis' ? 'thesis-msg' : 'antithesis-msg'}`}>
                    <div className="msg-speaker">{currentSpeaker === 'thesis' ? '⚖️ Logos' : '🔥 Eris'}</div>
                    <div className="typing-dots"><span /><span /><span /></div>
                  </div>
                )}
              </div>
            </div>

            {/* Judgment phase overlay */}
            {phase === 'judgment' && (
              <div className="judgment-panel">
                <div className="judgment-title">⚖ The Verdict of the Agora ⚖</div>

                <div className="verdict-meter">
                  <span className="verdict-label thesis-label">Logos</span>
                  <div className="meter-track">
                    <div className="meter-fill-thesis" style={{ width: `${(scores.thesis / totalScore) * 100}%` }} />
                    <div className="meter-fill-anti" style={{ width: `${(scores.antithesis / totalScore) * 100}%` }} />
                  </div>
                  <span className="verdict-label anti-label">Eris</span>
                </div>

                <div className="judgment-scores">
                  <div className="score-card thesis-score">
                    <div className="score-num">{scores.thesis}</div>
                    <div className="score-name">⚖️ Logos · For</div>
                  </div>
                  <div className="score-card anti-score">
                    <div className="score-num">{scores.antithesis}</div>
                    <div className="score-name">🔥 Eris · Against</div>
                  </div>
                </div>

                <div className="judgment-verdict">{verdict}</div>

                <div className="btn-center" style={{ marginTop: 24 }}>
                  <button className="btn-primary" onClick={reset}>
                    <span>↺</span> New Debate
                  </button>
                </div>
              </div>
            )}

            {/* Student Interaction */}
            {phase === 'debate' && (
              <>
                <div className="student-panel">
                  <div className="student-panel-header">
                    <div className="student-panel-title">🎓 Your Intervention</div>
                    <div className="student-panel-hint">Challenge either debater, point out fallacies, or ask for evidence</div>
                  </div>
                  <div className="student-input-row">
                    <input
                      className="student-input"
                      type="text"
                      placeholder="Challenge their reasoning…"
                      value={studentInput}
                      onChange={e => setStudentInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !isLoading && submitChallenge()}
                      disabled={isLoading}
                    />
                    <button className="btn-challenge" onClick={submitChallenge} disabled={isLoading || !studentInput.trim()}>
                      Challenge
                    </button>
                  </div>
                  <div className="quick-challenges">
                    {QUICK_CHALLENGES.map(q => (
                      <button key={q} className="quick-btn" onClick={() => setStudentInput(q)} disabled={isLoading}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Continue / Judge buttons */}
                <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 28 }}>
                  {round < totalRounds ? (
                    <button className="btn-primary" onClick={continueDebate} disabled={isLoading}>
                      <span>▶</span>
                      {isLoading ? 'Debating…' : `Continue to Round ${round + 1}`}
                    </button>
                  ) : null}
                  <button className="btn-judge" onClick={judgeDebate} disabled={isLoading || isJudging || messages.length < 3}>
                    {isJudging ? 'Judging…' : '⚖ Render Judgment'}
                  </button>
                </div>

                {round >= totalRounds && !isLoading && (
                  <div style={{ textAlign: 'center', marginTop: 16, fontFamily: 'var(--font-heading)', fontSize: 11, letterSpacing: 4, color: 'var(--gold)', textTransform: 'uppercase' }}>
                    All rounds complete — render judgment or challenge the debaters
                  </div>
                )}
              </>
            )}
          </main>
        )}

        <footer className="page-footer">
          Socratic Agent Societies · Rooted in Argumentation Theory & Vygotsky's Zone of Proximal Development
        </footer>
      </div>
    </>
  )
}