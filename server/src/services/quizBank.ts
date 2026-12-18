import type { QuizQuestion } from "../entities/SkillQuiz";
import { QUIZ_BANK_ALL } from "./quizBankAll";

/**
 * Hand-written questions for the demo account's teach skills, used only when the AI
 * can't write a quiz, so a judge can always try the Skill Check.
 */
const DEMO_BANK: Record<string, QuizQuestion[]> = {
  React: [
    { question: "What does calling a state setter from useState do?", options: ["Changes the variable right away in the current render", "Schedules a re-render with the new value", "Reloads the whole page", "Updates the DOM directly without rendering"], answer: 1, explanation: "Setting state queues a re-render; the new value shows up in the next render, not in the current one." },
    { question: "Why does React want a stable `key` on items in a list?", options: ["To style each item", "So it can match items between renders and keep their state", "To make the list sortable", "Keys are only needed for accessibility"], answer: 1, explanation: "Keys let React tell which item is which between renders, so state and DOM stay with the right item." },
    { question: "When does a useEffect with an empty dependency array run?", options: ["On every render", "Only after the first render (and its cleanup on unmount)", "Before the first render", "Never, it is a no-op"], answer: 1, explanation: "An empty array means no dependencies change, so the effect runs once after mounting and cleans up on unmount." },
    { question: "What is the main job of useMemo?", options: ["Store data across page reloads", "Cache a computed value until its dependencies change", "Run side effects after render", "Create a ref to a DOM node"], answer: 1, explanation: "useMemo re-computes a value only when one of its dependencies changes." },
    { question: "How should a child component send data up to its parent?", options: ["Edit the parent's props directly", "Call a function the parent passed down as a prop", "Use document.getElementById", "Return the data from render"], answer: 1, explanation: "Props flow down; the parent passes a callback and the child calls it with the data." },
  ],
  TypeScript: [
    { question: "What is the difference between `unknown` and `any`?", options: ["There is none", "`unknown` must be narrowed before use; `any` skips type checking", "`any` is safer than `unknown`", "`unknown` only works with strings"], answer: 1, explanation: "You can't use an `unknown` value until you narrow it; `any` turns the type checker off for that value." },
    { question: "What does `Partial<User>` produce?", options: ["A User with every property required", "A User type where every property is optional", "An array of Users", "A User with only its methods"], answer: 1, explanation: "Partial<T> makes every property of T optional." },
    { question: "Which narrows `x: string | number` to a string inside an if?", options: ["if (x instanceof String)", "if (typeof x === \"string\")", "if (x as string)", "if (x.length)"], answer: 1, explanation: "A typeof check is a type guard that TypeScript understands for primitives." },
    { question: "What is a discriminated union good for?", options: ["Making a type faster at runtime", "Letting TypeScript pick the right member of a union from a shared literal field", "Merging two interfaces", "Exporting types from a module"], answer: 1, explanation: "A shared literal field like `kind` lets TypeScript narrow a union to one member in a switch or if." },
    { question: "What does `as const` do to `[\"a\", \"b\"]`?", options: ["Nothing", "Makes it a readonly tuple of the literal types \"a\" and \"b\"", "Turns it into a Set", "Freezes it at runtime only"], answer: 1, explanation: "`as const` infers the narrowest literal types and makes arrays readonly tuples." },
  ],
  "Node.js": [
    { question: "What does the Node.js event loop let a single thread do?", options: ["Run several CPU cores at once", "Handle many I/O operations without waiting on each one", "Run code faster than C", "Skip garbage collection"], answer: 1, explanation: "While I/O is in progress, the loop keeps running other callbacks, so one thread can serve many requests." },
    { question: "Why should you avoid `fs.readFileSync` inside a request handler?", options: ["It can't read text files", "It blocks the event loop, so every other request waits", "It is deprecated", "It only works on Windows"], answer: 1, explanation: "Sync calls block the only thread; all other requests wait until the file is read." },
    { question: "What does `await` do inside an async function?", options: ["Blocks the whole process until the promise settles", "Pauses that function until the promise settles, while other work continues", "Creates a new thread", "Retries the promise on failure"], answer: 1, explanation: "await pauses only the current async function; the event loop keeps running other work." },
    { question: "Where should secrets like a database password live in a Node app?", options: ["Hard-coded in the source", "In environment variables, read via process.env", "In package.json", "In a public folder"], answer: 1, explanation: "Environment variables keep secrets out of the code and the repository." },
    { question: "In Express, what does calling `next(err)` do?", options: ["Ends the process", "Skips to the error-handling middleware", "Sends a 200 response", "Restarts the route"], answer: 1, explanation: "Passing an error to next() jumps to middleware with the (err, req, res, next) signature." },
  ],
};

/** Every skill in the catalog has backup questions; the demo skills keep their own set. */
export const QUIZ_BANK: Record<string, QuizQuestion[]> = { ...QUIZ_BANK_ALL, ...DEMO_BANK };
