import type { PromptBuilderConfig, PromptContext } from "../types";

/**
 * Day 1 — Ideation. Algorithmic prompt builder.
 *
 * The girl fills 4 required fields + 1 optional + a count. We assemble
 * a prompt that frames ChatGPT as a brainstorm partner (not a vending
 * machine), grounds the request in camp context (8-13yo founder in
 * Kuwait), demands SPECIFIC ideas, and structures the back-and-forth
 * so the AI doesn't dump everything at once.
 */

const EVERYONE_PATTERN = /^(everyone|anyone|all people|the world|people)\.?$/i;

function validateAudience(value: string): string | null {
  const v = value.trim();
  if (!v) return null; // required-ness handled separately
  if (v.length < 4) return "Be a little more specific. Who exactly?";
  if (EVERYONE_PATTERN.test(v)) {
    return "\"Everyone\" is too big — pick a real group. Who's the first person who'd use this?";
  }
  return null;
}

function buildDay1Prompt(
  answers: Record<string, string>,
  ctx: PromptContext
): string {
  const ageLine = ctx.girl.age
    ? `a ${ctx.girl.age}-year-old`
    : "a kid";
  const problem = answers.problem?.trim() ?? "";
  const audience = answers.audience?.trim() ?? "";
  const whyDifferent = answers.whyDifferent?.trim();
  const extraDetail = answers.extraDetail?.trim();
  const count = Number(answers.ideaCount) || 3;

  // Optional lines are emitted only when filled — keeps the prompt clean.
  const brandKind = answers.brandKind?.trim();
  const brandKindLabel: Record<string, string> = {
    product: "a physical product (snack, toy, accessory, kit)",
    service: "a service (something that teaches / helps / fixes / does)",
    app: "an app or digital thing",
    community: "a club / community / movement that brings people together",
  };
  const optionalLines = [
    brandKind && brandKindLabel[brandKind]
      ? `• What kind of brand: ${brandKindLabel[brandKind]}`
      : null,
    whyDifferent
      ? `• Why my version would be different: ${whyDifferent}`
      : null,
    extraDetail ? `• Extra context: ${extraDetail}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return `I'm ${ageLine} founder-in-training at a 9-day camp in Kuwait building my first brand. Today is Day 1 — I'm finding my brand idea.

Here's me:
• A problem I want to solve: ${problem}
• Who it's affecting: ${audience}${optionalLines ? "\n" + optionalLines : ""}

Be my brainstorm partner — back and forth, not a vending machine.

Step 1: Give me ${count} short brand ideas (one sentence each). Each idea must:
- Solve the problem above
- Be SPECIFIC (not "an app for kids" — say WHAT the app does and WHO uses it)
- Be makeable by an 8-13yo at a camp (no rocket science, no money required)

Step 2: WAIT for me to pick one, or to tell you "make them better."

Step 3: After I pick one, expand it into:
- A clear TARGET AUDIENCE (who, age, where they hang out)
- A 2-sentence BRAND STORY (the why behind it)
- 3 starter content ideas (posts, ads, jokes — whatever fits the brand)

If anything I said is unclear, ask me a clarifying question BEFORE generating ideas.`;
}

export const day1Config: PromptBuilderConfig = {
  day: 1,
  task: "ideation",
  intro: "Hey founder. Today we find your spark. Fill these in honestly — short answers are fine. I'll build you a prompt that gets ChatGPT to brainstorm WITH you, not at you.",
  subtitle:
    "Specific beats clever. Tell me the one thing, not five.",

  inputFields: [
    {
      id: "problem",
      label: "What problem do you want to solve?",
      helper:
        "What bugs you? What do you wish someone fixed? One thing, not a list.",
      type: "long_text",
      required: true,
      maxLength: 300,
      placeholder:
        "e.g. Kids my age get bored on long car rides and parents run out of games.",
    },
    {
      id: "audience",
      label: "Who is it helping?",
      helper:
        "A real group, not \"everyone\". Who's the first person who'd care?",
      type: "long_text",
      required: true,
      maxLength: 200,
      placeholder: "e.g. Kids 8–12 on family road trips in Kuwait.",
      validate: validateAudience,
    },
    {
      id: "brandKind",
      label: "What kind of brand are you imagining?",
      helper: "Pick the closest. Optional — leave blank if you're not sure yet.",
      type: "cards",
      required: false,
      options: [
        { value: "product", label: "Product",   emoji: "📦" },
        { value: "service", label: "Service",   emoji: "🛠️" },
        { value: "app",     label: "App",       emoji: "📱" },
        { value: "community", label: "Community", emoji: "👥" },
      ],
    },
    {
      id: "whyDifferent",
      label: "Why is yours different?",
      helper: "Optional. Skip if you're not sure yet — ChatGPT can help.",
      type: "long_text",
      required: false,
      maxLength: 300,
      placeholder:
        "e.g. Other car games need wifi. Mine works on a printed deck.",
    },
    {
      id: "ideaCount",
      label: "How many starting ideas do you want?",
      helper: "3 is a good place to start.",
      type: "chips",
      required: true,
      defaultValue: "3",
      options: [
        { value: "3", label: "3" },
        { value: "4", label: "4" },
        { value: "5", label: "5" },
      ],
    },
    {
      id: "extraDetail",
      label: "Anything else ChatGPT should know?",
      helper:
        "Optional. Vibe, constraints, favorite things — any context that'd shape good ideas.",
      type: "long_text",
      required: false,
      maxLength: 300,
      placeholder: "e.g. I love drawing. I want it to feel handmade.",
    },
  ],

  buildPrompt: buildDay1Prompt,

  target: {
    name: "ChatGPT",
    url: "https://chat.openai.com/",
  },

  outputFields: [
    {
      id: "brandName",
      label: "Brand name",
      helper:
        "What's it called? Short, sayable, ownable. You can change this any time on your brand kit.",
      type: "short_text",
      required: true,
      maxLength: 40,
      placeholder: "e.g. Snail Mail",
    },
    {
      id: "idea",
      label: "The idea you picked",
      helper:
        "Paste the brand idea you chose. 1–2 sentences — say what it makes or does.",
      type: "long_text",
      required: true,
      maxLength: 400,
    },
    {
      id: "targetAudience",
      label: "Target audience",
      helper: "ChatGPT helped you sharpen this. Paste the answer here.",
      type: "long_text",
      required: true,
      maxLength: 300,
    },
    {
      id: "brandStory",
      label: "Brand story",
      helper: "The WHY behind it — 2 sentences. Why does this brand exist?",
      type: "long_text",
      required: true,
      maxLength: 500,
    },
  ],

  outputColumns: {
    brandName: "name",
    idea: "description",
    targetAudience: "targetAudience",
    brandStory: "brandStory",
  },
};
