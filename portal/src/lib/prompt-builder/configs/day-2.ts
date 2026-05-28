import type { PromptBuilderConfig, PromptContext } from "../types";

/**
 * Day 2 — Brand Story. The girl already has her brand IDEA from Day 1.
 * Today she gives it a FACE: colors, voice, vibe. ChatGPT is again the
 * brainstorm partner — she ships it strong context (her Day 1 outputs)
 * and gets back a palette + voice rules to choose from.
 */

function buildDay2Prompt(
  answers: Record<string, string>,
  ctx: PromptContext
): string {
  const ageLine = ctx.girl.age
    ? `a ${ctx.girl.age}-year-old`
    : "a kid";
  const brand = ctx.brand ?? {};
  const vibe = answers.vibe?.trim() ?? "";
  const colorDirection = answers.colorDirection?.trim() ?? "";
  const voiceTone = answers.voiceTone?.trim() ?? "";
  const extra = answers.extraDetail?.trim() ?? "";

  const optional = [
    extra ? `• Extra context: ${extra}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return `I'm ${ageLine} founder-in-training at a 9-day camp in Kuwait. Today is Day 2 — my brand gets a face.

Here's my brand so far (from Day 1):
• Name: ${brand.name || "(no name picked yet)"}
• What it is: ${brand.description || "(no description yet)"}
• Who it's for: ${brand.targetAudience || "(no audience set yet)"}
• Why it exists: ${brand.brandStory || "(no story written yet)"}

Today I want to lock in three things:
• Vibe I'm picturing: ${vibe || "(open — surprise me)"}
• Color direction: ${colorDirection || "(open — surprise me)"}
• Voice tone: ${voiceTone || "(open — surprise me)"}${optional ? "\n" + optional : ""}

Be my brainstorm partner — back and forth, not a vending machine.

Step 1: Give me a 3-color palette that fits my brand. For each color, give:
  - A name (e.g. "Soft Bloom Pink")
  - The hex code (e.g. #FF8494)
  - One sentence on what it stands for in my brand
The palette should have ONE main color + TWO supporting accents. Make sure the combo POPS together — not three of the same shade.

Step 2: Give me my brand voice as two short lists:
  - "We say…" — 5 short phrases or words my brand would actually use
  - "We never say…" — 3 short phrases or words my brand would AVOID
Make them specific to my brand, not generic ("we say: awesome!" is lazy — try "we say: yallaaa lets go" or "we say: friend-shaped").

Step 3: WAIT for me to pick. After I say "love it" (or tweak it), I'll come back with the final picks.

If anything I said is unclear, ask me a clarifying question BEFORE generating the palette.`;
}

export const day2Config: PromptBuilderConfig = {
  day: 2,
  task: "brand-story",
  intro: "Day 1 in the bag. Today your brand gets a face — colors and voice. Tell me the vibe and I'll build a prompt that gets ChatGPT to design a palette + voice rules WITH you, not at you.",
  subtitle:
    "Three short answers is enough — ChatGPT does the heavy lifting.",

  inputFields: [
    {
      id: "vibe",
      label: "What's the vibe?",
      helper:
        "2–4 words. Playful? Dreamy? Sharp? Cozy? Whatever fits your brand.",
      type: "short_text",
      required: true,
      maxLength: 80,
      placeholder: "e.g. playful, soft, a little weird",
    },
    {
      id: "colorDirection",
      label: "Color direction — rough guess",
      helper:
        "You don't need hex codes. Just say the family: warm pinks? cool blue? earth tones? rainbow? black + one pop?",
      type: "short_text",
      required: true,
      maxLength: 120,
      placeholder: "e.g. warm pinks with a yellow pop",
    },
    {
      id: "voiceTone",
      label: "Voice tone",
      helper:
        "Calm or loud? Wise or wild? Formal or texting-your-friend? One line.",
      type: "short_text",
      required: true,
      maxLength: 100,
      placeholder: "e.g. like texting your best friend, but smart",
    },
    {
      id: "extraDetail",
      label: "Anything else ChatGPT should know?",
      helper:
        "Optional. References, things to avoid, brands you love, weird ideas — anything.",
      type: "long_text",
      required: false,
      maxLength: 300,
      placeholder: "e.g. I love Studio Ghibli colors. Avoid neon.",
    },
  ],

  buildPrompt: buildDay2Prompt,

  target: {
    name: "ChatGPT",
    url: "https://chat.openai.com/",
  },

  outputFields: [
    {
      id: "colorMain",
      label: "Main color (hex)",
      helper:
        "Your brand's hero color. Paste the hex code ChatGPT gave you.",
      type: "short_text",
      required: true,
      maxLength: 7,
      placeholder: "#FF8494",
    },
    {
      id: "colorAccent1",
      label: "Accent color 1 (hex)",
      helper: "First supporting color.",
      type: "short_text",
      required: true,
      maxLength: 7,
      placeholder: "#FCED9A",
    },
    {
      id: "colorAccent2",
      label: "Accent color 2 (hex)",
      helper: "Second supporting color.",
      type: "short_text",
      required: true,
      maxLength: 7,
      placeholder: "#A7CAFF",
    },
    {
      id: "voiceUses",
      label: "Words / phrases your brand says",
      helper:
        "Paste the 5 \"we say\" phrases ChatGPT gave you. One per line.",
      type: "long_text",
      required: true,
      maxLength: 400,
      placeholder: "yallaaa let's go\nfriend-shaped\n...",
    },
    {
      id: "voiceNever",
      label: "Words / phrases your brand never says",
      helper:
        "Paste the 3 \"we never say\" phrases. One per line.",
      type: "long_text",
      required: true,
      maxLength: 300,
      placeholder: "amazing\nincredible\nutilize",
    },
  ],

  // PromptBuilder writes outputs to Brand columns via this map. The
  // server action does additional shaping for JSON fields (color object,
  // voice arrays) — see Day 2 actions.ts.
  outputColumns: {
    colorMain: "brandColors",
    colorAccent1: "brandColors",
    colorAccent2: "brandColors",
    voiceUses: "brandVoiceUses",
    voiceNever: "brandVoiceNever",
  },
};
