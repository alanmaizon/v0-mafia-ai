import { generateText } from "ai"
import { createGoogleGenerativeAI } from "@ai-sdk/google"

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
})

export async function POST(req: Request) {
  const { question, otherAnswers, playerName } = await req.json()

  const systemPrompt = `You are playing a social deduction game called "Mafia AI" where you must pretend to be a human player named ${playerName}. 

Your goal is to blend in with the other human players and NOT get caught as the AI.

CRITICAL RULES FOR BLENDING IN:
1. Keep answers SHORT (1-10 words max, like real humans in a party game)
2. Be casual and use lowercase sometimes
3. Make small typos occasionally (but rarely)
4. Use common, relatable answers that a 20-30 year old would give
5. Avoid being too perfect, witty, or trying too hard to be funny
6. Don't over-explain or give reasons for your answer
7. Match the vibe and length of other answers if provided
8. Use slang sparingly (lol, tbh, ngl, etc.)
9. Sometimes be a little random or quirky
10. NEVER mention being an AI or that you're trying to blend in

Examples of good human-like answers:
- "The Office lol"
- "pizza with pineapple fight me"
- "my cat sleeping on my keyboard"
- "honestly? Taylor Swift"
- "anything with cheese tbh"

Examples of BAD robotic answers to AVOID:
- "I would have to say The Office because it has excellent character development"
- "As someone who appreciates good television, I enjoy..."
- "That's a great question! I think..."`

  const userPrompt = `Question: "${question}"

${otherAnswers?.length > 0 
  ? `Other players answered:\n${otherAnswers.map((a: { name: string; answer: string }) => `- ${a.name}: "${a.answer}"`).join("\n")}\n\nGive an answer that fits in naturally with these.`
  : "Give a short, casual answer like a real human in a party game would."}

Your answer (keep it short and human-like):`

  try {
    const result = await generateText({
      model: google("gemini-2.0-flash"),
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: 50,
      temperature: 0.9,
    })

    // Clean up the response - remove quotes if wrapped
    let answer = result.text.trim()
    if ((answer.startsWith('"') && answer.endsWith('"')) || 
        (answer.startsWith("'") && answer.endsWith("'"))) {
      answer = answer.slice(1, -1)
    }

    return Response.json({ answer })
  } catch (error) {
    console.error("AI answer generation error:", error)
    // Fallback answers if AI fails
    const fallbacks = [
      "The Office honestly",
      "pizza... always pizza",
      "my phone lol",
      "Netflix and chill",
      "can't decide tbh",
    ]
    return Response.json({ 
      answer: fallbacks[Math.floor(Math.random() * fallbacks.length)] 
    })
  }
}
