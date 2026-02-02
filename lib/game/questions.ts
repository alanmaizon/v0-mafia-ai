import type { Question } from "./types"

export const QUESTIONS: Question[] = [
  // Personal preferences
  { id: "q1", text: "What's your guilty pleasure TV show?", category: "entertainment" },
  { id: "q2", text: "What's a food you secretly love but are embarrassed to admit?", category: "food" },
  { id: "q3", text: "What's the weirdest thing in your refrigerator right now?", category: "random" },
  { id: "q4", text: "What song do you sing in the shower?", category: "entertainment" },
  { id: "q5", text: "What's a skill you wish you had?", category: "personal" },
  
  // Hypotheticals
  { id: "q6", text: "If you could only eat one cuisine for the rest of your life, what would it be?", category: "food" },
  { id: "q7", text: "If you won the lottery tomorrow, what's the first thing you'd buy?", category: "hypothetical" },
  { id: "q8", text: "If you could live in any fictional world, which would you choose?", category: "entertainment" },
  { id: "q9", text: "If you could have dinner with anyone, dead or alive, who would it be?", category: "hypothetical" },
  { id: "q10", text: "If you had to delete all but 3 apps from your phone, which would you keep?", category: "tech" },
  
  // Opinions
  { id: "q11", text: "What's the most overrated tourist destination?", category: "travel" },
  { id: "q12", text: "What trend do you not understand?", category: "random" },
  { id: "q13", text: "What's something everyone loves but you don't?", category: "personal" },
  { id: "q14", text: "What's the best pizza topping combination?", category: "food" },
  { id: "q15", text: "What movie do you quote the most?", category: "entertainment" },
  
  // Experiences
  { id: "q16", text: "What's the most embarrassing thing that happened to you recently?", category: "personal" },
  { id: "q17", text: "What's your go-to karaoke song?", category: "entertainment" },
  { id: "q18", text: "What's the strangest compliment you've ever received?", category: "random" },
  { id: "q19", text: "What's your most unpopular opinion?", category: "personal" },
  { id: "q20", text: "What childhood cartoon would you still watch today?", category: "entertainment" },
  
  // Fun & quirky
  { id: "q21", text: "What's your irrational fear?", category: "personal" },
  { id: "q22", text: "If you were a vegetable, which would you be and why?", category: "random" },
  { id: "q23", text: "What's the worst gift you've ever received?", category: "personal" },
  { id: "q24", text: "What conspiracy theory do you find most interesting?", category: "random" },
  { id: "q25", text: "What's your comfort movie when you're feeling down?", category: "entertainment" },
  
  // More personal
  { id: "q26", text: "What's a habit you're trying to break?", category: "personal" },
  { id: "q27", text: "What's the last thing that made you laugh out loud?", category: "personal" },
  { id: "q28", text: "What's your most used emoji?", category: "tech" },
  { id: "q29", text: "What's a hill you're willing to die on?", category: "personal" },
  { id: "q30", text: "What's something you've pretended to understand but actually don't?", category: "random" },
]

// Track used questions to avoid repeats
let usedQuestionIds: Set<string> = new Set()

export function getRandomQuestion(): Question {
  const availableQuestions = QUESTIONS.filter(q => !usedQuestionIds.has(q.id))
  
  // Reset if we've used all questions
  if (availableQuestions.length === 0) {
    usedQuestionIds = new Set()
    return QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]
  }
  
  const question = availableQuestions[Math.floor(Math.random() * availableQuestions.length)]
  usedQuestionIds.add(question.id)
  return question
}

export function resetQuestions(): void {
  usedQuestionIds = new Set()
}

export function getQuestionById(id: string): Question | undefined {
  return QUESTIONS.find(q => q.id === id)
}
