import type { Deck, Word } from "./types";

const today = () => new Date().toISOString();

function makeWord(
  word: string,
  meaning: string,
  chunks: string[],
  sentence: string,
  deckId: string,
): Word {
  return {
    id: `${deckId}-${word.toLowerCase()}`,
    word,
    meaning,
    chunks,
    sentence,
    deckId,
    box: 1,
    nextReviewAt: today(),
    createdAt: today(),
    history: [],
  };
}

export const SEED_DECKS: Deck[] = [
  { id: "essentials", name: "Commonly Misspelled", description: "20 words every writer should master", emoji: "⭐", builtin: true },
  { id: "tion", name: "-tion Pattern", description: "Words ending in -tion", emoji: "🔤", builtin: true },
  { id: "sion", name: "-sion Pattern", description: "Words ending in -sion", emoji: "🔤", builtin: true },
  { id: "able", name: "-able Pattern", description: "Words ending in -able", emoji: "🔤", builtin: true },
  { id: "ment", name: "-ment Pattern", description: "Words ending in -ment", emoji: "🔤", builtin: true },
  { id: "silent", name: "Silent Letters", description: "Tricky letters you don't hear", emoji: "🤫", builtin: true },
  { id: "irregular", name: "Irregular Words", description: "Don't follow the rules", emoji: "🌀", builtin: true },
  { id: "daily-bank", name: "Daily Bank", description: "20,000 words · 10 a day", emoji: "📅", builtin: true },
  { id: "my-words", name: "My Words", description: "Your personal word notebook", emoji: "📓", builtin: true },
];

export const SEED_WORDS: Word[] = [
  // Essentials — 20 commonly misspelled
  makeWord("Necessary", "Required; needed", ["nec", "es", "sa", "ry"], "It is necessary to study every day.", "essentials"),
  makeWord("Separate", "To set apart", ["sep", "a", "rate"], "Please separate the laundry by color.", "essentials"),
  makeWord("Achievement", "Something accomplished", ["a", "chieve", "ment"], "My achievement was completing my degree.", "essentials"),
  makeWord("Environment", "Surroundings", ["en", "vir", "on", "ment"], "We must protect the environment.", "essentials"),
  makeWord("Business", "Trade or company", ["busi", "ness"], "She runs a small business from home.", "essentials"),
  makeWord("Discipline", "Self-control; training", ["dis", "ci", "pline"], "Discipline leads to success.", "essentials"),
  makeWord("Opportunity", "A favorable chance", ["op", "por", "tu", "ni", "ty"], "Every challenge is an opportunity.", "essentials"),
  makeWord("Successful", "Achieving the goal", ["suc", "cess", "ful"], "He had a very successful career.", "essentials"),
  makeWord("Knowledge", "Information and understanding", ["know", "ledge"], "Knowledge is power.", "essentials"),
  makeWord("Government", "Body that governs a country", ["gov", "ern", "ment"], "The government announced new rules.", "essentials"),
  makeWord("Development", "Process of growing", ["de", "vel", "op", "ment"], "Software development requires patience.", "essentials"),
  makeWord("Psychology", "The study of the mind", ["psy", "chol", "o", "gy"], "She majored in psychology.", "essentials"),
  makeWord("Responsible", "Accountable for something", ["re", "spon", "si", "ble"], "You are responsible for your choices.", "essentials"),
  makeWord("Independent", "Not depending on others", ["in", "de", "pen", "dent"], "She became financially independent.", "essentials"),
  makeWord("Experience", "Practical knowledge", ["ex", "pe", "ri", "ence"], "Experience is the best teacher.", "essentials"),
  makeWord("Relationship", "A connection between people", ["re", "la", "tion", "ship"], "A strong relationship needs trust.", "essentials"),
  makeWord("Communication", "Exchange of information", ["com", "mu", "ni", "ca", "tion"], "Good communication builds teams.", "essentials"),
  makeWord("Leadership", "The act of leading", ["lead", "er", "ship"], "Leadership requires empathy.", "essentials"),
  makeWord("Education", "The process of learning", ["ed", "u", "ca", "tion"], "Education opens doors.", "essentials"),
  makeWord("Strength", "Power and resilience", ["strength"], "Find your inner strength.", "essentials"),

  // -tion
  makeWord("Action", "A thing done", ["ac", "tion"], "Take action today.", "tion"),
  makeWord("Nation", "A country", ["na", "tion"], "Our nation celebrates freedom.", "tion"),
  makeWord("Information", "Facts or knowledge", ["in", "for", "ma", "tion"], "Share useful information.", "tion"),
  makeWord("Conversation", "A spoken exchange", ["con", "ver", "sa", "tion"], "We had a great conversation.", "tion"),
  makeWord("Solution", "Answer to a problem", ["so", "lu", "tion"], "Find a creative solution.", "tion"),
  makeWord("Direction", "A path or course", ["di", "rec", "tion"], "Walk in the right direction.", "tion"),
  makeWord("Motivation", "Reason for acting", ["mo", "ti", "va", "tion"], "Find your motivation.", "tion"),
  makeWord("Celebration", "An act of celebrating", ["cel", "e", "bra", "tion"], "What a wonderful celebration!", "tion"),
  makeWord("Attention", "Mental focus", ["at", "ten", "tion"], "Pay close attention.", "tion"),
  makeWord("Question", "A query", ["ques", "tion"], "Ask any question you have.", "tion"),

  // -sion
  makeWord("Decision", "A conclusion", ["de", "ci", "sion"], "Make a wise decision.", "sion"),
  makeWord("Vision", "Sight or foresight", ["vi", "sion"], "He has a clear vision.", "sion"),
  makeWord("Division", "Splitting into parts", ["di", "vi", "sion"], "The division was fair.", "sion"),
  makeWord("Mission", "An important task", ["mis", "sion"], "Our mission is to help.", "sion"),
  makeWord("Passion", "Strong feeling", ["pas", "sion"], "Follow your passion.", "sion"),
  makeWord("Session", "A meeting", ["ses", "sion"], "The training session was great.", "sion"),
  makeWord("Discussion", "An exchange of ideas", ["dis", "cus", "sion"], "We had a long discussion.", "sion"),
  makeWord("Expression", "Showing of feeling", ["ex", "pres", "sion"], "Her expression was kind.", "sion"),

  // -able
  makeWord("Comfortable", "At ease", ["com", "fort", "a", "ble"], "This chair is comfortable.", "able"),
  makeWord("Reliable", "Trustworthy", ["re", "li", "a", "ble"], "She is a reliable friend.", "able"),
  makeWord("Available", "Ready for use", ["a", "vail", "a", "ble"], "Tickets are available now.", "able"),
  makeWord("Capable", "Able to do things", ["ca", "pa", "ble"], "You are capable of more.", "able"),
  makeWord("Valuable", "Worth a lot", ["val", "u", "a", "ble"], "Time is valuable.", "able"),
  makeWord("Enjoyable", "Pleasant", ["en", "joy", "a", "ble"], "An enjoyable evening.", "able"),
  makeWord("Suitable", "Right for purpose", ["suit", "a", "ble"], "Wear suitable clothes.", "able"),
  makeWord("Notable", "Worthy of attention", ["no", "ta", "ble"], "A notable achievement.", "able"),

  // -ment
  makeWord("Management", "Control of affairs", ["man", "age", "ment"], "Time management is key.", "ment"),
  makeWord("Agreement", "Mutual understanding", ["a", "gree", "ment"], "We signed the agreement.", "ment"),
  makeWord("Movement", "Change of position", ["move", "ment"], "A small movement helped.", "ment"),
  makeWord("Excitement", "Great enthusiasm", ["ex", "cite", "ment"], "The excitement was real.", "ment"),
  makeWord("Improvement", "Getting better", ["im", "prove", "ment"], "Great improvement today!", "ment"),
  makeWord("Statement", "Something stated", ["state", "ment"], "Make a clear statement.", "ment"),
  makeWord("Argument", "A disagreement", ["ar", "gu", "ment"], "Avoid a pointless argument.", "ment"),
  makeWord("Equipment", "Tools needed", ["e", "quip", "ment"], "Bring the right equipment.", "ment"),

  // Silent letters
  makeWord("Knife", "A cutting tool", ["k(silent)", "nife"], "Use a sharp knife carefully.", "silent"),
  makeWord("Honest", "Truthful", ["h(silent)", "on", "est"], "Be honest with yourself.", "silent"),
  makeWord("Write", "To form letters", ["w(silent)", "rite"], "Write it from memory.", "silent"),
  makeWord("Doubt", "Uncertainty", ["doub", "t — b is silent"], "Never doubt your worth.", "silent"),
  makeWord("Wednesday", "Day of the week", ["wed", "nes(silent d)", "day"], "See you on Wednesday.", "silent"),
  makeWord("Island", "Land in water", ["is(silent s)", "land"], "We visited a tiny island.", "silent"),
  makeWord("Listen", "To hear with attention", ["lis(silent t)", "ten"], "Listen carefully now.", "silent"),
  makeWord("Castle", "A fortress", ["cas(silent t)", "le"], "The castle stood tall.", "silent"),

  // Irregular
  makeWord("Enough", "Sufficient", ["e", "nough"], "That's enough for today.", "irregular"),
  makeWord("Through", "From end to end", ["through"], "Walk through the door.", "irregular"),
  makeWord("Colonel", "A military rank", ["col", "o", "nel — pronounced 'kernel'"], "The colonel gave orders.", "irregular"),
  makeWord("Rhythm", "A pattern of sound", ["rhy", "thm"], "Find your own rhythm.", "irregular"),
  makeWord("Yacht", "A sailing boat", ["yacht"], "We sailed the yacht.", "irregular"),
  makeWord("Pneumonia", "A lung illness", ["p(silent)", "neu", "mo", "nia"], "He recovered from pneumonia.", "irregular"),
  makeWord("Receipt", "A proof of payment", ["re", "ceipt"], "Keep your receipt safe.", "irregular"),
  makeWord("Mischievous", "Playfully naughty", ["mis", "chie", "vous"], "A mischievous puppy.", "irregular"),
];
